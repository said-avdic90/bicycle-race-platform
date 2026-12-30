import { type MyRaces, useMyRaces } from "../../api/myPanel";
import { describeRiderRace } from "../../components/describeRiderRace";
import { EmptyMessage, ErrorMessage, LoadingMessage } from "../../components/Messages";
import { RiderLink } from "../../components/ProfileLinks";
import { ProfileRace } from "../../components/ProfileRace";
import { StageTiles } from "../../components/StageTiles";
import { Statistics } from "../../components/Statistics";
import { formatGap, formatPlace, RIDER_TYPE_NAMES, STAGE_TYPE_NAMES } from "../../format";
import { CurrentRace, OtherRaces, PanelHeader } from "./MyPanel";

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
      <PanelHeader title="My races" name={rider.name} shape="rounded-full">
        <RiderLink id={rider.id} name={rider.name} />
        <span className="font-normal text-muted"> · {RIDER_TYPE_NAMES[rider.type]}</span>
      </PanelHeader>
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
          <ProfileRace
            key={race.edition.id}
            edition={race.edition}
            place={race.place}
            explanation={describeRiderRace(race)}
          />
        ))}
      </OtherRaces>
    </>
  );
}

function MyStanding({ race }: { race: MyCurrentRace }) {
  const { gap_seconds: gapSeconds, best_stage_place: bestStagePlace } = race;
  const isOneDay = race.edition.type === "one_day";
  const place = race.place && formatPlace(race.place);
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
                ["Best place on a stage", bestStagePlace && formatPlace(bestStagePlace)],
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
      <h3 className="mt-8 text-xl font-semibold">Your stages</h3>
      <p className="mb-3 text-sm text-muted">
        GC is your place in the general classification after the stage.
      </p>
      <StageTiles label={`Your stage results in ${race.edition.name}`} stages={race.stages}>
        {(stage) => (
          <span className="mt-2 flex justify-between gap-2 border-t border-line pt-2">
            <span className="text-muted">{STAGE_TYPE_NAMES[stage.stage_type]}</span>
            <span>GC {stage.general_place === null ? "–" : formatPlace(stage.general_place)}</span>
          </span>
        )}
      </StageTiles>
    </>
  );
}
