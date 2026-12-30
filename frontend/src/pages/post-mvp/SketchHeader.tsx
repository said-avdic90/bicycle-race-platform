import type { ReactNode } from "react";

import { BackLink } from "../../components/BackLink";

interface SketchHeaderProps {
  back: { to: string; title: string };
  title: string;
  text: ReactNode;
  /** What of this is made up. */
  note?: string;
  picture?: ReactNode;
  facts: { title: string; value: string }[];
}

/** The top of a sketch: what it is, and the few numbers that matter most. */
export function SketchHeader({ back, title, text, note, picture, facts }: SketchHeaderProps) {
  return (
    <>
      <BackLink to={back.to}>{back.title}</BackLink>
      <div className="mt-2 mb-4 grid gap-5 rounded-2xl bg-header p-5 text-white sm:p-6 lg:grid-cols-[1fr_auto] lg:items-center">
        <div className="flex items-center gap-4 sm:gap-6">
          {picture}
          <div className="min-w-0">
            <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
            <div className="mt-2 max-w-prose">{text}</div>
            {note && <p className="mt-1 text-sm text-white/75">{note}</p>}
          </div>
        </div>
        <dl className="grid grid-cols-3 gap-2 sm:gap-3">
          {facts.map((fact) => (
            <div
              key={fact.title}
              className="flex flex-col-reverse justify-end rounded-xl bg-header-soft px-3 py-2 sm:min-w-28 sm:px-4 sm:py-3"
            >
              <dt className="text-xs text-white/80 sm:text-sm">{fact.title}</dt>
              <dd className="text-xl font-semibold sm:text-2xl">{fact.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </>
  );
}
