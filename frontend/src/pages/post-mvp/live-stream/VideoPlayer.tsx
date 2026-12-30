import { type ReactNode, useRef } from "react";

import { Icon } from "../../../components/Icon";
import { formatGap, formatProgress } from "../../../format";
import { DISTANCE_KM } from "./course";
import { type Group, RACE_NAME } from "./race";
import { RoadScene } from "./RoadScene";

interface VideoPlayerProps {
  seconds: number;
  isPlaying: boolean;
  onToggle: () => void;
  leaders: Group;
  peloton: Group;
}

/** The TV picture of the race, with the same graphics that a broadcast has. */
export function VideoPlayer(props: VideoPlayerProps) {
  const { seconds, isPlaying, onToggle, leaders, peloton } = props;
  const player = useRef<HTMLDivElement>(null);

  function toggleFullScreen() {
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    } else {
      void player.current?.requestFullscreen();
    }
  }

  return (
    <div ref={player} className="flex flex-col overflow-hidden rounded-2xl bg-header text-white">
      <div className="relative aspect-video min-h-0 grow">
        <div className="absolute inset-0">
          <RoadScene seconds={seconds} />
        </div>
        <div className="absolute inset-x-0 top-0 flex items-start justify-between p-2 text-xs sm:p-4 sm:text-sm">
          <Graphic>
            <span className="size-2 rounded-full bg-jersey-mountains" />
            Live · {RACE_NAME}
          </Graphic>
          <div className="grid justify-items-end gap-1">
            <Graphic>{formatProgress(leaders.kilometre, DISTANCE_KM).left} km to go</Graphic>
            <Graphic>Peloton {formatGap(peloton.gapSeconds)}</Graphic>
          </div>
        </div>
      </div>
      <div className="flex items-center justify-between px-2 py-1">
        <button type="button" className="menu-item" onClick={onToggle}>
          <Icon name={isPlaying ? "pause" : "play"} />
          {isPlaying ? "Pause" : "Play"}
        </button>
        {/* A phone can have full screen only for real videos. */}
        {document.fullscreenEnabled && (
          <button type="button" className="menu-item" onClick={toggleFullScreen}>
            <Icon name="full-screen" />
            Full screen
          </button>
        )}
      </div>
    </div>
  );
}

function Graphic({ children }: { children: ReactNode }) {
  return (
    <p className="flex items-center gap-2 rounded-md bg-header px-2 py-1 font-semibold tabular-nums sm:px-3">
      {children}
    </p>
  );
}
