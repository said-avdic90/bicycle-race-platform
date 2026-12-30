import { Link } from "react-router";

import { EmptyPage } from "../../components/EmptyPage";

export function NotFoundPage() {
  return (
    <EmptyPage
      picture={<LostWheel />}
      title="Page not found"
      text="This address leads off the course. Check it for a typing mistake, or start again from the home page."
    >
      <Link to="/" className="button-primary">
        Go to the home page
      </Link>
    </EmptyPage>
  );
}

/** The bicycle of the logo, whose front wheel has rolled away. */
function LostWheel() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 8 100 38"
      className="h-24 w-auto fill-none stroke-current stroke-4 sm:h-28"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M2 43.5h96" className="stroke-line stroke-2" />
      <circle cx="11.5" cy="32" r="8.5" />
      <path d="M11.5 32 21.5 12l6 10 3-4 6 14" />
      <circle cx="82" cy="32" r="8.5" className="stroke-accent" />
      <path d="M52 27h12M57 34h9" className="stroke-control stroke-2" />
    </svg>
  );
}
