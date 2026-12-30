interface MiniColumnsProps {
  values: number[];
  /** The same for every row of a table, so that the rows can be compared. */
  highest: number;
}

/** The season of one row of a table at a glance. The numbers are on the page of the row. */
export function MiniColumns({ values, highest }: MiniColumnsProps) {
  return (
    <span aria-hidden="true" className="flex h-7 items-end gap-0.5">
      {values.map((value, index) => (
        <span
          key={index}
          className={`w-1.5 rounded-t-xs ${value > 0 ? "bg-primary" : "bg-line"}`}
          style={{ height: value > 0 ? `${Math.max((value / highest) * 100, 8)}%` : "2px" }}
        />
      ))}
    </span>
  );
}
