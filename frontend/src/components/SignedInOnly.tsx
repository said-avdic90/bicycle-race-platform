import { Link, Outlet } from "react-router";

import { useSession } from "../api/session";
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
      <>
        <h1 className="text-3xl font-semibold">Sign in to see this page</h1>
        <p className="mt-2 text-slate-700">
          Races, results, standings and profiles are for signed-in users.
        </p>
        <Link to="/demo-users" className="button-primary mt-6 inline-block">
          Sign in
        </Link>
      </>
    );
  }
  return <Outlet />;
}
