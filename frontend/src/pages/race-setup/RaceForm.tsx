import { type FormEvent, type ReactNode, useState } from "react";

import type { RaceData } from "../../api/raceSetup";
import { ControlProblem } from "../../components/ControlPanel";
import { RACE_TYPE_NAMES } from "../../format";
import { MAX_NAME_LENGTH } from "../../limits";

const TYPES = Object.keys(RACE_TYPE_NAMES) as RaceData["type"][];

const TYPE_DESCRIPTIONS: Record<RaceData["type"], string> = {
  multi_stage: "A race over several stages, with five classifications.",
  one_day: "Exactly one stage. Its result is the result of the race.",
};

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
      <fieldset>
        <legend className="font-medium">Type</legend>
        <div className="mt-1 grid gap-3 sm:grid-cols-2">
          {TYPES.map((value) => (
            <label
              key={value}
              className="card flex cursor-pointer gap-3 p-3 transition-colors hover:border-control has-checked:border-primary has-checked:bg-primary-soft has-checked:ring-1 has-checked:ring-primary"
            >
              <input
                type="radio"
                name="type"
                value={value}
                checked={type === value}
                className="mt-1 size-4 accent-primary"
                onChange={() => setType(value)}
              />
              <span>
                <span className="block font-medium">{RACE_TYPE_NAMES[value]}</span>
                <span className="block text-sm text-muted">{TYPE_DESCRIPTIONS[value]}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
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
