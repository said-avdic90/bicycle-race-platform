import type { ComponentProps, ReactNode } from "react";

import { Icon } from "./Icon";

/** Things that happened, one after another, joined by a line. */
export function Log({ children }: { children: ReactNode }) {
  return <ol className="card grid gap-6 p-4 sm:px-6">{children}</ol>;
}

export function LogItem({ children }: { children: ReactNode }) {
  return (
    <li className="relative not-last:before:absolute not-last:before:top-11 not-last:before:-bottom-4 not-last:before:left-4.5 not-last:before:w-px not-last:before:bg-control">
      {children}
    </li>
  );
}

interface LogEntryProps {
  icon: ComponentProps<typeof Icon>["name"];
  /** The colors of the symbol. The words next to it say the same. */
  color: string;
  children: ReactNode;
}

export function LogEntry({ icon, color, children }: LogEntryProps) {
  return (
    <div className="flex gap-3">
      <span
        className={`flex size-9 shrink-0 items-center justify-center rounded-full ${color}`}
      >
        <Icon name={icon} />
      </span>
      <div className="min-w-0 pt-1.5">{children}</div>
    </div>
  );
}

/** What somebody wrote, in their own words. */
export function LogQuote({ children }: { children: ReactNode }) {
  return <p className="mt-1.5 border-l-2 border-primary-line pl-3 text-muted">{children}</p>;
}
