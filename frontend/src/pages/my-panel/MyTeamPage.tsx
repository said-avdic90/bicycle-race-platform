import { type MyTeam, useMyTeam } from "../../api/myPanel";
import { EmptyMessage, ErrorMessage, LoadingMessage } from "../../components/Messages";
import { RiderLink, TeamLink } from "../../components/ProfileLinks";
import { ProfileRace } from "../../components/ProfileRace";
import { ResultTable } from "../../components/ResultTable";
import { Statistics } from "../../components/Statistics";
import { TeamResult } from "../../components/TeamResult";
import { formatExit, formatGap } from "../../format";
import { CurrentRace, OtherRaces } from "./MyPanel";

type TeamCurrentRace = NonNullable<MyTeam["current"]>;
type TeamRider = TeamCurrentRace["riders"][number];

export function MyTeamPage() {
  const panel = useMyTeam();

  if (panel.isPending) {
    return <LoadingMessage>Loading your team…</LoadingMessage>;
  }
  if (panel.isLoadingError) {
    return <ErrorMessage error={panel.error} />;
  }
  const { team, current, other_races: otherRaces } = panel.data;
  return (
    <>
      <h1 className="text-3xl font-semibold">My team</h1>
      <p className="mt-1">
        <TeamLink {...team} />
      </p>
      {current ? (
        <CurrentRace edition={current.edition}>
          {current.after_stage > 0 && <TeamStanding race={current} />}
          <TeamRiders race={current} />
        </CurrentRace>
      ) : (
        <div className="mt-6">
          <EmptyMessage>Your team is not in any race yet.</EmptyMessage>
        </div>
      )}
      <OtherRaces>
        {otherRaces.map((race) => (
          <ProfileRace key={race.edition.id} edition={race.edition}>
            <TeamResult race={race} />
          </ProfileRace>
        ))}
      </OtherRaces>
    </>
  );
}

function TeamStanding({ race }: { race: TeamCurrentRace }) {
  return (
    <Statistics
      items={[
        race.edition.type === "one_day"
          ? ["Best place", race.best_stage_place]
          : ["Team classification", race.place],
        [
          race.edition.status === "finished" ? "Finished" : "Still racing",
          `${race.still_racing} of ${race.riders.length}`,
        ],
        ["Stage wins", race.stage_wins],
      ]}
    />
  );
}

function TeamRiders({ race }: { race: TeamCurrentRace }) {
  const isOneDay = race.edition.type === "one_day";
  const hasStageColumn = !isOneDay && race.after_stage > 0;

  return (
    <>
      <p className="mt-6 mb-3 text-slate-600">{describeTable(race)}</p>
      <ResultTable
        caption={`Riders of the team in ${race.edition.name}`}
        nameTitle="Rider"
        valueTitles={hasStageColumn ? [`Stage ${race.after_stage}`, "Gap"] : ["Gap"]}
        rows={race.riders}
      >
        {(rider) => ({
          key: rider.entry.id,
          position: rider.place ?? "–",
          name: <TeamRiderName rider={rider} raceType={race.edition.type} />,
          values: [
            ...(hasStageColumn ? [rider.stage_place ?? "–"] : []),
            rider.gap_seconds === null ? "–" : formatGap(rider.gap_seconds),
          ],
        })}
      </ResultTable>
    </>
  );
}

function describeTable({ edition, after_stage: afterStage }: TeamCurrentRace): string {
  if (afterStage === 0) {
    return "No official result yet. These riders are on the start list.";
  }
  return edition.type === "one_day"
    ? "Places and gaps in the result. Select a rider to see their races."
    : `Places and gaps in the general classification after stage ${afterStage}. Select a rider to see their races.`;
}

interface TeamRiderNameProps {
  rider: TeamRider;
  raceType: TeamCurrentRace["edition"]["type"];
}

function TeamRiderName({ rider, raceType }: TeamRiderNameProps) {
  return (
    <>
      <RiderLink id={rider.entry.rider_id} name={rider.entry.rider_name} />
      {rider.left_with_status && (
        <span className="block text-sm font-medium text-slate-600">
          {formatExit(raceType, rider.left_with_status, rider.left_on_stage)}
        </span>
      )}
    </>
  );
}
