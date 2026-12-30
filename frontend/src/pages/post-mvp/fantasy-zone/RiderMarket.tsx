import { useState } from "react";

import type { RiderType } from "../../../api/profiles";
import { Icon } from "../../../components/Icon";
import { RIDER_TYPE_NAMES } from "../../../format";
import { type Rider, RIDERS } from "./game";
import { Jersey } from "../Jersey";

const TYPES: RiderType[] = ["sprinter", "all_rounder", "climber"];

interface RiderMarketProps {
  chosenBibs: number[];
  placeCount: number;
  /** False while every place is taken and none of them is chosen. */
  hasRoom: boolean;
  onAdd: (rider: Rider) => void;
  onRemove: (bib: number) => void;
}

/** The riders a fan can choose from, the most popular first. */
export function RiderMarket(props: RiderMarketProps) {
  const { chosenBibs, placeCount, hasRoom, onAdd, onRemove } = props;
  const [type, setType] = useState<RiderType | null>(null);
  const riders = RIDERS.filter((rider) => type === null || rider.type === type);

  return (
    <section aria-labelledby="riders" className="card overflow-hidden">
      <div className="p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 id="riders" className="text-xl font-semibold">
            Riders
          </h2>
          <span className="badge bg-primary-soft text-primary">
            {chosenBibs.length} of {placeCount} chosen
          </span>
        </div>
        <p className="text-sm text-muted">With the share of fans who predict them.</p>
        <div role="group" aria-label="Type of rider" className="mt-3 flex flex-wrap gap-2">
          <TypeButton name="All" isChosen={type === null} onChoose={() => setType(null)} />
          {TYPES.map((other) => (
            <TypeButton
              key={other}
              name={`${RIDER_TYPE_NAMES[other]}s`}
              isChosen={type === other}
              onChoose={() => setType(other)}
            />
          ))}
        </div>
      </div>
      <ul className="divide-y divide-line border-t border-line">
        {riders.map((rider) => {
          const isAdded = chosenBibs.includes(rider.bib);
          return (
            <li key={rider.bib} className="flex items-center gap-3 px-4 py-2">
              <Jersey team={rider.team} bib={rider.bib} size="size-10" />
              <div className="min-w-0 grow leading-tight">
                <p className="font-medium">{rider.name}</p>
                <p className="text-sm text-muted">{rider.team}</p>
              </div>
              <Popularity percent={rider.pickedBy} />
              <button
                type="button"
                aria-label={isAdded ? `Remove ${rider.name}` : `Add ${rider.name}`}
                aria-pressed={isAdded}
                disabled={!isAdded && !hasRoom}
                onClick={() => (isAdded ? onRemove(rider.bib) : onAdd(rider))}
                className="button-choice size-10 shrink-0 rounded-full p-0 disabled:cursor-default"
              >
                <Icon name={isAdded ? "check" : "plus"} />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

interface TypeButtonProps {
  name: string;
  isChosen: boolean;
  onChoose: () => void;
}

function TypeButton({ name, isChosen, onChoose }: TypeButtonProps) {
  return (
    <button
      type="button"
      aria-pressed={isChosen}
      onClick={onChoose}
      className="button-choice min-h-8 rounded-full px-3 py-0.5 text-sm"
    >
      {name}
    </button>
  );
}

function Popularity({ percent }: { percent: number }) {
  return (
    <div className="w-12 shrink-0 text-right sm:w-16">
      <p className="text-sm font-medium tabular-nums">
        <span className="sr-only">Picked by </span>
        {percent}%
      </p>
      <div aria-hidden="true" className="mt-1 h-1.5 overflow-hidden rounded-full bg-quiet">
        <div className="h-full rounded-full bg-primary" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}
