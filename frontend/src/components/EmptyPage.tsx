import type { ReactNode } from "react";

interface EmptyPageProps {
  picture: ReactNode;
  title: string;
  text: string;
  /** Where to go from here. */
  children: ReactNode;
}

/** A whole page that has nothing to show, and says what to do instead. */
export function EmptyPage({ picture, title, text, children }: EmptyPageProps) {
  return (
    <div className="card mx-auto flex max-w-xl flex-col items-center px-5 py-10 text-center sm:px-10 sm:py-14">
      {picture}
      <h1 className="mt-6 text-3xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-3 max-w-md text-muted">{text}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">{children}</div>
    </div>
  );
}
