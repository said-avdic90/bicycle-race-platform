import { useRef } from "react";
import { Link, NavLink, Outlet, ScrollRestoration } from "react-router";

import { useSession, useSignOut } from "../api/session";
import { ROLE_NAMES } from "../format";
import { Avatar } from "./Avatar";
import { Footer } from "./Footer";
import { Icon } from "./Icon";
import { Logo } from "./Logo";
import { RefreshProblem } from "./Messages";
import { pagesOf } from "./pagesOf";
import { ResetDatabase } from "./ResetDatabase";
import { scrollKey } from "./scrollKey";
import { ThemeButton } from "./ThemeButton";

export function Layout() {
  const homeLink = useRef<HTMLAnchorElement>(null);

  function backToTop() {
    window.scrollTo({ top: 0 });
    // The keyboard goes on from there too.
    homeLink.current?.focus({ preventScroll: true });
  }

  return (
    // On a short page the footer still stands at the bottom of the window.
    <div className="flex min-h-dvh flex-col">
      <header className="bg-header text-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-2 px-4 py-3 lg:gap-x-3">
          <Link
            ref={homeLink}
            to="/"
            className="flex items-center gap-3 font-semibold sm:text-lg"
          >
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
      <main className="mx-auto w-full max-w-5xl grow px-4 py-8">
        <RefreshProblem />
        <Outlet />
      </main>
      <Footer onBackToTop={backToTop} />
      {/* A new page starts at the top, and "back" returns to the same place. */}
      <ScrollRestoration getKey={scrollKey} />
    </div>
  );
}

function Navigation() {
  const session = useSession();

  if (!session.data) {
    return null;
  }
  const { account } = session.data;
  return (
    <nav
      aria-label="Main"
      className="flex flex-wrap gap-1 max-lg:order-last max-lg:-mx-2 max-lg:w-[calc(100%+1rem)] max-sm:gap-x-0 max-sm:text-sm"
    >
      {pagesOf(account).map(({ to, title }) => (
        <NavLink key={to} to={to} className="menu-item">
          {title}
        </NavLink>
      ))}
      {account && <ResetDatabase />}
    </nav>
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
        className="menu-item"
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
