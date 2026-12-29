import { Link, NavLink, Outlet, ScrollRestoration } from "react-router";

import { useSession, useSignOut } from "../api/session";
import { ROLE_NAMES } from "../format";
import { Logo } from "./Logo";
import { RefreshProblem } from "./Messages";
import { ResetDatabase } from "./ResetDatabase";

export function Layout() {
  return (
    <>
      <header className="bg-header text-white">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3">
          <Link to="/" className="flex items-center gap-3 text-lg font-semibold">
            <Logo />
            Bicycle Race Platform
          </Link>
          <Navigation />
          <AccountMenu />
        </div>
      </header>
      <main className="mx-auto max-w-4xl px-4 py-8">
        <RefreshProblem />
        <Outlet />
      </main>
      {/* A new page starts at the top, and "back" returns to the same place. */}
      <ScrollRestoration />
    </>
  );
}

function Navigation() {
  const session = useSession();

  if (!session.data?.account) {
    return null;
  }
  return (
    <nav aria-label="Main" className="mr-auto flex gap-4">
      <NavigationLink to="/races">All races</NavigationLink>
      {session.data.account.role === "organiser" && (
        <NavigationLink to="/setup">Race setup</NavigationLink>
      )}
      {session.data.account.role === "rider" && (
        <NavigationLink to="/my-races">My races</NavigationLink>
      )}
      {session.data.account.role === "team_staff" && (
        <NavigationLink to="/my-team">My team</NavigationLink>
      )}
      <ResetDatabase />
    </nav>
  );
}

function NavigationLink({ to, children }: { to: string; children: string }) {
  return (
    <NavLink
      to={to}
      className="decoration-accent decoration-2 underline-offset-6 hover:underline aria-[current]:underline"
    >
      {children}
    </NavLink>
  );
}

function AccountMenu() {
  const session = useSession();
  const signOut = useSignOut();

  if (!session.data) {
    return null;
  }
  const { account } = session.data;
  if (!account) {
    return (
      <Link to="/demo-users" className="underline underline-offset-4">
        Sign in
      </Link>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
      <span>
        {account.name} <span className="text-white/75">({ROLE_NAMES[account.role]})</span>
      </span>
      <button
        type="button"
        className="cursor-pointer underline underline-offset-4"
        disabled={signOut.isPending}
        onClick={() => signOut.mutate()}
      >
        Sign out
      </button>
      {signOut.isError && <span role="alert">{signOut.error.message}</span>}
    </div>
  );
}
