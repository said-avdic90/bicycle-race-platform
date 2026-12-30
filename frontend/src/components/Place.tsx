/** A place in a classification. The leader has the yellow of the leader's jersey. */
export function Place({ position }: { position: number }) {
  return (
    <span
      className={`inline-flex size-7 items-center justify-center rounded-full text-sm font-semibold ${
        position === 1 ? "bg-accent text-on-accent" : "bg-quiet text-ink"
      }`}
    >
      {position}
    </span>
  );
}
