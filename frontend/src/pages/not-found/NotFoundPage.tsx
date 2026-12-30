import { BackLink } from "../../components/BackLink";

export function NotFoundPage() {
  return (
    <>
      <h1 className="text-3xl font-semibold">Page not found</h1>
      <div className="mt-2">
        <BackLink to="/">Back to the races</BackLink>
      </div>
    </>
  );
}
