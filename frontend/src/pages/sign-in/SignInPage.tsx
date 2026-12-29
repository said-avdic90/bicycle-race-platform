import { Link, useSearchParams } from "react-router";

import { type DemoUser, useDemoUsers } from "../../api/demoUsers";
import { useSignIn } from "../../api/session";
import { ErrorMessage, LoadingMessage } from "../../components/Messages";

export function SignInPage() {
  const [searchParams] = useSearchParams();
  const demoUsers = useDemoUsers();
  const username = searchParams.get("user");

  return (
    <div className="mx-auto max-w-sm">
      <h1 className="text-3xl font-semibold">Sign in</h1>
      {demoUsers.isPending && <LoadingMessage>Loading…</LoadingMessage>}
      {demoUsers.isLoadingError && (
        <div className="mt-6">
          <ErrorMessage error={demoUsers.error} />
        </div>
      )}
      {demoUsers.data && (
        <SignInForm demoUser={demoUsers.data.find((user) => user.username === username)} />
      )}
      <p className="mt-6">
        <Link to="/demo-users" className="underline underline-offset-4">
          Choose a demo user
        </Link>
      </p>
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
      {demoUser && <p className="text-slate-700">Filled in for the demo user {demoUser.name}.</p>}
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
        <p role="alert" className="text-red-800">
          {signIn.error.message}
        </p>
      )}
      <button type="submit" className="button-primary" disabled={signIn.isPending}>
        Sign in
      </button>
    </form>
  );
}
