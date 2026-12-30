import type { Account } from "../api/session";

interface PageLink {
  to: string;
  title: string;
}

/** The pages in the menus. A role with a page of its own has it after the races. */
export function pagesOf(account: Account | null | undefined): PageLink[] {
  const home = { to: "/", title: "Home" };
  const postMvp = { to: "/post-mvp", title: "Post-MVP" };
  if (!account) {
    return [home, postMvp];
  }
  return [
    home,
    { to: "/races", title: "All races" },
    ...ownPagesOf(account.role),
    postMvp,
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
