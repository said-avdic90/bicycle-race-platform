import type { ReactNode } from "react";
import { Link } from "react-router";

import { Icon } from "./Icon";

/** Above the title of a page, to the page it belongs to. */
export function BackLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <p>
      <Link to={to} className="button-link">
        <Icon name="arrow-left" />
        {children}
      </Link>
    </p>
  );
}
