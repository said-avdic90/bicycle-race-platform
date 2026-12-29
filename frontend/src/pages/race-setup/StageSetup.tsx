import { useState } from "react";

import {
  type OwnEditionDetails,
  type OwnStage,
  useAddStage,
  useChangeStage,
  useDeleteStage,
} from "../../api/raceSetup";
import { ControlPanel } from "../../components/ControlPanel";
import { DeleteQuestion } from "../../components/DeleteQuestion";
import { dayAfter, formatDate, formatStage, formatWaypoint } from "../../format";
import { StageForm } from "./StageForm";

/** The stages of a race with everything the organiser can do with them. */
export function StageSetup({ edition }: { edition: OwnEditionDetails }) {
  const { stages, type, can_edit } = edition;
  const isOneDay = type === "one_day";

  return (
    <ControlPanel title={isOneDay ? "Stage" : "Stages"}>
      <p className="mb-4 text-sm text-slate-600">
        {isOneDay
          ? "A one-day race has exactly one stage."
          : "Stages are numbered by date. A published race has at least one."}
      </p>
      <ol>
        {stages.map((stage) => (
          <li key={stage.id} className="border-b border-blue-200 py-4 first:pt-0 last:border-0 last:pb-0">
            <StageItem stage={stage} canEdit={can_edit} />
          </li>
        ))}
      </ol>
      {can_edit && !(isOneDay && stages.length > 0) && (
        <NewStage editionId={edition.id} lastDate={edition.end_date} />
      )}
    </ControlPanel>
  );
}

type Action = "edit" | "delete";

function StageItem({ stage, canEdit }: { stage: OwnStage; canEdit: boolean }) {
  const [action, setAction] = useState<Action | null>(null);
  const close = () => setAction(null);

  if (canEdit && action === "edit") {
    return <ChangeStage stage={stage} onClose={close} />;
  }
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <StageText stage={stage} />
      {canEdit && action === "delete" && <DeleteStage stage={stage} onClose={close} />}
      {canEdit && action === null && (
        <div className="flex gap-2">
          <button
            type="button"
            className="button-secondary"
            aria-label={`Edit stage ${stage.number}`}
            onClick={() => setAction("edit")}
          >
            Edit
          </button>
          <button
            type="button"
            className="button-secondary"
            aria-label={`Delete stage ${stage.number}`}
            onClick={() => setAction("delete")}
          >
            Delete
          </button>
        </div>
      )}
    </div>
  );
}

function StageText({ stage }: { stage: OwnStage }) {
  return (
    <div>
      <h3 className="font-semibold">
        Stage {stage.number}: {formatStage(stage)}
      </h3>
      <p className="text-slate-600">{formatDate(stage.date)}</p>
      <ul className="mt-1 text-sm">
        {stage.waypoints.map((waypoint) => (
          <li key={waypoint.id}>
            <span className="tabular-nums">Km {waypoint.kilometre}</span> ·{" "}
            {formatWaypoint(waypoint)}
          </li>
        ))}
      </ul>
    </div>
  );
}

function NewStage({ editionId, lastDate }: { editionId: number; lastDate: string | null }) {
  const [isOpen, setIsOpen] = useState(false);
  const add = useAddStage(editionId);

  if (!isOpen) {
    return (
      <button type="button" className="button-secondary mt-4" onClick={() => setIsOpen(true)}>
        Add stage
      </button>
    );
  }
  return (
    <div className="mt-4">
      <StageForm
        title="New stage"
        // Most races have a stage every day.
        defaultDate={lastDate ? dayAfter(lastDate) : ""}
        submitLabel="Add stage"
        isSaving={add.isPending}
        error={add.error}
        onSubmit={(stage) => add.mutate(stage, { onSuccess: () => setIsOpen(false) })}
        onCancel={() => setIsOpen(false)}
      />
    </div>
  );
}

function ChangeStage({ stage, onClose }: { stage: OwnStage; onClose: () => void }) {
  const change = useChangeStage(stage.id);

  return (
    <StageForm
      title={`Stage ${stage.number}`}
      stage={stage}
      defaultDate={stage.date}
      submitLabel="Save stage"
      isSaving={change.isPending}
      error={change.error}
      onSubmit={(changed) => change.mutate(changed, { onSuccess: onClose })}
      onCancel={onClose}
    />
  );
}

function DeleteStage({ stage, onClose }: { stage: OwnStage; onClose: () => void }) {
  const remove = useDeleteStage(stage.id);

  return (
    <DeleteQuestion
      question={`Delete stage ${stage.number}?`}
      isDeleting={remove.isPending}
      error={remove.error}
      onDelete={() => remove.mutate(undefined)}
      onKeep={onClose}
    />
  );
}
