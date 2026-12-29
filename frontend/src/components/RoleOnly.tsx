import { Outlet } from "react-router";

import { type Role, useSession } from "../api/session";
import { EmptyMessage } from "./Messages";

/** The server refuses other roles too. This tells them before they fill in a form. */
export function RoleOnly({ role }: { role: Role }) {
  const session = useSession();

  return session.data?.account?.role === role ? (
    <Outlet />
  ) : (
    <EmptyMessage>Your role does not allow this.</EmptyMessage>
  );
}
