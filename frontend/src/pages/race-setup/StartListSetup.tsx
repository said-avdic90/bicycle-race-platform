import { useState } from "react";
import { Link } from "react-router";

import type { EntrySummary } from "../../api/races";
import {
  type OwnEditionDetails,
  type Team,
  useAddEntries,
  useRemoveEntry,
  useTeams,
} from "../../api/raceSetup";
import { ControlPanel, ControlProblem } from "../../components/ControlPanel";
import { Icon } from "../../components/Icon";
import { EmptyMessage, ErrorMessage, LoadingMessage } from "../../components/Messages";
import { countRiders, countTeams } from "../../format";
import { findNewRiders } from "./findNewRiders";
import { useOwnRace } from "./RaceSetupPage";
import { RemoveButton } from "./RemoveButton";

export function StartListSetup() {
  const edition = useOwnRace();

  return (
    <div className={edition.can_edit ? "gap-6 lg:grid lg:grid-cols-[20rem_1fr] lg:items-start" : ""}>
      {edition.can_edit && <AddRiders edition={edition} />}
      <div>
        <StartList edition={edition} />
        {!edition.is_published && (
          <Link to="../publish" relative="path" className="button-primary mt-6">
            Next: review and publish
            <Icon name="arrow-right" />
          </Link>
        )}
      </div>
    </div>
  );
}

function AddRiders({ edition }: { edition: OwnEditionDetails }) {
  const teams = useTeams();

  return (
    <ControlPanel title="Add teams and riders">
      {teams.isPending && <LoadingMessage>Loading teams…</LoadingMessage>}
      {teams.isLoadingError && <ErrorMessage error={teams.error} />}
      {teams.data && <RiderSearch edition={edition} teams={teams.data} />}
    </ControlPanel>
  );
}

function RiderSearch({ edition, teams }: { edition: OwnEditionDetails; teams: Team[] }) {
  const [text, setText] = useState("");
  const add = useAddEntries(edition.id);
  const found = findNewRiders(teams, edition.start_list, text);
  const clear = { onSuccess: () => setText("") };

  return (
    <>
      <label className="block font-medium">
        Search team or rider
        <input
          type="search"
          autoComplete="off"
          className="text-field mt-1 w-full"
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
      </label>
      <p className="mt-2 text-sm text-muted">
        A team comes with all its current riders. Bib numbers are given automatically.
      </p>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
        {found.teams.map((team) => (
          <li key={`team ${team.id}`}>
            <AddButton
              name={team.name}
              details={countRiders(team.ridersToAdd)}
              isAdding={add.isPending}
              onClick={() => add.mutate({ team_id: team.id }, clear)}
            />
          </li>
        ))}
        {found.riders.map((rider) => (
          <li key={`rider ${rider.id}`}>
            <AddButton
              name={rider.name}
              details={rider.teamName}
              isAdding={add.isPending}
              onClick={() => add.mutate({ rider_id: rider.id }, clear)}
            />
          </li>
        ))}
      </ul>
      {found.teams.length + found.riders.length === 0 && (
        <p role="status">
          {text.trim() === ""
            ? "Every rider of every team is on the start list."
            : "Nobody with this name can be added. Those on the start list are not shown."}
        </p>
      )}
      <ControlProblem error={add.error} />
    </>
  );
}

interface AddButtonProps {
  name: string;
  details: string;
  isAdding: boolean;
  onClick: () => void;
}

function AddButton({ name, details, isAdding, onClick }: AddButtonProps) {
  return (
    <button
      type="button"
      className="button-secondary w-full px-3 text-left"
      disabled={isAdding}
      onClick={onClick}
    >
      <span className="text-primary">
        <Icon name="plus" />
      </span>
      <span className="grow">
        <span className="sr-only">Add </span>
        {name}
      </span>
      <span className="text-sm text-muted">{details}</span>
    </button>
  );
}

function StartList({ edition }: { edition: OwnEditionDetails }) {
  const remove = useRemoveEntry();
  const teams = Map.groupBy(edition.start_list, (entry) => entry.team_id);

  if (edition.start_list.length === 0) {
    return <EmptyMessage>Nobody is on the start list yet.</EmptyMessage>;
  }
  return (
    <section aria-label="Start list">
      <h2 className="mb-3 text-xl font-semibold">
        {countRiders(edition.start_list.length)} in {countTeams(teams.size)}
      </h2>
      <ControlProblem error={remove.error} />
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(14rem,1fr))] gap-4">
        {[...teams].map(([teamId, entries]) => (
          <li key={teamId} className="card p-4">
            <h3 className="mb-2 flex items-baseline justify-between gap-3 font-semibold">
              {entries[0]?.team_name}
              <span className="text-sm font-normal text-muted">{countRiders(entries.length)}</span>
            </h3>
            <ul>
              {entries.map((entry) => (
                <EntryRow
                  key={entry.id}
                  entry={entry}
                  isRemoving={remove.isPending}
                  onRemove={edition.can_edit ? () => remove.mutate(entry.id) : undefined}
                />
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </section>
  );
}

interface EntryRowProps {
  entry: EntrySummary;
  isRemoving: boolean;
  /** Missing once the race has started. */
  onRemove: (() => void) | undefined;
}

function EntryRow({ entry, isRemoving, onRemove }: EntryRowProps) {
  return (
    <li className="flex min-h-9 items-center gap-3 border-t border-line">
      <span className="w-8 text-right text-muted tabular-nums">{entry.bib_number}</span>
      <span className="grow">{entry.rider_name}</span>
      {onRemove && (
        <RemoveButton
          label={`Remove ${entry.rider_name}`}
          disabled={isRemoving}
          onClick={onRemove}
        />
      )}
    </li>
  );
}
