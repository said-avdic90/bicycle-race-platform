import { Link } from "react-router";

import { type DemoUser, useDemoUsers } from "../../api/demoUsers";
import type { Role } from "../../api/session";
import { EmptyMessage, ErrorMessage, LoadingMessage } from "../../components/Messages";
import { ROLE_NAMES } from "../../format";

const ROLES = Object.keys(ROLE_NAMES) as Role[];

export function DemoUsersPage() {
  const demoUsers = useDemoUsers();

  return (
    <>
      <h1 className="text-3xl font-semibold">Choose a demo user</h1>
      <p className="mt-2 text-slate-700">
        Each role sees and does different things. The sign-in form is filled in for you.
      </p>
      <div className="mt-6">
        {demoUsers.isPending && <LoadingMessage>Loading demo users…</LoadingMessage>}
        {demoUsers.isError && <ErrorMessage error={demoUsers.error} />}
        {demoUsers.isSuccess && demoUsers.data.length === 0 && (
          <EmptyMessage>There are no demo users yet.</EmptyMessage>
        )}
        {demoUsers.isSuccess &&
          ROLES.map((role) => (
            <RoleUsers
              key={role}
              role={role}
              users={demoUsers.data.filter((user) => user.role === role)}
            />
          ))}
      </div>
    </>
  );
}

function RoleUsers({ role, users }: { role: Role; users: DemoUser[] }) {
  if (users.length === 0) {
    return null;
  }
  return (
    <section className="mb-6" aria-label={ROLE_NAMES[role]}>
      <h2 className="mb-2 font-semibold">{ROLE_NAMES[role]}</h2>
      <ul className="grid gap-2 sm:grid-cols-2">
        {users.map((user) => (
          <li key={user.username}>
            <Link
              to={`/sign-in?${new URLSearchParams({ user: user.username })}`}
              className="button-secondary block"
            >
              {user.name}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
