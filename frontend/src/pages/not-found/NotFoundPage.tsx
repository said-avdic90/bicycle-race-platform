import { Link } from "react-router";

export function NotFoundPage() {
  return (
    <>
      <h1 className="text-3xl font-semibold">Page not found</h1>
      <p className="mt-2">
        <Link to="/" className="underline underline-offset-4">
          Back to the races
        </Link>
      </p>
    </>
  );
}
