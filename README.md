# Bicycle Race Platform

A platform for creating, running and following bicycle races, from multi-stage tours to one-day classics. Organisers set up races, commissaires run the stages and confirm the results, and fans follow it all live. Every result is clearly marked as live, provisional or official, and all standings follow from the official results.

The design and the reasons behind it are in [DESIGN.md](DESIGN.md), with a [short version](DESIGN_SHORT.md). How AI was used is in [AI_USAGE.md](AI_USAGE.md), and the order of the work in [WORKLOG.md](WORKLOG.md).

## Running the App

You need only [Docker](https://docs.docker.com/get-started/get-docker/) with Docker Compose. Get the code and start the app:

```bash
git clone https://github.com/said-avdic90/bicycle-race-platform.git
cd bicycle-race-platform
docker compose up
```

Then open <http://localhost:8080>. The first start takes longer, because Docker downloads and builds everything. The database is set up automatically.

| To | Run |
|---|---|
| Use another port | Change `WEB_PORT` in [.env](.env), then `docker compose up` |
| Apply changes in the code | `docker compose up --build` |
| Stop the app and keep the data | `docker compose down` |
| Stop the app and delete all its data | `docker compose down --volumes` |

The settings are in [.env](.env). The file contains nothing sensitive and is in the repository on purpose, so that anyone who gets this demo can start it with one command.

The API documentation is at <http://localhost:8080/api/v1/docs>.

## Demo Users

The first start also creates demo data: 8 teams, 64 riders, 4 races and 18 users. Click **Sign in** and choose a user. The sign-in form is filled in for you. All demo users share the password `ride-the-demo`.

Stage 5 of the Tour of the Rivers is already live at the first start. It runs at the speed of a real race and finishes almost 3 hours later, unless a commissaire speeds it up. After that, a commissaire can confirm its result.

Try anything you like: **Reset DB** in the navigation brings back the data of the first start, for all users, with stage 5 live again.

| Role | Username |
|---|---|
| Fan | `sam.ellery` |
| Media | `nina.ostrander` |
| Commissaire | `ingrid.sommer`, `paul.rennick` |
| Organiser | `clara.whitmore` (tour in progress, finished race), `stefan.kolbe` (upcoming race, draft) |
| Team staff | `laura.benning` (Team Aurora), `martin.holtby` (Harbour Cycling) |
| Rider | `luca.montefalco` (leads the tour), `emil.strandvik` (best young rider), `bram.oosterling` (sprinter), `diego.salvatierra` (climber), `owen.fairweather` (abandoned the tour) and five more |

## Tour of the App

The tour follows one stage from the road to the official standings. If the app has been used before, sign in and click **Reset DB** first, so that the names below are right.

1. **Guest.** Open <http://localhost:8080> without signing in. Stage 5 of the Tour of the Rivers is live, with its profile and the top 10 on the road.
2. **Fan** (`sam.ellery`). The home page now also shows favourites. Click **Follow live** to see the groups, time gaps, events and the virtual general classification.
3. **Commissaire** (`ingrid.sommer`). Open the same stage. Record an attack under **Add live event**, and set the speed to ×60. The stage is over in about 3 minutes, or sooner if it was further along.
4. **Unofficial result.** Everyone sees a top 10 marked as unofficial. Only media and commissaires see the whole result. **Result review** shows the commissaire what it will change: Jonas Lindqvist goes from ninth place to first, 4 seconds ahead of Henrik Solvang.
5. **Official result.** Click **Confirm official result**. Everyone now sees the result, and it counts in the standings.
6. **Correction.** Click **Reopen the stage** and give a reason. Click **Correct** next to Jonas Lindqvist, choose "Disqualified" and save it with a reason. Everyone behind moves up, and Henrik Solvang takes the lead. Confirm the result again.
7. **Media** (`nina.ostrander`). Open stage 5. The decision log at the bottom has every confirmation, reopening and correction, and the reasons that were given. A fan does not see it.
8. **Rider** (`luca.montefalco`) and **team staff** (`laura.benning`). **My races** and **My team** show only their own rider or team.
9. **Organiser** (`stefan.kolbe`). Open the Tour of the Lakes in **Race setup**, go to its third step and click **Publish race**. The race is now on the home page for everyone. **New race** starts another one.
10. **Post-MVP.** Sketches of features that could come later, with made-up data.

Every screen also works on a phone, and the button with the moon or the sun in the header changes the theme.

## Running the Tests

**Backend.** Code checks and all tests, on a separate database that never touches the app's data:

```bash
docker compose run --rm --build test
```

**Frontend.** This needs Node.js 22.18 or newer:

```bash
cd frontend
npm ci
npm run lint
npm test
```

## Tech Stack

| Part | Technology |
|---|---|
| Backend | Python 3.13, FastAPI, SQLAlchemy, Alembic |
| Database | PostgreSQL 17 |
| Frontend | TypeScript, React 19, React Router, TanStack Query, Tailwind CSS, Vite |
| Tests and code checks | pytest and Ruff, Vitest, ESLint and the TypeScript compiler |
| Running | Docker Compose, with nginx in front of the app |

## CI/CD

**Planned for after the MVP.** The MVP runs locally, so there is nowhere to deploy it yet, and the checks are run by hand with the commands above. The plan is to use GitHub Actions:

1. **On every pull request:** run the backend and frontend checks and tests, then start the whole app to see that it works. A change with a failed check cannot be merged.
2. **After a merge to `main`:** build the Docker images and deploy them to a test environment.
3. **To production:** deploy the same images after a person approves it.

More details are in [DESIGN.md](DESIGN.md), section 2.8.

## Credits

The flags come from [country-flag-icons](https://www.npmjs.com/package/country-flag-icons) and are used under its [MIT license](frontend/public/flags/LICENSE.txt). The logo and the placeholder pictures were drawn for this project.
