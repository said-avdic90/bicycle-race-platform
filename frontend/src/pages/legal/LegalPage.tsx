import type { ComponentProps, ReactNode } from "react";

import { Icon } from "../../components/Icon";
import { formatDate } from "../../format";

interface Highlight {
  icon: ComponentProps<typeof Icon>["name"];
  title: string;
  text: string;
}

interface LegalPageProps {
  title: string;
  intro: string;
  updatedOn: string;
  /** The three things to know, for whoever reads nothing else. */
  highlights: Highlight[];
  /** The sections with the whole text. */
  children: ReactNode;
}

/** What the privacy policy and the terms share. */
export function LegalPage({ title, intro, updatedOn, highlights, children }: LegalPageProps) {
  return (
    <article>
      <div className="rounded-2xl bg-header p-5 text-white sm:p-6">
        <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-2 max-w-prose">{intro}</p>
        <p className="mt-3 text-sm text-white/75">Last updated on {formatDate(updatedOn)}</p>
      </div>
      <ul className="mt-4 grid gap-4 sm:grid-cols-3">
        {highlights.map(({ icon, title: name, text }) => (
          <li key={name} className="card p-4">
            <span className="flex size-10 items-center justify-center rounded-xl bg-primary-soft text-primary">
              <Icon name={icon} />
            </span>
            <p className="mt-3 font-semibold">{name}</p>
            <p className="mt-1 text-sm text-muted">{text}</p>
          </li>
        ))}
      </ul>
      <div className="card-rows mt-8">{children}</div>
    </article>
  );
}

export function LegalSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid gap-x-8 gap-y-2 border-b border-line p-4 last:border-0 sm:p-6 lg:grid-cols-[15rem_1fr]">
      <h2 className="text-lg font-semibold">{title}</h2>
      <div className="grid max-w-prose gap-3 leading-relaxed">{children}</div>
    </section>
  );
}

export function LegalList({ children }: { children: ReactNode }) {
  return <ul className="grid list-disc gap-2 pl-5 marker:text-primary">{children}</ul>;
}
