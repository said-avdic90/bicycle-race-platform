import { Icon } from "../../components/Icon";

interface RemoveButtonProps {
  /** What it removes, for those who cannot see where it stands. */
  label: string;
  disabled?: boolean;
  onClick: () => void;
}

/** A small cross at the end of a row. */
export function RemoveButton({ label, disabled, onClick }: RemoveButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted transition-colors hover:bg-danger-soft hover:text-danger disabled:cursor-wait disabled:opacity-60"
      disabled={disabled}
      onClick={onClick}
    >
      <Icon name="close" />
    </button>
  );
}
