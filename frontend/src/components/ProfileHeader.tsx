import type { ReactNode } from "react";

import { type Country, Flag } from "./Flag";
import { Picture, type PictureKind } from "./Picture";

interface ProfileHeaderProps {
  name: string;
  picture: PictureKind;
  country: Country;
  action: ReactNode;
  children?: ReactNode;
}

/** The top of the page of a rider or a team. */
export function ProfileHeader(props: ProfileHeaderProps) {
  const { name, picture, country, action, children } = props;

  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-4 rounded-2xl bg-header p-5 text-white sm:gap-x-6 sm:px-6">
      <Picture kind={picture} size="size-20 sm:size-28" />
      {/* On a phone the name stays next to the picture, and the action goes below. */}
      <div className="min-w-0 flex-1 basis-48">
        <h1 className="text-3xl font-semibold tracking-tight">{name}</h1>
        <p className="mt-2 flex items-center gap-2">
          <Flag country={country} alt="" />
          {country.name}
        </p>
        {children}
      </div>
      {action}
    </div>
  );
}
