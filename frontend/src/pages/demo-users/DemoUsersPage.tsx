import type { ReactNode } from "react";
import { Link } from "react-router";

import { type DemoUser, useDemoUsers } from "../../api/demoUsers";
import type { Role } from "../../api/session";
import { Avatar } from "../../components/Avatar";
import { Icon } from "../../components/Icon";
import { EmptyMessage, ErrorMessage, LoadingMessage } from "../../components/Messages";
import { ROLE_NAMES } from "../../format";

const ROLES = Object.keys(ROLE_NAMES) as Role[];

const ROLE_DESCRIPTIONS: Record<Role, string> = {
  fan: "Follows a live stage, reads results and standings, and saves favourites.",
  media: "Sees what a fan sees, the full unofficial result and the decision log.",
  rider: "Sees what a fan sees, and their own standing and stages in “My races”.",
  team_staff: "Sees what a fan sees, and every rider of the team in “My team”.",
  organiser: "Creates races with stages and start lists, and publishes them.",
  commissaire: "Runs a live stage, records events, and corrects and confirms results.",
};

export function DemoUsersPage() {
  const demoUsers = useDemoUsers();

  return (
    <>
      <h1 className="text-3xl font-semibold">Choose a demo user</h1>
      <p className="mt-2 mb-6 text-muted">
        Each role sees and does different things. The sign-in form is filled in for you.
      </p>
      {demoUsers.isPending && <LoadingMessage>Loading demo users…</LoadingMessage>}
      {demoUsers.isLoadingError && <ErrorMessage error={demoUsers.error} />}
      {demoUsers.data && demoUsers.data.length === 0 && (
        <EmptyMessage>There are no demo users yet.</EmptyMessage>
      )}
      {demoUsers.data && demoUsers.data.length > 0 && (
        <div className="card-rows">
          {ROLES.map((role) => (
            <RoleUsers
              key={role}
              role={role}
              users={demoUsers.data.filter((user) => user.role === role)}
            />
          ))}
          <RoleRow title="Guest" description="Sees active and upcoming races and the live top 10, without signing in.">
            <li>
              <Link to="/" className="button-secondary w-full justify-between text-left">
                Open the home page
                <Icon name="arrow-right" />
              </Link>
            </li>
          </RoleRow>
        </div>
      )}
    </>
  );
}

function RoleUsers({ role, users }: { role: Role; users: DemoUser[] }) {
  if (users.length === 0) {
    return null;
  }
  return (
    <RoleRow title={ROLE_NAMES[role]} description={ROLE_DESCRIPTIONS[role]}>
      {users.map((user) => (
        <li key={user.username}>
          <Link
            to={`/sign-in?${new URLSearchParams({ user: user.username })}`}
            className="button-secondary w-full justify-start gap-3 px-3 text-left"
          >
            <Avatar
              name={user.name}
              className="size-8 rounded-full bg-primary-soft text-xs text-primary"
            />
            {user.name}
          </Link>
        </li>
      ))}
    </RoleRow>
  );
}

interface RoleRowProps {
  title: string;
  description: string;
  children: ReactNode;
}

function RoleRow({ title, description, children }: RoleRowProps) {
  return (
    <section
      aria-label={title}
      className="grid gap-x-8 gap-y-3 border-b border-line p-4 last:border-0 sm:px-6 md:grid-cols-[2fr_3fr] md:items-center"
    >
      <div>
        <h2 className="text-lg font-semibold">{title}</h2>
        <p className="text-sm text-muted">{description}</p>
      </div>
      <ul className="grid gap-2 sm:grid-cols-2">{children}</ul>
    </section>
  );
}
