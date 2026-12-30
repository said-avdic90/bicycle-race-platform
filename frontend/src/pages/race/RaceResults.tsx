import { StageOverview } from "../../components/StageOverview";
import { useCurrentEdition } from "./RacePage";
import { StandingsView } from "./StandingsView";

/** A tour opens with its standings. A one-day race has only the result of its stage. */
export function RaceResults() {
  const { type, stages } = useCurrentEdition();
  const [onlyStage] = stages;

  return type === "one_day" && onlyStage ? (
    <StageOverview stageId={String(onlyStage.id)} />
  ) : (
    <StandingsView />
  );
}
