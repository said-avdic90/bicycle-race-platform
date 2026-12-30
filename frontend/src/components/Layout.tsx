import { Link, NavLink, Outlet, ScrollRestoration } from "react-router";

import { useSession, useSignOut } from "../api/session";
import { ROLE_NAMES } from "../format";
import { Avatar } from "./Avatar";
import { Icon } from "./Icon";
import { Logo } from "./Logo";
import { RefreshProblem } from "./Messages";
import { ResetDatabase } from "./ResetDatabase";
import { ThemeButton } from "./ThemeButton";

export function Layout() {
  return (
    <>
      <header className="bg-header text-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-2 gap-y-2 px-4 py-3 lg:gap-x-6">
          <Link to="/" className="flex items-center gap-3 font-semibold sm:text-lg">
            <Logo />
            {/* Two lines on a phone, so that the buttons stay next to it. */}
            <span className="max-sm:w-24 max-sm:text-sm max-sm:leading-tight">
              Bicycle Race Platform
            </span>
          </Link>
          <Navigation />
          <div className="ml-auto flex items-center gap-2">
            <ThemeButton />
            <AccountMenu />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8">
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
    <nav
      aria-label="Main"
      className="flex flex-wrap gap-1 max-lg:order-last max-lg:-mx-3 max-lg:w-full max-sm:-mx-2.5 max-sm:text-sm"
    >
      <NavigationLink to="/">Home</NavigationLink>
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
    <NavLink to={to} className="menu-item">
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
      <Link to="/demo-users" className="button-accent">
        Sign in
      </Link>
    );
  }
  return (
    <>
      <Avatar
        name={account.name}
        className="size-9 rounded-full bg-accent text-sm text-on-accent"
      />
      {/* A phone has room only for the initials. The full name is still read aloud. */}
      <p className="text-sm leading-tight max-sm:sr-only">
        <span className="block font-medium">{account.name}</span>
        <span className="block text-white/75">{ROLE_NAMES[account.role]}</span>
      </p>
      <button
        type="button"
        className="menu-item max-sm:px-2"
        disabled={signOut.isPending}
        onClick={() => signOut.mutate()}
      >
        <Icon name="sign-out" />
        <span className="max-sm:sr-only">Sign out</span>
      </button>
      {signOut.isError && <span role="alert">{signOut.error.message}</span>}
    </>
  );
}
