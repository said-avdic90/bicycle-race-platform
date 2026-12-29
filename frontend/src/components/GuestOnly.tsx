import { Navigate, Outlet } from "react-router";

import { useSession } from "../api/session";

/** Signing in ends here too: the session is loaded again, and the user goes to the home page. */
export function GuestOnly() {
  const session = useSession();

  return session.data?.account ? <Navigate to="/" replace /> : <Outlet />;
}
