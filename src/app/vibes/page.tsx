"use client";

import { Coro } from "@/components/studio/Coro";
import { useStudio } from "@/components/studio/Studio";

export default function Vibes() {
  const { audio } = useStudio();
  return <Coro player={audio} />;
}
