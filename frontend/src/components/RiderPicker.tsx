import { type KeyboardEvent, useId, useState } from "react";

import type { EntrySummary } from "../api/races";
import { findRiders } from "./findRiders";

const MAX_SUGGESTIONS = 5;

interface RiderPickerProps {
  label: string;
  riders: EntrySummary[];
  isLoading?: boolean;
  /** Entry ids of the chosen riders. */
  chosen: number[];
  onChange: (chosen: number[]) => void;
}

/** Choose riders by typing a bib number or a part of a name. Enter takes the first suggestion. */
export function RiderPicker(props: RiderPickerProps) {
  const { label, riders, isLoading = false, chosen, onChange } = props;
  const [text, setText] = useState("");
  const id = useId();
  const available = riders.filter((rider) => !chosen.includes(rider.id));
  const suggestions = findRiders(available, text).slice(0, MAX_SUGGESTIONS);

  const choose = (rider: EntrySummary) => {
    onChange([...chosen, rider.id]);
    setText("");
  };
  const chooseFirst = (event: KeyboardEvent) => {
    if (event.key === "Enter" && text !== "") {
      // Enter would send the whole form.
      event.preventDefault();
      if (suggestions[0]) {
        choose(suggestions[0]);
      }
    }
  };

  return (
    <div>
      <label htmlFor={id} className="block font-medium">
        {label}
      </label>
      <input
        id={id}
        type="text"
        autoComplete="off"
        placeholder="Bib number or name"
        className="text-field mt-1 w-full"
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={chooseFirst}
      />
      {text.trim() !== "" && (
        <ul aria-label="Suggestions" className="mt-1 rounded-lg border border-line bg-surface">
          {suggestions.map((rider) => (
            <li key={rider.id} className="border-b border-line last:border-0">
              <button
                type="button"
                className="w-full cursor-pointer px-3 py-2 text-left hover:bg-primary-soft"
                onClick={() => choose(rider)}
              >
                {riderLabel(rider)}
              </button>
            </li>
          ))}
          {suggestions.length === 0 && (
            <li role="status" className="px-3 py-2 text-muted">
              {isLoading ? "Loading riders…" : "No rider found"}
            </li>
          )}
        </ul>
      )}
      <ul aria-label="Chosen riders" className="mt-2 flex flex-wrap gap-2 empty:hidden">
        {riders
          .filter((rider) => chosen.includes(rider.id))
          .map((rider) => (
            <li key={rider.id}>
              <button
                type="button"
                aria-label={`Remove ${rider.rider_name}`}
                className="cursor-pointer rounded-full bg-primary-soft px-3 py-1 text-sm font-medium text-primary-hover hover:bg-primary-line"
                onClick={() => onChange(chosen.filter((entryId) => entryId !== rider.id))}
              >
                {riderLabel(rider)} <span aria-hidden="true">✕</span>
              </button>
            </li>
          ))}
      </ul>
    </div>
  );
}

function riderLabel(rider: EntrySummary): string {
  return `${rider.bib_number} · ${rider.rider_name}`;
}
