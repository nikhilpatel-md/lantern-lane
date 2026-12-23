"use client";

import dynamic from "next/dynamic";
import type { ThreeStageProps } from "./ThreeStage";

export type { CharacterPose, StageMode, ThreeStageProps } from "./ThreeStage";

export const ThreeStageLazy = dynamic<ThreeStageProps>(
  () => import("./ThreeStage").then((m) => m.ThreeStage),
  {
    ssr: false,
    loading: () => (
      <div className="grid h-56 w-full place-items-center rounded-[24px] border-2 border-hair bg-gradient-to-b from-[#2A235E] to-[#1D4B41] text-amber-100 sm:h-64">
        <span className="head text-base">Loading 3D Friends...</span>
      </div>
    ),
  },
);
