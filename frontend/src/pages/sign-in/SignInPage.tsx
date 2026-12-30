import { Link, useSearchParams } from "react-router";

import { type DemoUser, useDemoUsers } from "../../api/demoUsers";
import { useSignIn } from "../../api/session";
import { Avatar } from "../../components/Avatar";
import { Logo } from "../../components/Logo";
import { ErrorMessage, LoadingMessage } from "../../components/Messages";
import { ROLE_NAMES } from "../../format";

export function SignInPage() {
  const [searchParams] = useSearchParams();
  const demoUsers = useDemoUsers();
  const username = searchParams.get("user");

  return (
    <div className="card mx-auto max-w-md p-5 sm:p-8">
      <span className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-header text-white">
        <Logo />
      </span>
      <h1 className="mt-4 text-center text-3xl font-semibold">Sign in</h1>
      {demoUsers.isPending && <LoadingMessage>Loading…</LoadingMessage>}
      {demoUsers.isLoadingError && (
        <div className="mt-6">
          <ErrorMessage error={demoUsers.error} />
        </div>
      )}
      {demoUsers.data && (
        <SignInForm demoUser={demoUsers.data.find((user) => user.username === username)} />
      )}
    </div>
  );
}

/** Whose name and password are in the form, or where to find one. */
function ChosenUser({ demoUser }: { demoUser: DemoUser | undefined }) {
  if (!demoUser) {
    return (
      <Link to="/demo-users" className="button-secondary">
        Choose a demo user
      </Link>
    );
  }
  return (
    <div className="flex items-center gap-3 rounded-lg bg-primary-soft p-3">
      <Avatar name={demoUser.name} className="size-10 rounded-full bg-primary text-sm text-on-primary" />
      <p className="grow leading-tight">
        <span className="block font-medium">{demoUser.name}</span>
        <span className="block text-sm text-muted">
          {ROLE_NAMES[demoUser.role]}, filled in for you
        </span>
      </p>
      <Link to="/demo-users" className="button-secondary">
        Change<span className="sr-only"> the demo user</span>
      </Link>
    </div>
  );
}

function SignInForm({ demoUser }: { demoUser: DemoUser | undefined }) {
  const signIn = useSignIn();

  return (
    <form
      className="mt-6 grid gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        signIn.mutate({
          username: String(form.get("username")),
          password: String(form.get("password")),
        });
      }}
    >
      <ChosenUser demoUser={demoUser} />
      <label className="grid gap-1 font-medium">
        Username
        <input
          name="username"
          className="text-field"
          autoComplete="username"
          autoCapitalize="none"
          required
          defaultValue={demoUser?.username}
        />
      </label>
      <label className="grid gap-1 font-medium">
        Password
        <input
          name="password"
          type="password"
          className="text-field"
          autoComplete="current-password"
          required
          defaultValue={demoUser?.password}
        />
      </label>
      {signIn.isError && (
        <p role="alert" className="text-danger">
          {signIn.error.message}
        </p>
      )}
      <button type="submit" className="button-primary" disabled={signIn.isPending}>
        Sign in
      </button>
    </form>
  );
}
