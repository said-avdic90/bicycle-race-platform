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
import { EmptyMessage, ErrorMessage, LoadingMessage } from "../../components/Messages";
import { countRiders, countTeams } from "../../format";
import { findNewRiders } from "./findNewRiders";
import { useOwnRace } from "./RaceSetupPage";

export function StartListSetup() {
  const edition = useOwnRace();

  return (
    <>
      {edition.can_edit && <AddRiders edition={edition} />}
      <StartList edition={edition} />
      {!edition.is_published && (
        <Link to="../publish" relative="path" className="button-primary mt-6 inline-block">
          Next: review and publish
        </Link>
      )}
    </>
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
      <p className="mt-2 text-sm text-slate-600">
        A team comes with all its current riders. Bib numbers are given automatically.
      </p>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2">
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
      className="button-secondary flex w-full justify-between gap-3 text-left"
      disabled={isAdding}
      onClick={onClick}
    >
      <span>
        <span aria-hidden="true">+ </span>
        <span className="sr-only">Add </span>
        {name}
      </span>
      <span className="text-slate-600">{details}</span>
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
      <ul className="grid gap-4 sm:grid-cols-2">
        {[...teams].map(([teamId, entries]) => (
          <li key={teamId} className="rounded-lg border border-slate-200 bg-white p-4">
            <h3 className="mb-2 flex justify-between gap-3 font-semibold">
              {entries[0]?.team_name}
              <span className="font-normal text-slate-600">{countRiders(entries.length)}</span>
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
    <li className="flex items-center gap-3">
      <span className="w-8 text-right text-slate-600 tabular-nums">{entry.bib_number}</span>
      <span className="grow">{entry.rider_name}</span>
      {onRemove && (
        <button
          type="button"
          className="button-link"
          aria-label={`Remove ${entry.rider_name}`}
          disabled={isRemoving}
          onClick={onRemove}
        >
          Remove
        </button>
      )}
    </li>
  );
}
