import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToString } from "react-dom/server";
import { MemoryRouter, Route, Routes } from "react-router";
import { expect, it } from "vitest";

import { StagePage } from "./StagePage";

const STAGES = [
  { id: 11, number: 1 },
  { id: 12, number: 2 },
  { id: 13, number: 3 },
];

function render(id: number, number: number): string {
  const queryClient = new QueryClient();
  queryClient.setQueryData(["stage", String(id)], {
    id,
    number,
    date: "2026-06-12",
    type: "flat",
    distance_km: 140,
    state: "scheduled",
    edition_id: 1,
    edition_name: "Test Tour",
    edition_year: 2026,
    edition_type: "multi_stage",
    waypoints: [],
    live: null,
    events: [],
  });
  queryClient.setQueryData(["edition", "1"], { stages: STAGES });
  return renderToString(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[`/stages/${id}`]}>
        <Routes>
          <Route path="/stages/:stageId" element={<StagePage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

it("leads to the stages before and after this one", () => {
  const page = render(12, 2);

  expect(page).toContain('href="/stages/11"');
  expect(page).toContain('href="/stages/13"');
});

it("leads nowhere before the first stage or after the last one", () => {
  const links = /href="\/stages\/\d+"/g;

  expect(render(11, 1).match(links)).toEqual(['href="/stages/12"']);
  expect(render(13, 3).match(links)).toEqual(['href="/stages/12"']);
});
