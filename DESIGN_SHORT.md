# Bicycle Race Platform: Design (Short Version)

The full version, with reasoning and details, is in [DESIGN.md](DESIGN.md).

**The problem.** Fans want to know at once who leads and by how much, but a result only becomes final after an official has checked it.

**The idea.** Every result has a clear status, and one commissaire decision makes it official. All standings follow from it automatically.

## 1. Product Design

The product follows one path: **live race → provisional result → commissaire confirms → official standings.**

### 1.1 Users

| User | Key need | What they do | Account |
|---|---|---|---|
| **Guest** | See quickly what is being raced now | Sees active and upcoming races, with a stage profile and the live top 10 | None |
| **Fan** | Follow races and favourites closely | Follows races, riders and teams, and saves favourites | Self-registered |
| **Media** | Report detailed and reliable results | Fan view plus provisional results and decisions with reasons | By administrator |
| **Rider** | Know their own results and standing | Fan view plus their own races and statistics | By administrator |
| **Team staff** | Track the whole team | Fan view plus every rider in their team | By administrator |
| **Organiser** | Have a race ready before the start | Creates races and start lists | By administrator |
| **Commissaire** | Publish a correct, official result | Records live events, corrects and confirms results | By administrator |
| **Administrator** | Keep people and teams in order | Manages accounts, teams and assignments | After the MVP |

In the MVP, a script creates 18 demo users covering every role except administrator, together with teams, riders and races. The Account column describes the full product.

Only the commissaire can change results, so the people who run a race do not decide its outcome. In the MVP, any commissaire can run any published race.

### 1.2 MVP Features

- **Full depth:** home page, race list and race page with five classifications, live stage (refreshes every 10 seconds), live event entry, result review, stage confirmation, race simulator, race setup, start list
- **Simple:** rider and team profiles with the flag of the country, favourites, "My races" / "My team" panel, provisional results and decisions for media, sign-in, with a list of demo users that fills in the form, privacy policy and terms

### 1.3 Post-MVP Features

The Post-MVP page in the navigation is the place for sketches of these: only screens, with made-up data and no backend. The first one is a live stream with the TV picture, live statistics and every rider on a map. The second is the Fantasy Zone with a prediction, points and leagues. The other three show a whole season in charts and tables, for teams, riders and races.

| Feature | Why later |
|---|---|
| Registration and account management | Demo users from a script are enough to show every MVP role |
| Teams and assignments by the administrator | The script prepares this data for the MVP |
| Instant updates over WebSockets | Polling every 10 seconds is simpler and enough to follow a stage |
| Route and live GPS tracking on Google Maps | Needs an API key and a GPS tag on every bike |
| Live video | Needs cameras, broadcast rights and streaming infrastructure |
| Time and points penalties | Corrections and disqualification cover the essential cases |
| Email and in-app notifications | Email needs an external service |
| Live fan chat | Needs moderation |
| Online appeals by teams | Needs its own process with deadlines |
| Fantasy Zone: predictions, points and leagues | Needs registration and reliable official results |
| Season statistics for teams, riders and races | Need many finished races, which the demo does not have |
| Race photos | Do not improve results or tracking |
| Uploading team logos and pictures of riders | Needs file storage and checks of what is uploaded. Until then, profiles have placeholders |
| More rider data, such as height and earlier teams | Does not affect results and needs a reliable source |
| Multiple languages | English is enough for the MVP, and every text would need a translation |
| Split times and CSV export for media | Every result can already be read on the pages |
| Individual and team time trials | Riders start separately, which needs different live and timing logic |

### 1.4 Domain Model

```text
Race → Edition (one year)
       ├── Entry: rider + team + bib number
       └── Stage: scheduled → live → provisional → official
           ├── Waypoint (sprint or climb) → rider order
           ├── Stage result: status, position, time
           └── Live event: attack, crash, abandon, note
```

- **A race is a draft until the organiser publishes it.**
- **A one-day classic is an edition with one stage.**
- **Results belong to the entry,** so a later transfer does not change old results.
- **Standings are calculated, never entered.** They count official stages only.
- **The simulator measures, the commissaire records and decides.** Every decision is logged, and corrections and reopenings need a reason.
- **A rider without a place has a status:** DNS, DNF, OTL or DSQ.

| Classification | How it is calculated |
|---|---|
| **General** | Total time minus time bonuses |
| **Points** | Finish and intermediate sprints |
| **Mountains** | Categorised climbs |
| **Youth** | General classification, young riders only |
| **Team** | Each team's three best times per stage |

