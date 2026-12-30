# Bicycle Race Platform: Design

A platform for creating, running and following bicycle races, from multi-stage tours to one-day classics.

**The problem.** During a race, fans want to know at once who leads and by how much, while the result itself only becomes final after an official has checked it. Shown without that distinction, an early result looks final and later corrections look like mistakes.

**The idea.** Every result has a clear status: live, provisional or official. One commissaire decision makes it official, and all standings follow from it automatically.

## 1. Product Design

### 1.1 Users

| User | Key need | What they do in the app | Account |
|---|---|---|---|
| **Guest** | See quickly what is being raced now | Views the home page: active and upcoming races, with a stage profile and the live top 10 | None |
| **Fan** | Follow races and favourites closely | Views full race, rider and team pages. Saves favourite riders, teams and races | Registers themselves |
| **Media** | Report detailed and reliable results | Sees everything a fan sees, plus provisional results and commissaire decisions with reasons | Created by administrator |
| **Rider** | Know their own results and standing | Sees everything a fan sees, plus a "My races" panel with their own races and statistics | Created by administrator |
| **Team staff** | Track the whole team | Sees everything a fan sees, plus a "My team" panel covering every rider in their team | Created by administrator |
| **Organiser** | Have a race ready before the start | Creates races and adds teams and riders to them | Created by administrator |
| **Commissaire** | Publish a correct, official result | Records live events and abandons, corrects and confirms results | Created by administrator |
| **Administrator** | Keep the platform's people and teams in order | Creates teams, assigns riders and staff to teams, assigns commissaires to races, manages accounts | After the MVP |

**Accounts in the MVP.** A script runs automatically on startup. It creates 18 demo users covering every role except administrator, together with teams, riders and races. The Account column describes the full product, where registration and account management are added (see 1.3).

**Shared screens.** Eight roles do not mean eight applications:

- Guests see only the home page, the Post-MVP page, the privacy policy and the terms. Fan and media use the same race pages, with different levels of detail.
- Rider and team staff use the same panel, limited to one rider or to the whole team.
- The organiser has their own workspace for setting up races. The commissaire works on the same stage page that everyone follows, with extra controls. The administrator's workspace comes after the MVP.

**Key rules**

- **Only a commissaire can change results.** Organisers and administrators cannot, so the people who run a race do not decide its outcome. In the MVP, any commissaire can run any published race. Later, the administrator assigns them, so an organiser never chooses who judges their race.
- **A rider exists without an account.** An account can be linked to a rider later, so a race never waits for riders to get logins.
- **Adding a team to a race adds all its riders.** The organiser can then remove individuals or add single riders. The line-up is saved for that race, so a later transfer does not change old results.

**Priorities.** Commissaire, organiser, fan and guest get the most depth, because together they cover the full path from creating a race to following its official result. Rider, team staff and media get simpler screens.

### 1.2 MVP Features

The MVP is built around one path: **live race → provisional result → commissaire confirms → official standings.** Every other feature supports it.

| # | Feature | For | What it covers | Depth |
|---|---|---|---|---|
| 1 | **Home page** | Guest | Active and upcoming races, sketched profiles of the current stage and of upcoming races, live top 10. A fan also has a card for each favourite | Full |
| 2 | **Race list and race page** | Fan | All published races, including finished ones, each with its profile and its leader or winner. The latest finished race comes first. A race has its stages, start list, results and five classifications: general, points, mountains, youth and team. A tour opens with all stages in one row and a jersey for each classification | Full |
| 3 | **Live stage** | Fan | Kilometres to go on the sketched profile, distance to each sprint and climb, groups on the road, time gaps, key events, virtual general classification. After the finish, an unofficial top 10 until the result is confirmed. The official result opens with the first three above the profile. Refreshes every 10 seconds | Full |
| 4 | **Rider and team profiles** | Fan | Basic details with the flag of the country, results and statistics. The picture of a rider and the logo of a team are placeholders | Simple |
| 5 | **Favourites** | Fan | Riders, teams and races, highlighted on the home page | Simple |
| 6 | **Live event entry** | Commissaire | Records attacks, crashes, abandons and notes during a stage | Full |
| 7 | **Result review** | Commissaire | Corrects a rider's status, time or position, or the order at a sprint or climb, with a reason, and previews the effect on the standings | Full |
| 8 | **Stage confirmation** | Commissaire | Makes the result official. Reopening it requires a reason | Full |
| 9 | **Race simulator** | Commissaire | Stands in for a timing system: moves the race and provides groups, gaps, sprint and climb order, and finish times. Start, pause and speed control | Full |
| 10 | **Race setup** | Organiser | Multi-stage or one-day race, with its stages. A sketched profile shows each stage while it is being entered. Stays a draft until the organiser publishes it | Full |
| 11 | **Start list** | Organiser | Add a whole team or individual riders | Full |
| 12 | **My panel** | Rider, team staff | "My races" or "My team": one screen with a different scope | Simple |
| 13 | **Detailed race view** | Media | Provisional results and commissaire decisions | Simple |
| 14 | **Sign-in** | Everyone | Sign-in with a username and password. To make the demo easier, a list says what each role can do, and choosing a demo user fills in the form | Simple |
| 15 | **Privacy policy and terms** | Everyone | What the demo really keeps about a visitor, and the rules for using it. A real product would need a text checked by a lawyer | Simple |

