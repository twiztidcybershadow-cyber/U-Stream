import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { getServiceClient, isConnected } from "./supabase/server";
import { isAdminUsername, type SessionAccount } from "./types";

export const SESSION_COOKIE = "ustream_session";
const SESSION_DAYS = 30;

function derive(password: string, salt: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, 64, (err, derived) => {
      if (err) reject(err);
      else resolve(derived as Buffer);
    });
  });
}

/** Passwords are stored only as salted scrypt hashes: scrypt$<salt>$<hash>. */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const hash = await derive(password, salt);
  return `scrypt$${salt}$${hash.toString("hex")}`;
}

export async function verifyPassword(
  password: string,
  stored: string,
): Promise<boolean> {
  const parts = stored.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const [, salt, expectedHex] = parts;
  const actual = await derive(password, salt);
  const expected = Buffer.from(expectedHex, "hex");
  if (actual.length !== expected.length) return false;
  return timingSafeEqual(actual, expected);
}

function newToken(): string {
  return randomBytes(32).toString("hex");
}

export async function getCurrentAccount(): Promise<SessionAccount | null> {
  if (!isConnected()) return null;
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const db = getServiceClient();
  if (!db) return null;
  const { data: session } = await db
    .from("sessions")
    .select("account_id, expires_at")
    .eq("token", token)
    .single();
  if (!session) return null;
  if (new Date(session.expires_at).getTime() < Date.now()) return null;
  const { data: account } = await db
    .from("accounts")
    .select("id, username")
    .eq("id", session.account_id)
    .single();
  if (!account) return null;
  return { id: account.id, username: account.username };
}

export async function requireAdmin(): Promise<SessionAccount | null> {
  const account = await getCurrentAccount();
  if (!account || !isAdminUsername(account.username)) return null;
  return account;
}

export async function createSession(accountId: string): Promise<string> {
  const db = getServiceClient();
  if (!db) throw new Error("Database not connected");
  const token = newToken();
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  const { error } = await db.from("sessions").insert({
    account_id: accountId,
    token,
    expires_at: expires.toISOString(),
  });
  if (error) throw new Error(error.message);
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    expires,
  });
  return token;
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) {
    const db = getServiceClient();
    if (db) await db.from("sessions").delete().eq("token", token);
  }
  store.delete(SESSION_COOKIE);
}
