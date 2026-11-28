import Link from "next/link";

export default function NotFound() {
  return (
    <div className="card p-10 text-center">
      <h1 className="text-2xl font-black">Not found</h1>
      <p className="mt-2 text-[var(--muted)]">
        That title does not exist in the library.
      </p>
      <Link href="/" className="btn btn-primary mt-6">
        Back to U Stream
      </Link>
    </div>
  );
}