### 1.3 Post-MVP Features

Left out on purpose, so that the features above can be done well. The Post-MVP page in the navigation is the place for sketches of them: only screens, with made-up data in the frontend and no backend. Every card on it opens one sketch, except the last, which only says that more is coming. The first is a live stream: the TV picture, live statistics and every rider on a map of the course. The second is the Fantasy Zone, where a fan predicts the first five of a race, sees the points for it and compares them in leagues. The other three show the statistics of a whole season, for teams, riders and races: rankings, charts and tables, down to every single result.

| Feature | For | Why later |
|---|---|---|
| **Registration and account management** | Fan, administrator | Fans register themselves. The administrator creates accounts, assigns roles and blocks accounts, which takes effect immediately and deletes nothing. Demo users from a script are enough to show every MVP role |
| **Teams and assignments** | Administrator | The administrator creates teams, assigns riders and staff to them, and assigns commissaires to races. The script prepares this data for the MVP |
| **Instant updates over WebSockets** | Fan | Fans would see live events the moment they happen. The MVP polls every 10 seconds, which is simpler, reliable and enough to follow a stage |
| **Route on a map** | Organiser | Drawing a route on Google Maps needs an external account and API key, which the MVP must run without |
| **Live tracking on a map** | Fan | A GPS tag on every bike would show riders moving along the route on Google Maps, with the simulator able to feed the same view. Depends on the route map and on hardware |
| **Live video** | Fan | Streaming the race needs cameras, broadcast rights and separate streaming infrastructure |
| **Time and points penalties** | Commissaire | Result corrections and disqualification cover the essential cases first |
| **Email and in-app notifications** | Fan, team staff | Email needs an external service. In-app alerts build on favourites, once those are in use |
| **Live fan chat** | Fan | Needs moderation and abuse handling to be safe, which is a product of its own |
| **Online appeals** | Team staff | A team contests a decision on a specific race. It needs its own process with deadlines, after the commissaire workflow is proven |
| **Fantasy Zone** | Fan | Fans predict rider positions, earn points, create their own leagues and join global ones, similar to EPL Fantasy. Makes races more fun to follow, but needs registration and reliable official results to score against |
| **Race photos** | Organiser | Improves presentation, but not the accuracy or tracking of results. Needs file storage |
| **Team logos and pictures of riders** | Team staff, rider | Uploading their own instead of the placeholders. Needs file storage, checks of what is uploaded, and the consent of the person in the picture |
| **Season statistics** | Fan, media, team staff | Rankings of teams and riders over a whole season, their strengths on every kind of road, and any two riders head to head. They need many finished races, and the demo has only one finished race and one tour under way |
| **More rider data** | Fan, media | Height, weight, earlier teams and career highlights would make profiles richer. The MVP keeps what a race needs, which is the name, date of birth, rider type and team, and the country for its flag. The rest does not affect results and needs a reliable source |
| **Multiple languages** | Everyone | The MVP is only in English. Every text on the screens and every message from the server would need a translation, and each new feature would need it again |
| **Split times and CSV export** | Media | Useful for detailed reports, but every result and standing can already be read on the pages |
| **Individual and team time trials** | Organiser, commissaire | Riders start separately, so the live view, the simulator and the timing rules all need different logic |

