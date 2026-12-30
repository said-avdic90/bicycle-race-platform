import type { GroupKind } from "../api/races";
import { GROUP_NAMES } from "../format";

const COLORS: Record<GroupKind, string> = {
  breakaway: "bg-accent text-on-accent",
  chasers: "bg-primary-line text-ink",
  peloton: "bg-primary text-on-primary",
  dropped: "bg-quiet text-muted",
};

/** A group on the road and how many riders it has. */
export function GroupBadge({ kind, riderCount }: { kind: GroupKind; riderCount: number }) {
  return (
    <span className={`badge ${COLORS[kind]}`}>
      {GROUP_NAMES[kind]} · {riderCount}
    </span>
  );
}
