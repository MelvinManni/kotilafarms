// /feed — stock and run-out, purchases, and price per bag (?view= picks one)
import type { Metadata } from "next";
import { Suspense } from "react";
import { FeedScreen } from "@/components/feed/feed-screen";

export const metadata: Metadata = { title: "Feed · Kotila Farm" };

export default function FeedPage() {
  return (
    <Suspense>
      <FeedScreen />
    </Suspense>
  );
}