### 1.4 Domain Model

```mermaid
erDiagram
  RACE ||--o{ EDITION : "has"
  EDITION ||--|{ STAGE : "has"
  EDITION ||--o{ ENTRY : "start list"
  RIDER ||--o{ ENTRY : "rides as"
  TEAM ||--o{ ENTRY : "enters"
  TEAM |o--o{ RIDER : "current team"
  COUNTRY ||--o{ RIDER : "comes from"
  COUNTRY ||--o{ TEAM : "comes from"
  STAGE ||--o{ WAYPOINT : "has"
  STAGE ||--o{ STAGE_RESULT : "produces"
  ENTRY ||--o{ STAGE_RESULT : "achieves"
  WAYPOINT ||--o{ WAYPOINT_RESULT : "produces"
  ENTRY ||--o{ WAYPOINT_RESULT : "achieves"
  STAGE ||--o{ LIVE_EVENT : "records"
  ENTRY }o--o{ LIVE_EVENT : "involved in"
```

| Concept | Meaning |
|---|---|
| **Race, edition, stage** | A race is the lasting event, an edition is one year of it, and a stage is one day. **A one-day classic is an edition with one stage**, so both kinds share one model. Its stage result is the final result |
| **Entry** | One line of the start list: a rider, the team they ride for in this edition, and a bib number |
| **Waypoint** | An intermediate sprint or categorised climb at a given kilometre, planned before the start |
| **Waypoint result** | The order of riders at a waypoint. Provided by the simulator, and a commissaire can correct it |
| **Stage result** | A rider's status, position and time. Status is finished, did not start (DNS), did not finish (DNF), outside the time limit (OTL) or disqualified (DSQ) |
| **Live event** | An attack, crash, abandon or note entered by the commissaire during the stage, with the kilometre and the riders involved |

**Accounts** sit beside this model. An account has one role and can be linked to a rider or a team. Fans have favourites, and every commissaire decision is kept in a **decision log**. Corrections and reopenings need a reason, a confirmation does not.

**Key decisions**

- **Results belong to the entry, not to the rider.** When a rider changes teams, old results still show the right team.
- **Standings are calculated, never entered.** Correcting one stage immediately corrects every standing after it, and a rider disqualified afterwards no longer counts on later stages. A rider who gets back into the race is shown as not started (DNS) on the first stage they missed.
- **The simulator measures, the commissaire records and decides.** Recording an abandon sets the rider's status to DNF and removes them from the race on the road. Other live events never affect the standings.
- **A race is a draft until the organiser publishes it.** Only its organiser can see a draft.
- **A stage moves through four states:** scheduled → live → provisional → official. Public standings count official stages only. Reopening an official stage returns it to provisional.

**Classifications**

| Classification | How it is calculated |
|---|---|
| **General** | Total stage time minus time bonuses. Lowest time leads |
| **Points** | Points at the finish and at intermediate sprints |
| **Mountains** | Points at categorised climbs |
| **Youth** | The general classification, young riders only |
| **Team** | Each team's three best times on every stage, added together |

A **time gap** is the difference to the leader. Riders who finish in the same group get the same time. A rider who abandons or is disqualified leaves the individual classifications, but their earlier stage results stay visible. Points scales, time bonuses and the youth age limit are fixed and the same for every race in the MVP. The exact values and tie-breaks are in [BUSINESS_RULES.md](ai-instructions/BUSINESS_RULES.md).

### 1.5 MVP Workflows

Four workflows cover the MVP. The first three form one story: a race is created, run and followed. Users, teams and riders already exist, because the script creates them. The wireframes show structure, not final design.

**1. The organiser creates and publishes a race**

1. Enter the race name and type, then add stages with their sprints and climbs.
2. Add whole teams or single riders, and remove anyone who is not starting.
3. Review and publish. The race appears on the home page as upcoming.

![Organiser: race and stages, start list, review and publish](docs/wireframes/1-organiser.png)

