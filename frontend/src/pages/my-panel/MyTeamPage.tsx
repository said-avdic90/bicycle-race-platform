import { type MyTeam, useMyTeam } from "../../api/myPanel";
import { EmptyMessage, ErrorMessage, LoadingMessage } from "../../components/Messages";
import { Place } from "../../components/Place";
import { RiderLink, TeamLink } from "../../components/ProfileLinks";
import { ProfileRace } from "../../components/ProfileRace";
import { ResultTable, RowName } from "../../components/ResultTable";
import { Statistics } from "../../components/Statistics";
import { TeamResult } from "../../components/TeamResult";
import { describeNoResult, formatExit, formatGap, formatPlace } from "../../format";
import { CurrentRace, OtherRaces, PanelHeader } from "./MyPanel";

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
      <PanelHeader title="My team" name={team.name} shape="rounded-2xl">
        <TeamLink {...team} />
      </PanelHeader>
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
          <ProfileRace
            key={race.edition.id}
            edition={race.edition}
            place={race.place}
            explanation={<TeamResult race={race} />}
          />
        ))}
      </OtherRaces>
    </>
  );
}

function TeamStanding({ race }: { race: TeamCurrentRace }) {
  const bestStagePlace = race.best_stage_place && formatPlace(race.best_stage_place);

  return (
    <Statistics
      items={[
        race.edition.type === "one_day"
          ? ["Best place", bestStagePlace]
          : ["Team classification", race.place && formatPlace(race.place)],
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
      <h3 className="mt-8 text-xl font-semibold">Your riders</h3>
      <p className="mb-3 text-sm text-muted">{describeTable(race)}</p>
      <ResultTable
        caption={`Riders of the team in ${race.edition.name}`}
        nameTitle="Rider"
        valueTitles={hasStageColumn ? [`Stage ${race.after_stage}`, "Gap"] : ["Gap"]}
        rows={race.riders}
      >
        {(rider) => ({
          key: rider.entry.id,
          position: rider.place === null ? "–" : <Place position={rider.place} />,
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
    return `${describeNoResult(edition)}. These riders are on the start list.`;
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
    <RowName
      name={<RiderLink id={rider.entry.rider_id} name={rider.entry.rider_name} />}
      detail={
        rider.left_with_status &&
        formatExit(raceType, rider.left_with_status, rider.left_on_stage)
      }
    />
  );
}
