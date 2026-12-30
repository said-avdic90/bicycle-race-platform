import { NavLink } from "react-router";

import type { OwnEditionDetails } from "../../api/raceSetup";
import { Icon } from "../../components/Icon";
import { countRiders, countStages } from "../../format";

interface Step {
  to: string;
  title: string;
  isDone: boolean;
  /** How far this part is. */
  state: string;
}

/** The parts of the setup in the order in which an organiser goes through them. */
export function SetupSteps({ edition }: { edition: OwnEditionDetails }) {
  const { stage_count: stageCount, start_list: startList } = edition;
  const steps: Step[] = [
    {
      to: ".",
      title: "Race and stages",
      isDone: stageCount > 0,
      state: stageCount > 0 ? countStages(stageCount) : "No stages yet",
    },
    {
      to: "start-list",
      title: "Start list",
      isDone: startList.length > 0,
      state: startList.length > 0 ? countRiders(startList.length) : "No riders yet",
    },
  ];
  if (!edition.is_published) {
    const state = stageCount > 0 ? "Ready to publish" : "Needs a stage first";
    steps.push({ to: "publish", title: "Publish", isDone: false, state });
  }

  return (
    <nav aria-label="Race setup" className="my-6">
      <ol className="grid auto-cols-fr grid-flow-col gap-2 sm:gap-3">
        {steps.map((step, index) => (
          <li key={step.to}>
            <NavLink
              to={step.to}
              end
              className="card flex h-full flex-col gap-2 p-3 transition-colors hover:border-control aria-[current]:border-primary aria-[current]:bg-primary-soft aria-[current]:ring-1 aria-[current]:ring-primary sm:flex-row sm:items-center sm:gap-3"
            >
              <StepMarker number={index + 1} isDone={step.isDone} />
              <span className="leading-tight">
                <span className="block font-semibold max-sm:text-sm">{step.title}</span>
                <span className="block text-sm text-muted max-sm:text-xs">{step.state}</span>
              </span>
            </NavLink>
          </li>
        ))}
      </ol>
    </nav>
  );
}

function StepMarker({ number, isDone }: { number: number; isDone: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${
        isDone ? "bg-primary text-on-primary" : "border border-control bg-surface"
      }`}
    >
      {isDone ? <Icon name="check" /> : number}
    </span>
  );
}