**2. The commissaire runs a stage and enters the final result**

1. Open any published race and start the stage. The simulator moves the race.
2. Record live events: attack, crash, abandon or note.
3. After the finish, review the result table. It is already filled with the simulator's times, so only corrections are entered, each with a reason.
4. Check the effect on the general classification and confirm. The result becomes official.

![Commissaire: stage control and final result](docs/wireframes/2-commissaire.png)

**3. A fan follows the race**

1. As a guest, see the active race with the profile of its stage and the live top 10, and upcoming races with their profiles.
2. Choose a demo user, which fills in the sign-in form, and sign in to open everything else.
3. Follow the live stage: groups, time gaps, events and virtual general classification.
4. After the finish, see the top 10 marked "Unofficial" while the commissaire reviews the result. Media see the full provisional result.
5. After confirmation, see the official result and all five classifications, and save favourites.

![Fan: home, demo sign-in, live stage and official result](docs/wireframes/3-fan.png)

**4. Riders and team staff see their own data**

1. A rider signs in and opens "My races": standing, gap to the leader and results by stage.
2. Team staff sign in and open "My team": the same information for every rider in the team.

![Rider and team staff: My races and My team](docs/wireframes/4-rider-and-staff.png)

### 1.6 Logo and Colors

<img src="frontend/public/favicon.svg" alt="Logo: a bicycle with a mountain profile as its frame and a yellow front wheel" width="72">

The logo is a bicycle. Its frame is the profile of a mountain stage, and the front wheel is yellow, like the jersey of a race leader.

| Color | Light theme | Dark theme | Used for |
|---|---|---|---|
| **Petrol** | `#0B5566` | `#7CC4D4` | Main color: buttons, selected items, progress of a stage |
| **Dark petrol** | `#0F2A33` | `#0D3F4D` | Header and other dark areas. In the light theme also the text |
| **Yellow** | `#FFC72C` | `#FFC72C` | Accent, used sparingly: logo, current page in the menu, the main button and the ridden part of a stage on a dark background, first places, stage wins, the ring around the picture of whoever is first, the initials of the signed-in user, the breakaway, attacks |
| **Red** | `#B91824` | `#FF9BA2` | Live, and errors |
| **Brown** | `#8A4B00` | `#F4B860` | Unofficial |
| **Green** | `#17653A` | `#7FD0A0` | Official |

- Petrol is the main color because it cannot be confused with red, brown and green, which show the state of a stage.
- The state of a stage is a badge: its word on a soft tone of its color. Live also has a dot.
- The leaders' jerseys have colors of their own: yellow, green, white with red dots, white and blue. The name of the classification always stands next to the jersey.
- The app opens in the theme of the device. A button in the header switches to the other one, and the browser remembers it.
- Text has a contrast of at least 4.5:1 with its background in both themes, which a test checks. A color never stands without a word or a symbol.
- Every color has a name by purpose and is defined in one place, with both themes next to each other, so the palette can change without touching the screens.

## 2. Technical Design

### 2.1 Architecture

```mermaid
flowchart LR
  B["Browser<br/>React + TypeScript"] -->|"every 10 s"| W["web<br/>nginx"]
  W -->|"/api"| R["Routes<br/>access checks"]
  subgraph API["api: Python + FastAPI"]
    R --> S["Services<br/>stage lifecycle, corrections"]
    S --> C["Classification engine"]
    S --> M["Race simulator"]
  end
  S --> D[("db<br/>PostgreSQL")]
```

- **Three containers** start with one `docker compose up`: `web`, `api` and `db`. On startup, the API prepares the database and creates the demo data, with one stage already live.
- **The classification engine and the simulator are plain Python functions.** They do not know about the database or the web framework, so they can be tested directly against the [business rules](ai-instructions/BUSINESS_RULES.md).

**The simulator is a calculation, not a background process.** The database stores the race time so far, when the clock last started and the current speed. On each request, the API works out where every rider is at that moment. A restart loses nothing, and the same stage always plays out the same way.

### 2.2 Data Model

The tables follow the domain model in 1.4 and add accounts, sessions, favourites, the decision log and a clock for each stage.

