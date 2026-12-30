import type { StageFinish } from "../season/riderStatistics";
import { ChartCard } from "./ChartCard";
import { ColumnChart } from "./ColumnChart";

const PLACE_BANDS = [
  { label: "Win", from: 1, to: 1 },
  { label: "2nd–3rd", from: 2, to: 3 },
  { label: "4th–10th", from: 4, to: 10 },
  { label: "11th–20th", from: 11, to: 20 },
  { label: "21st–30th", from: 21, to: 30 },
  { label: "Below", from: 31, to: Infinity },
];

/** How a rider or a whole team usually finishes. */
export function FinishPlaces({ finishes }: { finishes: StageFinish[] }) {
  const places = finishes.flatMap(({ placing }) => (placing ? [placing.place] : []));
  const columns = PLACE_BANDS.map(({ label, from, to }) => ({
    label,
    value: places.filter((place) => place >= from && place <= to).length,
  }));

  return (
    <ChartCard
      title="How often in which place"
      text={`All ${places.length} finishes on stages.`}
      data={{ titles: ["Place", "Stages"], rows: columns.map(({ label, value }) => [label, value]) }}
    >
      <ColumnChart columns={columns} />
    </ChartCard>
  );
}
