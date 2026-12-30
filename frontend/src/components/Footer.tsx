import type { ReactNode } from "react";
import { Link } from "react-router";

import { REFRESH_SECONDS } from "../api/refresh";
import { useSession } from "../api/session";
import { Icon } from "./Icon";
import { Logo } from "./Logo";
import { pagesOf } from "./pagesOf";

interface FooterProps {
  onBackToTop: () => void;
}

export function Footer({ onBackToTop }: FooterProps) {
  return (
    <footer className="mt-10">
      <Mountains />
      <div className="bg-header text-white">
        <div className="mx-auto max-w-5xl px-4 pt-6 pb-4">
          <div className="grid grid-cols-[2fr_3fr] gap-x-6 gap-y-8 lg:grid-cols-[2fr_1fr_2fr] lg:gap-x-12">
            <div className="max-lg:col-span-2">
              <p className="flex items-center gap-3 text-lg font-semibold">
                <Logo />
                Bicycle Race Platform
              </p>
              <p className="mt-3 text-sm text-white/75">Create, run and follow bicycle races.</p>
            </div>
            <Pages />
            <Column title="About this demo">
              <p>All riders, teams and races are fictional.</p>
              <p>Results and standings refresh every {REFRESH_SECONDS} seconds.</p>
            </Column>
          </div>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-t border-white/15 pt-3 text-sm">
            <ul className="flex flex-wrap gap-x-5 gap-y-2 text-white/75">
              <li>
                <Link to="/privacy" className="name-link">
                  Privacy policy
                </Link>
              </li>
              <li>
                <Link to="/terms" className="name-link">
                  Terms and conditions
                </Link>
              </li>
            </ul>
            <button type="button" className="menu-item -mr-2.5 ml-auto sm:-mr-3" onClick={onBackToTop}>
              Back to top
              <Icon name="arrow-up" />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}

function Pages() {
  const session = useSession();
  const account = session.data?.account;

  return (
    <nav aria-label="Footer">
      <Column title="Pages">
        <ul className="grid justify-items-start gap-2">
          {pagesOf(account).map(({ to, title }) => (
            <li key={to}>
              <Link to={to} className="name-link">
                {title}
              </Link>
            </li>
          ))}
          {session.data && !account && (
            <li>
              <Link to="/demo-users" className="name-link">
                Sign in
              </Link>
            </li>
          )}
        </ul>
      </Column>
    </nav>
  );
}

function Column({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h2 className="mb-3 font-semibold">{title}</h2>
      <div className="grid gap-2 text-sm text-white/75">{children}</div>
    </div>
  );
}

/** The page ends in mountains, like the ones in the logo. Only a decoration, not a real stage. */
function Mountains() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1200 80"
      preserveAspectRatio="none"
      className="-mb-0.5 block h-14 w-full sm:h-20"
    >
      {/* Ends behind the front one, or its color would show at the lower edge. */}
      <path
        className="fill-primary-line"
        d="M0 72V48C47 48 86 26 105 14C125 26 166 50 215 50C316 50 400 20 440 8C462 20 506 48 560 48C639 48 704 32 735 20C756 32 798 50 850 50C893 50 928 16 945 4C971 16 1025 48 1090 48C1140 48 1150 24 1200 24V72Z"
      />
      <path
        className="fill-header"
        d="M0 80V66C104 66 189 38 230 26C251 38 293 62 345 62C379 62 406 58 420 46C440 58 480 66 530 66C580 66 620 46 640 34C667 46 722 68 790 68C920 68 1028 32 1080 20C1102 32 1146 60 1200 60V80Z"
      />
    </svg>
  );
}
