import type { Account } from "../api/session";

interface PageLink {
  to: string;
  title: string;
}

/** The pages in the menus. A role with a page of its own has it after the races. */
export function pagesOf(account: Account | null | undefined): PageLink[] {
  const home = { to: "/", title: "Home" };
  if (!account) {
    return [home];
  }
  return [
    home,
    { to: "/races", title: "All races" },
    ...ownPagesOf(account.role),
    { to: "/post-mvp", title: "Post-MVP" },
  ];
}

function ownPagesOf(role: Account["role"]): PageLink[] {
  switch (role) {
    case "organiser":
      return [{ to: "/setup", title: "Race setup" }];
    case "rider":
      return [{ to: "/my-races", title: "My races" }];
    case "team_staff":
      return [{ to: "/my-team", title: "My team" }];
    default:
      return [];
  }
}
