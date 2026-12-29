interface ShowAllButtonProps {
  showsAll: boolean;
  rowsAtFirst: number;
  riderCount: number;
  onChange: (showsAll: boolean) => void;
}

/** Under a table that starts with only its first rows. */
export function ShowAllButton(props: ShowAllButtonProps) {
  const { showsAll, rowsAtFirst, riderCount, onChange } = props;

  return (
    riderCount > rowsAtFirst && (
      <button
        type="button"
        className="button-secondary mt-3"
        aria-expanded={showsAll}
        onClick={() => onChange(!showsAll)}
      >
        {showsAll ? `Show the first ${rowsAtFirst}` : `Show all ${riderCount} riders`}
      </button>
    )
  );
}
