"use client";

import { useEffect, useState } from "react";
import type { Title } from "@/lib/types";
import { getMyListIds, toggleMyList } from "@/lib/actions";
import TitleDetail from "./TitleDetail";

const LOCAL_LIST_KEY = "ustream-mylist";

export default function DetailClient({
  title,
  allMusic,
  signedIn,
}: {
  title: Title;
  allMusic: Title[];
  signedIn: boolean;
}) {
  const [myList, setMyList] = useState<string[]>([]);

  useEffect(() => {
    if (signedIn) {
      getMyListIds().then(setMyList).catch(() => {});
    } else {
      try {
        setMyList(JSON.parse(localStorage.getItem(LOCAL_LIST_KEY) ?? "[]"));
      } catch {
        setMyList([]);
      }
    }
  }, [signedIn]);

  async function handleToggle(id: string) {
    if (signedIn) {
      const res = await toggleMyList(id);
      if (res.ok) {
        setMyList((cur) =>
          cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id],
        );
      }
      return;
    }
    const next = myList.includes(id)
      ? myList.filter((x) => x !== id)
      : [...myList, id];
    setMyList(next);
    localStorage.setItem(LOCAL_LIST_KEY, JSON.stringify(next));
  }

  return (
    <TitleDetail
      title={title}
      allMusic={allMusic}
      inMyList={myList.includes(title.id)}
      onToggleMyList={handleToggle}
      signedIn={signedIn}
    />
  );
}
