import { NavLink } from "react-router";

interface TabsProps {
  label: string;
  tabs: { to: string; title: string }[];
}

/** Links between the parts of one page. */
export function Tabs({ label, tabs }: TabsProps) {
  return (
    <nav
      aria-label={label}
      className="mt-6 mb-6 flex flex-wrap gap-x-6 gap-y-2 border-b border-slate-300"
    >
      {tabs.map((tab) => (
        <NavLink key={tab.to} to={tab.to} end className="tab">
          {tab.title}
        </NavLink>
      ))}
    </nav>
  );
}
