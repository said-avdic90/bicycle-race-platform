import type { ReactNode } from "react";

import { Avatar } from "./Avatar";

interface ProfileHeaderProps {
  name: string;
  /** A person has a round picture, a team a square one. */
  shape: "round" | "square";
  action: ReactNode;
  children?: ReactNode;
}

/** The top of the page of a rider or a team. */
export function ProfileHeader({ name, shape, action, children }: ProfileHeaderProps) {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-4 rounded-2xl bg-header p-5 text-white sm:px-6">
      <Avatar
        name={name}
        className={`size-16 bg-accent text-2xl text-on-accent ${
          shape === "round" ? "rounded-full" : "rounded-2xl"
        }`}
      />
      <div className="grow">
        <h1 className="text-3xl font-semibold tracking-tight">{name}</h1>
        {children}
      </div>
      {action}
    </div>
  );
}