| Table | Key fields |
|---|---|
| `race` | Name, type (multi-stage or one-day) |
| `edition` | Race, year, organiser, published or draft |
| `stage` | Edition, number, date, type, distance, state, version, clock (race time so far, last started at, speed) |
| `waypoint` | Stage, kind (sprint or climb), category, kilometre |
| `country` | Code, name, address of the flag. The rows come from a migration, because every flag is a file in the frontend |
| `team`, `rider` | Name, country. A rider also has a birth date, a type (sprinter, climber or all-rounder) and a current team |
| `entry` | Edition, rider, team at that time, bib number |
| `stage_result` | Stage, entry, status, position, time, whether the rider was out of the race before the stage was reopened |
| `waypoint_result` | Waypoint, entry, position |
| `live_event`, `live_event_entry` | Stage, kind, kilometre, note, version. The second table lists the riders involved |
| `decision_log` | Stage, corrected rider, the waypoint if it was about a sprint or climb, commissaire, time, old value, new value, reason. Only a confirmation can be without a reason |
| `account`, `session` | Name, username, password hash, role, linked rider or team. A session belongs to one account and expires after 7 days |
| `favourite` | Account, and one rider, team or race |

- **Standings are not stored.** They are calculated from official results when someone asks for them.
- **Times are whole seconds,** stored as integers. Kilometres have one decimal.
- **The database protects the key rules:** one result per rider and stage, one entry per rider and edition, unique bib numbers and positions, and a decision log whose entries cannot be changed or deleted.
- **Every stage and live event has a version number.** If two commissaires change or delete the same one, the second gets a warning and does not overwrite the first.

### 2.3 API

REST with JSON under `/api/v1`. TypeScript types for the frontend are generated from the API description, so both sides stay in step.

| Area | Endpoints | Access |
|---|---|---|
| **Health** | `GET /health`: is the API running and connected to the database | Everyone |
| **Home** | `GET /home` | Everyone |
| **Sign-in** | `GET /demo-users`, `GET /session`, `POST /session`, `DELETE /session` | Everyone |
| **Races** | `GET /editions`, `GET /editions/{id}`, `GET /editions/{id}/classifications?after_stage=2` with all five at once | Signed in |
| **Profiles** | `GET /riders/{id}`, `GET /teams`, `GET /teams/{id}` | Signed in |
| **Stages** | `GET /stages/{id}`, with the race on the road while the stage is live | Signed in |
| **Provisional data** | `GET /stages/{id}/provisional`, `GET /stages/{id}/decisions` | Media, commissaire |
| **Race setup** | `GET /me/editions`, `GET /me/editions/{id}`, `POST /editions`, `PATCH /editions/{id}`, `POST /editions/{id}/publish` | Organiser, own races |
| **Stage setup** | `POST /editions/{id}/stages`, `PATCH /stages/{id}`, `DELETE /stages/{id}` | Organiser, own races |
| **Start list** | `POST /editions/{id}/entries` with a team or a rider, `DELETE /entries/{id}` | Organiser, own races |
| **Running a stage** | `POST /stages/{id}/start`, `PATCH /stages/{id}/clock` to pause or change speed | Commissaire |
| **Live events** | `POST /stages/{id}/events`, `PATCH /events/{id}`, `DELETE /events/{id}` | Commissaire |
| **Corrections** | `PATCH /stages/{id}/results/{entry}`, `PATCH /waypoints/{id}/results/{entry}`, `GET /stages/{id}/preview` | Commissaire |
| **Decisions** | `POST /stages/{id}/confirm`, `POST /stages/{id}/reopen` | Commissaire |
| **Personal** | `GET /me/races` (rider), `GET /me/team` (team staff), `GET /me/favourites`, `PUT` and `DELETE /me/favourites/{type}/{id}` (fan) | As shown |
| **Demo** | `POST /demo-data/reset` | Signed in |

