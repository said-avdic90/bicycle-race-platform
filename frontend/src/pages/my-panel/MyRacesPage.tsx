import { Link } from "react-router";

import { type MyRaces, useMyRaces } from "../../api/myPanel";
import { describeRiderRace } from "../../components/describeRiderRace";
import { EmptyMessage, ErrorMessage, LoadingMessage } from "../../components/Messages";
import { RiderLink } from "../../components/ProfileLinks";
import { ProfileRace } from "../../components/ProfileRace";
import { ResultTable } from "../../components/ResultTable";
import { Statistics } from "../../components/Statistics";
import { formatGap, RESULT_STATUS_NAMES, STAGE_TYPE_NAMES } from "../../format";
import { CurrentRace, OtherRaces } from "./MyPanel";

type MyCurrentRace = NonNullable<MyRaces["current"]>;

export function MyRacesPage() {
  const panel = useMyRaces();

  if (panel.isPending) {
    return <LoadingMessage>Loading your races…</LoadingMessage>;
  }
  if (panel.isLoadingError) {
    return <ErrorMessage error={panel.error} />;
  }
  const { rider, current, other_races: otherRaces } = panel.data;
  return (
    <>
      <h1 className="text-3xl font-semibold">My races</h1>
      <p className="mt-1">
        <RiderLink {...rider} />
      </p>
      {current ? (
        <CurrentRace edition={current.edition}>
          <MyStanding race={current} />
        </CurrentRace>
      ) : (
        <div className="mt-6">
          <EmptyMessage>You are not in any race yet.</EmptyMessage>
        </div>
      )}
      <OtherRaces>
        {otherRaces.map((race) => (
          <ProfileRace key={race.edition.id} edition={race.edition}>
            <p>{describeRiderRace(race)}</p>
          </ProfileRace>
        ))}
      </OtherRaces>
    </>
  );
}

function MyStanding({ race }: { race: MyCurrentRace }) {
  const { place, gap_seconds: gapSeconds } = race;
  const isOneDay = race.edition.type === "one_day";
  const gap = gapSeconds === null ? null : formatGap(gapSeconds);

  if (race.stages.length === 0) {
    return <p className="mt-4">{describeRiderRace(race)}</p>;
  }
  return (
    <>
      {place === null && <p className="mt-4 font-medium">{describeRiderRace(race)}</p>}
      <Statistics
        items={
          isOneDay
            ? [
                ["Place", place],
                ["Gap to the winner", gap],
              ]
            : [
                ["General classification", place],
                ["Gap to the leader", gap],
                ["Best place on a stage", race.best_stage_place],
              ]
        }
      />
      {!isOneDay && <MyStages race={race} />}
    </>
  );
}

function MyStages({ race }: { race: MyCurrentRace }) {
  return (
    <>
      <p className="mt-6 mb-3 text-slate-600">
        Your place on every stage. GC is your place in the general classification after it.
      </p>
      <ResultTable
        caption={`Your stage results in ${race.edition.name}`}
        nameTitle="Stage"
        valueTitles={["Gap", "GC"]}
        rows={race.stages}
      >
        {(stage) => ({
          key: stage.stage_id,
          position: stage.position ?? "–",
          name: (
            <>
              <Link to={`/stages/${stage.stage_id}`} className="profile-link">
                Stage {stage.stage_number}
              </Link>
              <span className="block text-sm text-slate-600">
                {STAGE_TYPE_NAMES[stage.stage_type]}
              </span>
            </>
          ),
          values: [
            stage.gap_seconds === null
              ? RESULT_STATUS_NAMES[stage.status]
              : formatGap(stage.gap_seconds),
            stage.general_place ?? "–",
          ],
        })}
      </ResultTable>
    </>
  );
}
