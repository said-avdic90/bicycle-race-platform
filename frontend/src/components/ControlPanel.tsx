import type { ReactNode } from "react";

/** A part of the page that only the person in charge of the race or stage sees. */
export function ControlPanel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section
      aria-label={title}
      className="mb-6 rounded-xl border border-primary-line bg-primary-soft p-4"
    >
      <h2 className="mb-3 font-semibold">{title}</h2>
      {children}
    </section>
  );
}

/** Why the server refused the last action. */
export function ControlProblem({ error }: { error: Error | null }) {
  return (
    error && (
      <p role="alert" className="mt-3 text-danger">
        {error.message}
      </p>
    )
  );
}
