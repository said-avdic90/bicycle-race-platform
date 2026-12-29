import { type FormEvent, type ReactNode, useState } from "react";

import type { RaceData } from "../../api/raceSetup";
import { ControlProblem } from "../../components/ControlPanel";
import { RACE_TYPE_NAMES } from "../../format";
import { MAX_NAME_LENGTH } from "../../limits";

const TYPES = Object.keys(RACE_TYPE_NAMES) as RaceData["type"][];

interface RaceFormProps {
  /** The race to change. Without it, the form is for a new one. */
  race?: RaceData;
  submitLabel: string;
  isSaving: boolean;
  error: Error | null;
  onSubmit: (race: RaceData) => void;
  onEdit?: () => void;
  children?: ReactNode;
}

export function RaceForm(props: RaceFormProps) {
  const { race, submitLabel, isSaving, error, onSubmit, onEdit, children } = props;
  const [name, setName] = useState(race?.name ?? "");
  const [type, setType] = useState<RaceData["type"]>(race?.type ?? "multi_stage");

  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSubmit({ name, type });
  };

  return (
    <form onSubmit={submit} onChange={onEdit} className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
        <label className="block font-medium">
          Race name
          <input
            type="text"
            required
            maxLength={MAX_NAME_LENGTH}
            className="text-field mt-1 w-full"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        <label className="block font-medium">
          Type
          <select
            // As high as the field next to it.
            className="text-field mt-1 h-10.5 w-full"
            value={type}
            onChange={(event) => setType(event.target.value as RaceData["type"])}
          >
            {TYPES.map((value) => (
              <option key={value} value={value}>
                {RACE_TYPE_NAMES[value]}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="button-primary" disabled={isSaving}>
          {submitLabel}
        </button>
        {children}
      </div>
      <ControlProblem error={error} />
    </form>
  );
}