Riders who finish in the same group get the same time. A time gap is the difference to the leader. Exact rules and points are in [BUSINESS_RULES.md](ai-instructions/BUSINESS_RULES.md).

### 1.5 MVP Workflows

1. **Organiser:** creates a race with stages → adds teams and riders → publishes it.
2. **Commissaire:** starts a stage → records live events → reviews the final result, already filled with the simulator's times → confirms it.
3. **Fan:** sees the home page as a guest → chooses a demo user and signs in → follows the live stage → sees an unofficial top 10 after the finish → sees the official result once confirmed, and saves favourites.
4. **Rider and team staff:** sign in → open "My races" or "My team".

Wireframes for all four are in [docs/wireframes](docs/wireframes).

**Logo and colors.** The logo is a bicycle with a mountain stage as its frame and a yellow front wheel for the leader. Petrol is the main color and yellow the accent. Red, brown and green are kept for live, unofficial and official, always next to a word or a symbol. The app has a light and a dark theme. It opens in the one of the device, and a button switches it. The palette is defined in one place, so it can change without touching the screens.

## 2. Technical Design

**Architecture.** React and TypeScript in the browser → nginx → Python with FastAPI → PostgreSQL. Three containers start with one `docker compose up`, and the demo data is created automatically, with one stage already live.

- **The classification engine and the simulator are plain Python functions,** tested directly against the business rules.
- **The simulator is a calculation, not a background process.** The API works out the state of the race from the stage clock on each request, so a restart loses nothing.
- **Every stage and live event has a version number,** so two commissaires cannot overwrite each other.
- **Simulation speeds** are ×1, ×10, ×30 and ×60, and a stage starts at ×30. A 140 km stage takes about 7 minutes at that speed.

**Data model.** The tables follow the domain model: `race`, `edition`, `stage`, `waypoint`, `country`, `team`, `rider`, `entry`, `stage_result`, `waypoint_result`, `live_event` and `live_event_entry`. Around them are `account`, `session`, `favourite` and `decision_log`. Standings are never stored.

**API.** REST with JSON. Frontend types are generated from its description, and the server checks access on every request.

| Area | Main endpoints | Access |
|---|---|---|
| **Home, sign-in** | `GET /home`, `GET /demo-users`, `POST /session` | Everyone |
| **Following a race** | `GET /editions/{id}`, `GET /editions/{id}/classifications`, `GET /stages/{id}` | Signed in |
| **Provisional data** | `GET /stages/{id}/provisional`, `GET /stages/{id}/decisions` | Media, commissaire |
| **Setting up a race** | `POST /editions`, `POST /editions/{id}/stages`, `POST /editions/{id}/entries`, `POST /editions/{id}/publish` | Organiser, own races |
| **Running a stage** | `POST /stages/{id}/start`, `POST /stages/{id}/events`, `PATCH /stages/{id}/results/{entry}`, `POST /stages/{id}/confirm` | Commissaire |
| **Personal** | `GET /me/races`, `GET /me/team`, `GET /me/favourites` | Rider, team staff, fan |
| **Demo** | `POST /demo-data/reset` | Signed in |

**How data moves**

1. The commissaire starts a stage, and the API stores the clock and speed.
2. Browsers ask for the live stage every 10 seconds. The API calculates the current race and adds the recorded events.
3. After the last rider finishes, the API saves the provisional result.
4. The commissaire corrects and confirms it. The next request for standings uses the new official result.

**Key decisions**

| Decision | Why | What it costs |
|---|---|---|
| **FastAPI** | Light, typed and self-documenting | No ready-made admin panel, which will be custom built anyway |
| **PostgreSQL** | Clear structure and strong links suit a relational database better than NoSQL, and it works very well with Python | Structure changes need migrations |
| **Standings calculated on request** | Never out of date | Stored instead once results reach millions |
| **Polling every 10 seconds** | Simple, reliable and easy to cache | Up to 10 seconds late |
| **Session in a secure cookie** | Sign-out takes effect immediately | One lookup per request |
| **Public list of demo users** | Makes the demo easier: it fills in a real sign-in form | Anyone can sign in as any of them. The full product removes the list |
| **"Reset DB" for every signed-in user** | Everything can be tried and then undone with one click | It deletes what all users have added. The full product removes it |

**Scaling (design only).** Viewers of a live stage all ask for the same answer, so a CDN can serve most of them after checking a short-lived signed pass from the API. WebSockets with Redis bring instant updates, and a GPS service can take the simulator's place.

**CI/CD (post-MVP).** GitHub Actions will run all checks and tests on every pull request. After a merge it will build the Docker images and deploy them to a test environment, and to production once a person approves.
