interface StatisticsProps {
  /** A title and its value. An empty value is shown as a dash. */
  items: [title: string, value: number | string | null][];
}

/** Two or three numbers next to each other, which say the most about a rider or a team. */
export function Statistics({ items }: StatisticsProps) {
  return (
    <dl className="card mt-4 grid auto-cols-fr grid-flow-col divide-x divide-line">
      {items.map(([title, value]) => (
        <div key={title} className="flex flex-col-reverse justify-end px-4 py-3 sm:px-6 sm:py-4">
          <dt className="text-sm text-muted">{title}</dt>
          <dd className="text-2xl font-semibold tabular-nums sm:text-3xl">{value ?? "–"}</dd>
        </div>
      ))}
    </dl>
  );
}
