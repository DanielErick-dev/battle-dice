"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";

/** Runs the CSS animations inside at the playback's pace (2×, a skip), so an overlay ends with its step. */
export function PlaybackRate({ rate, children }: { rate: number; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  // Every render: an overlay that just mounted brings new animations along.
  useLayoutEffect(() => {
    for (const animation of box.current?.getAnimations({ subtree: true }) ?? []) {
      if (animation.playbackRate !== rate) animation.playbackRate = rate;
    }
  });
  return (
    <div ref={box} className="contents">
      {children}
    </div>
  );
}
