import { useState } from "react";

import {
  type OwnEditionDetails,
  type OwnStage,
  useAddStage,
  useChangeStage,
  useDeleteStage,
} from "../../api/raceSetup";
import { DeleteQuestion } from "../../components/DeleteQuestion";
import { Icon } from "../../components/Icon";
import { SmallStageProfile } from "../../components/StageProfile";
import { dayAfter, formatDate, formatShortWaypoint, formatStage } from "../../format";
import { StageForm } from "./StageForm";

/** The stages of a race with everything the organiser can do with them. */
export function StageSetup({ edition }: { edition: OwnEditionDetails }) {
  const { stages, type, can_edit } = edition;
  const isOneDay = type === "one_day";
  const title = isOneDay ? "Stage" : "Stages";

  return (
    <section aria-label={title} className="mb-6">
      <h2 className="text-xl font-semibold">{title}</h2>
      {can_edit && (
        <p className="text-sm text-muted">
          {isOneDay
            ? "A one-day race has exactly one stage."
            : "Stages are numbered by date. A published race has at least one."}
        </p>
      )}
      <ol className="mt-3 grid gap-3">
        {stages.map((stage) => (
          <li key={stage.id}>
            <StageItem stage={stage} canEdit={can_edit} />
          </li>
        ))}
      </ol>
      {stages.length > 0 && <p className="mt-2 text-xs text-muted">Schematic profiles</p>}
      {can_edit && !(isOneDay && stages.length > 0) && (
        <NewStage editionId={edition.id} lastDate={edition.end_date} />
      )}
    </section>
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
    <div className="card grid gap-x-5 gap-y-3 p-4 sm:grid-cols-[9rem_1fr_auto] sm:items-center">
      <SmallStageProfile stage={stage} waypoints={stage.waypoints} color="fill-primary" />
      <StageText stage={stage} />
      {canEdit && action === "delete" && <DeleteStage stage={stage} onClose={close} />}
      {canEdit && action === null && (
        <div className="flex gap-2">
          <button
            type="button"
            className="button-secondary px-3"
            aria-label={`Edit stage ${stage.number}`}
            onClick={() => setAction("edit")}
          >
            <Icon name="pencil" />
            Edit
          </button>
          <button
            type="button"
            className="button-secondary px-3"
            aria-label={`Delete stage ${stage.number}`}
            onClick={() => setAction("delete")}
          >
            <Icon name="trash" />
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
      <p className="text-sm text-muted">{formatDate(stage.date)}</p>
      {stage.waypoints.length > 0 && (
        <ul aria-label="Sprints and climbs" className="mt-2 flex flex-wrap gap-1.5">
          {stage.waypoints.map((waypoint) => (
            <li key={waypoint.id} className="badge bg-quiet tabular-nums">
              {formatShortWaypoint(waypoint)} · km {waypoint.kilometre}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function NewStage({ editionId, lastDate }: { editionId: number; lastDate: string | null }) {
  const [isOpen, setIsOpen] = useState(false);
  const add = useAddStage(editionId);

  if (!isOpen) {
    return (
      <button
        type="button"
        className="button mt-3 w-full border border-dashed border-control py-4 text-primary hover:bg-primary-soft"
        onClick={() => setIsOpen(true)}
      >
        <Icon name="plus" />
        Add stage
      </button>
    );
  }
  return (
    <div className="mt-3">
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
