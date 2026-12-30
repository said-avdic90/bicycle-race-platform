import { Link, Outlet } from "react-router";

import { useSession } from "../api/session";
import { EmptyPage } from "./EmptyPage";
import { Logo } from "./Logo";
import { ErrorMessage, LoadingMessage } from "./Messages";

/** The server refuses guests too. This only tells them what to do. */
export function SignedInOnly() {
  const session = useSession();

  if (session.isPending) {
    return <LoadingMessage>Loading…</LoadingMessage>;
  }
  if (session.isLoadingError) {
    return <ErrorMessage error={session.error} />;
  }
  if (!session.data.account) {
    return (
      <EmptyPage
        picture={
          <span className="flex size-16 items-center justify-center rounded-2xl bg-header text-white">
            <Logo />
          </span>
        }
        title="Sign in to see this page"
        text="Races, results, standings and profiles are for signed-in users. Choose a demo user, and the form is filled in for you."
      >
        <Link to="/demo-users" className="button-primary">
          Sign in
        </Link>
        <Link to="/" className="button-secondary">
          Go to the home page
        </Link>
      </EmptyPage>
    );
  }
  return <Outlet />;
}
