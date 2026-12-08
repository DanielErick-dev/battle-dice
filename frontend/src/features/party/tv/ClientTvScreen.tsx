"use client";

import dynamic from "next/dynamic";
import { OpeningRoom } from "./OpeningRoom";

/** Browser only: the TV hosts the match (BroadcastChannel, a random seed) and shows the 3D board. */
export const ClientTvScreen = dynamic(() => import("./TvScreen").then((module) => module.TvScreen), {
  ssr: false,
  loading: () => <OpeningRoom />,
});
