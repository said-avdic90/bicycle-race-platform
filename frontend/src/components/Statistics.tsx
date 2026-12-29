interface StatisticsProps {
  /** A title and its value. An empty value is shown as a dash. */
  items: [title: string, value: number | string | null][];
}

export function Statistics({ items }: StatisticsProps) {
  return (
    <dl className="mt-6 flex flex-wrap gap-4">
      {items.map(([title, value]) => (
        <div
          key={title}
          className="flex flex-col-reverse rounded-lg border border-line bg-surface px-4 py-3"
        >
          <dt className="text-sm text-muted">{title}</dt>
          <dd className="text-2xl font-semibold tabular-nums">{value ?? "–"}</dd>
        </div>
      ))}
    </dl>
  );
}
