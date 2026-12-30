import type { ReactNode } from "react";

import { Picture } from "../../../components/Picture";
import { formatGap, formatProgress, GROUP_NAMES } from "../../../format";
import { DISTANCE_KM } from "./course";
import type { Group, Rider } from "./race";

interface RiderDetailsProps {
  groups: Group[];
  chosenBib: number;
  onChoose: (bib: number) => void;
}

/** Chooses one rider on the map and shows what the GPS tag on their bike says. */
export function RiderDetails({ groups, chosenBib, onChoose }: RiderDetailsProps) {
  const group = groups.find(({ riders }) => riders.some(({ bib }) => bib === chosenBib));
  const rider = group?.riders.find(({ bib }) => bib === chosenBib);

  return (
    <div className="card p-4">
      <label className="grid gap-1 font-medium">
        Follow a rider
        <select
          className="text-field w-full"
          value={chosenBib}
          onChange={(event) => onChoose(Number(event.target.value))}
        >
          {groups.map(({ kind, riders }) => (
            <optgroup key={kind} label={GROUP_NAMES[kind]}>
              {riders.map(({ bib, name }) => (
                <option key={bib} value={bib}>
                  {bib} · {name}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </label>
      {group && rider && <Details group={group} rider={rider} />}
    </div>
  );
}

function Details({ group, rider }: { group: Group; rider: Rider }) {
  return (
    <>
      <div className="mt-4 flex items-center gap-3">
        <Picture kind="rider" size="size-12" />
        <div className="leading-tight">
          <p className="text-lg font-semibold">{rider.name}</p>
          <p className="text-sm text-muted">{rider.team}</p>
        </div>
      </div>
      <dl className="mt-4 divide-y divide-line border-t border-line">
        <Detail title="Group">{GROUP_NAMES[group.kind]}</Detail>
        <Detail title="Speed">{group.speedKmh.toFixed(0)} km/h</Detail>
        <Detail title="To go">{formatProgress(group.kilometre, DISTANCE_KM).left} km</Detail>
        <Detail title="Gap">{formatGap(group.gapSeconds)}</Detail>
        <Detail title="GPS tag">No. {String(rider.bib).padStart(3, "0")} · Sending</Detail>
      </dl>
    </>
  );
}

function Detail({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex justify-between gap-3 py-2">
      <dt className="text-muted">{title}</dt>
      <dd className="text-right font-medium tabular-nums">{children}</dd>
    </div>
  );
}
