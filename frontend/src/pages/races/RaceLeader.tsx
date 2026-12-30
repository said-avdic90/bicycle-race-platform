import type { ListedEdition } from "../../api/races";
import { Avatar } from "../../components/Avatar";
import { RiderLink } from "../../components/ProfileLinks";

interface RaceLeaderProps {
  leader: NonNullable<ListedEdition["leader"]>;
  /** What the rider did, for example "Won by". */
  text: string;
  mutedText: string;
}

/** The rider in first place, with the yellow of the leader's jersey. */
export function RaceLeader({ leader, text, mutedText }: RaceLeaderProps) {
  const { entry } = leader;

  return (
    <div className="flex items-center gap-3">
      <Avatar
        name={entry.rider_name}
        className="size-10 rounded-full bg-accent text-sm text-on-accent"
      />
      <p className="leading-tight">
        <span className={`block text-sm ${mutedText}`}>{text}</span>
        <span className="font-semibold">
          <RiderLink id={entry.rider_id} name={entry.rider_name} />
        </span>{" "}
        <span className={`text-sm ${mutedText}`}>{entry.team_name}</span>
      </p>
    </div>
  );
}
