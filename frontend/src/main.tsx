import { QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router";

import { queryClient } from "./api/queryClient";
import { GuestOnly } from "./components/GuestOnly";
import { Layout } from "./components/Layout";
import { RoleOnly } from "./components/RoleOnly";
import { SignedInOnly } from "./components/SignedInOnly";
import "./index.css";
import { DemoUsersPage } from "./pages/demo-users/DemoUsersPage";
import { HomePage } from "./pages/home/HomePage";
import { PrivacyPage } from "./pages/legal/PrivacyPage";
import { TermsPage } from "./pages/legal/TermsPage";
import { MyRacesPage } from "./pages/my-panel/MyRacesPage";
import { MyTeamPage } from "./pages/my-panel/MyTeamPage";
import { NotFoundPage } from "./pages/not-found/NotFoundPage";
import { FantasyZonePage } from "./pages/post-mvp/fantasy-zone/FantasyZonePage";
import { LiveStreamPage } from "./pages/post-mvp/live-stream/LiveStreamPage";
import { PostMvpPage } from "./pages/post-mvp/PostMvpPage";
import { RacePage as SketchRacePage } from "./pages/post-mvp/races/RacePage";
import { RacesPage as SketchRacesPage } from "./pages/post-mvp/races/RacesPage";
import { RiderPage as SketchRiderPage } from "./pages/post-mvp/riders/RiderPage";
import { RidersPage as SketchRidersPage } from "./pages/post-mvp/riders/RidersPage";
import { TeamPage as SketchTeamPage } from "./pages/post-mvp/teams/TeamPage";
import { TeamsPage as SketchTeamsPage } from "./pages/post-mvp/teams/TeamsPage";
import { RacePage } from "./pages/race/RacePage";
import { RaceResults } from "./pages/race/RaceResults";
import { StartListView } from "./pages/race/StartListView";
import { NewRacePage } from "./pages/race-setup/NewRacePage";
import { OwnRacesPage } from "./pages/race-setup/OwnRacesPage";
import { RaceAndStages } from "./pages/race-setup/RaceAndStages";
import { RaceSetupPage } from "./pages/race-setup/RaceSetupPage";
import { ReviewAndPublish } from "./pages/race-setup/ReviewAndPublish";
import { StartListSetup } from "./pages/race-setup/StartListSetup";
import { RacesPage } from "./pages/races/RacesPage";
import { RiderPage } from "./pages/rider/RiderPage";
import { SignInPage } from "./pages/sign-in/SignInPage";
import { StagePage } from "./pages/stage/StagePage";
import { TeamPage } from "./pages/team/TeamPage";

const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: "/", element: <HomePage /> },
      { path: "/privacy", element: <PrivacyPage /> },
      { path: "/terms", element: <TermsPage /> },
      { path: "/post-mvp", element: <PostMvpPage /> },
      { path: "/post-mvp/live-stream", element: <LiveStreamPage /> },
      { path: "/post-mvp/fantasy-zone", element: <FantasyZonePage /> },
      { path: "/post-mvp/teams", element: <SketchTeamsPage /> },
      { path: "/post-mvp/teams/:teamId", element: <SketchTeamPage /> },
      { path: "/post-mvp/riders", element: <SketchRidersPage /> },
      { path: "/post-mvp/riders/:riderId", element: <SketchRiderPage /> },
      { path: "/post-mvp/races", element: <SketchRacesPage /> },
      { path: "/post-mvp/races/:raceId", element: <SketchRacePage /> },
      {
        element: <GuestOnly />,
        children: [
          { path: "/demo-users", element: <DemoUsersPage /> },
          { path: "/sign-in", element: <SignInPage /> },
        ],
      },
      {
        element: <SignedInOnly />,
        children: [
          { path: "/races", element: <RacesPage /> },
          {
            path: "/races/:editionId",
            element: <RacePage />,
            children: [
              { index: true, element: <RaceResults /> },
              { path: "start-list", element: <StartListView /> },
            ],
          },
          { path: "/stages/:stageId", element: <StagePage /> },
          {
            element: <RoleOnly role="organiser" />,
            children: [
              { path: "/setup", element: <OwnRacesPage /> },
              { path: "/setup/new", element: <NewRacePage /> },
              {
                path: "/setup/:editionId",
                element: <RaceSetupPage />,
                children: [
                  { index: true, element: <RaceAndStages /> },
                  { path: "start-list", element: <StartListSetup /> },
                  { path: "publish", element: <ReviewAndPublish /> },
                ],
              },
            ],
          },
          { path: "/my-races", element: <MyRacesPage /> },
          { path: "/my-team", element: <MyTeamPage /> },
          { path: "/riders/:riderId", element: <RiderPage /> },
          { path: "/teams/:teamId", element: <TeamPage /> },
        ],
      },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);

const root = document.getElementById("root");
if (!root) {
  throw new Error("The page has no root element.");
}

createRoot(root).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
);
