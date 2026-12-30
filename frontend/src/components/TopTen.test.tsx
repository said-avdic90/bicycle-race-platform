import { renderToString } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { expect, it } from "vitest";

import type { GapRow } from "../api/races";
import { TopTen } from "./TopTen";

/** Three riders in front, and the others together 97 seconds later. */
function firstRiders(count: number): GapRow[] {
  return Array.from({ length: count }, (_, index) => ({
    position: index + 1,
    gap_seconds: index < 3 ? 0 : 97,
    entry: {
      id: 70 + index,
      bib_number: 20 + index,
      rider_id: 30 + index,
      rider_name: `Rider Number${index + 1}`,
      team_id: 2,
      team_name: "Test Team",
    },
  }));
}

function render(rows: GapRow[], hasLinks: boolean): string {
  return renderToString(
    <MemoryRouter>
      <TopTen rows={rows} hasLinks={hasLinks} />
    </MemoryRouter>,
  );
}

function listItems(html: string): string[] {
  return html
    .split(/<li(?= |>)/)
    .slice(1)
    .map((item) => item.slice(item.indexOf(">") + 1).replaceAll(/<[^>]*>/g, "|"));
}

it("shows ten riders in their order, each with a gap", () => {
  const items = listItems(render(firstRiders(10), true));

  expect(items).toHaveLength(10);
  items.forEach((item, index) => {
    expect(item).toContain(`|${index + 1}|`);
    expect(item).toContain(`|Rider Number${index + 1}|`);
    expect(item).toContain(index < 3 ? "|0:00|" : "|+1:37|");
  });
});

it("shows a picture of every rider, with a yellow ring only for the first", () => {
  const html = render(firstRiders(10), true);

  expect(html.match(/src="\/placeholders\/rider\.svg"/g)).toHaveLength(10);
  expect(html.match(/ring-accent/g)).toHaveLength(1);
});

it("numbers the second list from the fourth place", () => {
  expect(render(firstRiders(10), true)).toContain('<ol start="4"');
});

it("has no empty second list for three riders", () => {
  const html = render(firstRiders(3), true);

  expect(listItems(html)).toHaveLength(3);
  expect(html.match(/<ol/g)).toHaveLength(1);
});

it("has links to riders and teams only for those who can open them", () => {
  expect(render(firstRiders(4), true)).toContain('href="/riders/33"');
  expect(render(firstRiders(4), true)).toContain('href="/teams/2"');
  expect(render(firstRiders(4), false)).not.toContain("<a ");
});
