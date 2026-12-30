import type { Account } from "../api/session";

interface PageLink {
  to: string;
  title: string;
}

/** The pages in the menus. A role with a page of its own has it last. */
export function pagesOf(account: Account | null | undefined): PageLink[] {
  const home = { to: "/", title: "Home" };
  if (!account) {
    return [home];
  }
  const pages = [home, { to: "/races", title: "All races" }];
  switch (account.role) {
    case "organiser":
      return [...pages, { to: "/setup", title: "Race setup" }];
    case "rider":
      return [...pages, { to: "/my-races", title: "My races" }];
    case "team_staff":
      return [...pages, { to: "/my-team", title: "My team" }];
    default:
      return pages;
  }
}
