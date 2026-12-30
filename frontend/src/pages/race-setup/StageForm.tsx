import { type FormEvent, useState } from "react";

import type { OwnStage, StageData, WaypointData } from "../../api/raceSetup";
import { ControlProblem } from "../../components/ControlPanel";
import { Icon } from "../../components/Icon";
import { STAGE_TYPE_NAMES } from "../../format";
import { MAX_STAGE_KM } from "../../limits";
import { RemoveButton } from "./RemoveButton";
import { StageSketch } from "./StageSketch";

const STAGE_TYPES = Object.keys(STAGE_TYPE_NAMES) as StageData["type"][];
const KM_STEP = 0.1;

const SPRINT = "sprint";
/** A sprint or a category of climb, chosen in one field. */
const WAYPOINT_OPTIONS = [
  { value: SPRINT, name: "Sprint" },
  { value: "1", name: "Climb, category 1 (hardest)" },
  { value: "2", name: "Climb, category 2" },
  { value: "3", name: "Climb, category 3 (easiest)" },
];

interface WaypointFields {
  /** The value of one of the options. */
  option: string;
  kilometre: string;
}

interface StageFormProps {
  title: string;
  /** The stage to change. Without it, the form is for a new one. */
  stage?: OwnStage;
  defaultDate: string;
  submitLabel: string;
  isSaving: boolean;
  error: Error | null;
  onSubmit: (stage: StageData) => void;
  onCancel: () => void;
}

export function StageForm(props: StageFormProps) {
  const { title, stage, defaultDate, submitLabel, isSaving, error, onSubmit, onCancel } = props;
  const [date, setDate] = useState(defaultDate);
  const [type, setType] = useState<StageData["type"]>(stage?.type ?? "flat");
  const [distance, setDistance] = useState(stage ? String(stage.distance_km) : "");
  const [waypoints, setWaypoints] = useState(stage?.waypoints.map(waypointFields) ?? []);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSubmit({
      date,
      type,
      distance_km: Number(distance),
      waypoints: waypoints.map(waypointData),
    });
  };

  return (
    <form
      onSubmit={submit}
      aria-label={title}
      className="card grid gap-5 border-primary p-4 ring-1 ring-primary sm:p-6"
    >
      <h3 className="text-lg font-semibold">{title}</h3>
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="block font-medium">
          Date
          <input
            type="date"
            required
            className="text-field mt-1 h-10.5 w-full"
            value={date}
            onChange={(event) => setDate(event.target.value)}
          />
        </label>
        <label className="block font-medium">
          Type
          <select
            className="text-field mt-1 h-10.5 w-full"
            value={type}
            onChange={(event) => setType(event.target.value as StageData["type"])}
          >
            {STAGE_TYPES.map((value) => (
              <option key={value} value={value}>
                {STAGE_TYPE_NAMES[value]}
              </option>
            ))}
          </select>
        </label>
        <label className="block font-medium">
          Distance in km
          <input
            type="number"
            required
            min={KM_STEP}
            max={MAX_STAGE_KM}
            step={KM_STEP}
            className="text-field mt-1 h-10.5 w-full"
            value={distance}
            onChange={(event) => setDistance(event.target.value)}
          />
        </label>
      </div>
      <WaypointFieldset waypoints={waypoints} onChange={setWaypoints} />
      <StageSketch
        type={type}
        distance_km={Number(distance)}
        waypoints={waypoints.map(waypointData)}
      />
      <div className="flex flex-wrap gap-3">
        <button type="submit" className="button-primary" disabled={isSaving}>
          {submitLabel}
        </button>
        <button type="button" className="button-secondary" onClick={onCancel}>
          Cancel
        </button>
      </div>
      <ControlProblem error={error} />
    </form>
  );
}

interface WaypointFieldsetProps {
  waypoints: WaypointFields[];
  onChange: (waypoints: WaypointFields[]) => void;
}

function WaypointFieldset({ waypoints, onChange }: WaypointFieldsetProps) {
  const change = (index: number, changes: Partial<WaypointFields>) =>
    onChange(waypoints.map((one, other) => (other === index ? { ...one, ...changes } : one)));

  return (
    <fieldset>
      <legend className="font-medium">Sprints and climbs</legend>
      <ul>
        {waypoints.map((waypoint, index) => (
          <li key={index} className="mt-4 flex flex-wrap items-center gap-2 sm:mt-2">
            <select
              aria-label={`Kind of sprint or climb ${index + 1}`}
              className="text-field h-10.5 grow max-sm:w-full"
              value={waypoint.option}
              onChange={(event) => change(index, { option: event.target.value })}
            >
              {WAYPOINT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.name}
                </option>
              ))}
            </select>
            <label className="flex items-center gap-2">
              at km
              <input
                type="number"
                required
                min={KM_STEP}
                step={KM_STEP}
                aria-label={`Kilometre of sprint or climb ${index + 1}`}
                className="text-field w-24"
                value={waypoint.kilometre}
                onChange={(event) => change(index, { kilometre: event.target.value })}
              />
            </label>
            <RemoveButton
              label={`Remove sprint or climb ${index + 1}`}
              onClick={() => onChange(waypoints.filter((_, other) => other !== index))}
            />
          </li>
        ))}
      </ul>
      <button
        type="button"
        className="button-secondary mt-3"
        onClick={() => onChange([...waypoints, { option: SPRINT, kilometre: "" }])}
      >
        <Icon name="plus" />
        Add sprint or climb
      </button>
    </fieldset>
  );
}

function waypointFields(waypoint: WaypointData): WaypointFields {
  return {
    option: waypoint.category === null ? SPRINT : String(waypoint.category),
    kilometre: String(waypoint.kilometre),
  };
}

function waypointData({ option, kilometre }: WaypointFields): WaypointData {
  const isSprint = option === SPRINT;
  return {
    kind: isSprint ? "sprint" : "climb",
    category: isSprint ? null : Number(option),
    kilometre: Number(kilometre),
  };
}
