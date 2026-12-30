// The same for everyone until riders and teams can add their own pictures.
const PICTURES = {
  rider: { address: "/placeholders/rider.svg", shape: "rounded-full" },
  team: { address: "/placeholders/team.svg", shape: "rounded-[22%]" },
};

export type PictureKind = keyof typeof PICTURES;

interface PictureProps {
  kind: PictureKind;
  size: string;
  /** Whoever is first has a yellow ring. The place always stands next to it too. */
  isFirst?: boolean;
}

/** The picture of a rider or the logo of a team, always next to the name. */
export function Picture({ kind, size, isFirst = false }: PictureProps) {
  const { address, shape } = PICTURES[kind];

  return (
    <img
      src={address}
      alt=""
      className={`shrink-0 ${size} ${shape} ${isFirst ? "ring-3 ring-accent" : ""}`}
    />
  );
}
