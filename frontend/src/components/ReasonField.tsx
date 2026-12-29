import { MAX_REASON_LENGTH } from "../limits";

interface ReasonFieldProps {
  reason: string;
  onChange: (reason: string) => void;
}

/** Every correction and reopening needs a reason. It goes into the decision log. */
export function ReasonField({ reason, onChange }: ReasonFieldProps) {
  return (
    <label className="block font-medium">
      Reason
      <input
        type="text"
        required
        maxLength={MAX_REASON_LENGTH}
        className="text-field mt-1 w-full"
        value={reason}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}