**Errors** use standard codes: `401` not signed in, `403` not allowed, `404` not found (also for someone else's draft), `409` the stage has changed or is in the wrong state, `422` invalid data, `503` the database is not available. Each comes with a short message the page can show.

### 2.4 How Data Moves

1. The commissaire starts a stage. The API stores the start of the clock and the speed.
2. Browsers ask for the live stage every 10 seconds. The API calculates the current race and adds the recorded live events.
3. Between two updates, the browser keeps the kilometres moving at the known speed, so the page does not jump.
4. On the first request after the last rider has finished, the API saves the provisional result, exactly once.
5. The commissaire corrects and confirms it. The next request for any classification already uses the new official result.

**Simulation speeds** are ×1, ×10, ×30 and ×60, and a stage starts at ×30. A 140 km stage takes about 3.5 hours at ×1, 7 minutes at ×30 and 3.5 minutes at ×60.

### 2.5 Key Decisions and Trade-offs

| Decision | Why | What it costs, and when to revisit |
|---|---|---|
| **FastAPI** | The MVP needs a light framework. Typed requests and API documentation come built in | No ready-made admin panel. Acceptable, because the administrator workspace will be custom built anyway |
| **PostgreSQL, a relational database** | The product has a clear structure with strong links between races, stages, riders and results, which suits a relational database better than NoSQL. It also works very well with Python | Changes to the structure need migrations |
| **Standings calculated on request** | They are never out of date, and a correction needs no extra work. A 21-stage tour with 176 riders has only about 3,700 results | Every read does some work. With millions of results, standings would be stored when a stage is confirmed |
| **Polling every 10 seconds** | Simple, reliable and easy to cache. Enough to follow a stage | Updates arrive up to 10 seconds late. WebSockets follow after the MVP |
| **Session in a secure cookie** | Signing out, and later blocking an account, takes effect immediately. The frontend never handles tokens | One small database lookup per request |
| **Public list of demo users** | It is there only to make the demo easier: anyone reviewing the MVP can try every role without typing. Choosing a user fills in the sign-in form, and the sign-in itself is real: the server checks the password and stores only its hash | Anyone can sign in as any demo user. The full product removes the list and adds registration, while sign-in, sessions and permissions stay the same |
| **"Reset DB" for every signed-in user** | Anyone reviewing the MVP can try everything and then go back to the demo data of the first start with one click. It asks first, and everyone stays signed in | It deletes what all users have added, the decision log included. The full product removes it |

### 2.6 Scaling and Evolution (Design Only)

- **Many viewers.** 100,000 viewers polling every 10 seconds make about 10,000 requests per second, but they all ask for the same live stage. A CDN can keep that answer for a few seconds, so only a few requests reach the API.
- **Signed-in content on a CDN.** The full live stage is only for signed-in users, and a CDN does not know who they are. The API therefore gives each browser a signed pass that is valid for a few minutes, and the CDN checks it before answering. The guest top 10 needs no pass. Personal and provisional data always come from the API.
- **More API servers.** The simulator has no background process and sessions are in the database, so servers can be added without changing the design.
- **Instant updates.** WebSockets replace polling, with Redis passing each event to every API server.
- **Live GPS tracking.** A separate service receives positions from the bikes and takes the simulator's place. Raw positions go to their own storage, away from official results.
- **More data.** Standings are stored at confirmation, and read copies of the database serve public pages.

### 2.7 Testing

- **Classification engine and simulator:** the most tests, each named after the business rule it checks. Expected values are worked out by hand.
- **API:** permissions for every role, the stage lifecycle, and recalculation after a correction.
- **End to end:** one test that runs a stage, records an abandon, corrects a result, confirms it and checks the standings.

### 2.8 CI/CD (Post-MVP)

The MVP runs locally with one command, so there is nowhere to deploy it yet. The checks are already single commands, so moving them to GitHub Actions is a small step.

| When | What happens |
|---|---|
| **Pull request** | Backend checks and tests, and frontend checks and tests, run at the same time. Then the whole app starts with Docker Compose and must report that it is healthy. A change with a failed check cannot be merged |
| **Merge to `main`** | Docker images are built once, marked with the commit and saved in the GitHub Container Registry. They are deployed to a test environment |
| **Production** | The same images are deployed after a person approves it |

- **Migrations become a separate step before the deployment.** In the MVP the API runs them when it starts, which is safe only with one API server.
- **Going back** means deploying the previous images. A migration must therefore also work with the previous version of the code.
- **Passwords and keys** are kept in GitHub and in the hosting environment, never in the repository.
