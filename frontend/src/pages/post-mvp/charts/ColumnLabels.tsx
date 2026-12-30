interface ColumnLabelsProps {
  labels: string[];
  /** The one that is being read. */
  column: number | null;
}

/** Under a chart. On a phone there is room only for every other label. */
export function ColumnLabels({ labels, column }: ColumnLabelsProps) {
  return (
    <div aria-hidden="true" className="mt-2 flex text-xs text-muted">
      {labels.map((label, index) => (
        <span
          key={label}
          className={`flex w-0 flex-1 justify-center whitespace-nowrap ${
            labels.length > 6 && index % 2 === 1 ? "max-sm:invisible" : ""
          } ${index === column ? "font-semibold text-ink" : ""}`}
        >
          {label}
        </span>
      ))}
    </div>
  );
}
