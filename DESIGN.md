# Bicycle Race Platform: Design

A platform for creating, running and following bicycle races, from multi-stage tours to one-day classics.

**The problem.** During a race, fans want to know at once who leads and by how much, while the result itself only becomes final after an official has checked it. Shown without that distinction, an early result looks final and later corrections look like mistakes.

**The idea.** Every result has a clear status: live, provisional or official. One commissaire decision makes it official, and all standings follow from it automatically.

## 1. Product Design

### 1.1 Users

| User | Key need | What they do in the app | Account |
|---|---|---|---|
| **Guest** | See quickly what is being raced now | Views the home page: active and upcoming races, with the live top 10 | None |
| **Fan** | Follow races and favourites closely | Views full race, rider and team pages. Saves favourite riders, teams and races | Registers themselves |
| **Media** | Report detailed and reliable results | Sees everything a fan sees, plus provisional results, commissaire decisions with reasons, split times and CSV export | Created by administrator |
| **Rider** | Know their own results and standing | Sees everything a fan sees, plus a "My races" panel with their own races and statistics | Created by administrator |
| **Team staff** | Track the whole team | Sees everything a fan sees, plus a "My team" panel covering every rider in their team | Created by administrator |
| **Organiser** | Have a race ready before the start | Creates races and adds teams and riders to them | Created by administrator |
| **Commissaire** | Publish a correct, official result | Records live events and abandons, corrects and confirms results | Created by administrator |
| **Administrator** | Keep the platform's people and teams in order | Creates teams, assigns riders and staff to teams, assigns commissaires to races, manages accounts | After the MVP |

**Accounts in the MVP.** A script runs automatically on startup. It creates 10–20 demo users covering every role except administrator, together with the teams and riders. The Account column describes the full product, where registration and account management are added (see 1.3).

**Shared screens.** Eight roles do not mean eight applications:

- Guest, fan and media use the same race pages, with different levels of detail.
- Rider and team staff use the same panel, limited to one rider or to the whole team.
- Organiser and commissaire each have their own workspace. The administrator's workspace comes after the MVP.

**Key rules**

- **Only a commissaire can change results.** Organisers and administrators cannot, so the people who run a race do not decide its outcome. In the MVP, any commissaire can run any published race. Later, the administrator assigns them, so an organiser never chooses who judges their race.
- **A rider exists without an account.** An account can be linked to a rider later, so a race never waits for riders to get logins.
- **Adding a team to a race adds all its riders.** The organiser can then remove individuals or add single riders. The line-up is saved for that race, so a later transfer does not change old results.

**Priorities.** Commissaire, organiser, fan and guest get the most depth, because together they cover the full path from creating a race to following its official result. Rider and team staff get simpler screens. The extra media views come last.

### 1.2 MVP Features

The MVP is built around one path: **live race → provisional result → commissaire confirms → official standings.** Every other feature supports it.

| # | Feature | For | What it covers | Depth |
|---|---|---|---|---|
| 1 | **Home page** | Guest | Active and upcoming races, live top 10 | Full |
| 2 | **Race page** | Fan | Stages, start list, results and five classifications: general, points, mountains, youth and team | Full |
| 3 | **Live stage** | Fan | Kilometres to go, groups on the road, time gaps, key events, virtual general classification. After the finish, an unofficial top 10 until the result is confirmed. Refreshes every 10 seconds | Full |
| 4 | **Rider and team profiles** | Fan | Basic details, results and statistics | Simple |
| 5 | **Favourites** | Fan | Riders, teams and races, highlighted on the home page | Simple |
| 6 | **Live event entry** | Commissaire | Records attacks, crashes, abandons and notes during a stage | Full |
| 7 | **Result review** | Commissaire | Corrects a rider's status, time or position with a reason, and previews the effect on the standings | Full |
| 8 | **Stage confirmation** | Commissaire | Makes the result official. Reopening it requires a reason | Full |
| 9 | **Race simulator** | Commissaire | Stands in for a timing system: moves the race and provides groups, gaps, sprint and climb order, and finish times. Start, pause and speed control | Full |
| 10 | **Race setup** | Organiser | Multi-stage or one-day race, with its stages. Stays a draft until the organiser publishes it | Full |
| 11 | **Start list** | Organiser | Add a whole team or individual riders | Full |
| 12 | **My panel** | Rider, team staff | "My races" or "My team": one screen with a different scope | Simple |
| 13 | **Detailed race view** | Media | Provisional results, commissaire decisions, split times, CSV export | If time allows |
| 14 | **Sign-in** | Everyone | One-click sign-in with the demo users created by the script | Simple |

### 1.3 Post-MVP Features

Left out on purpose, so that the features above can be done well.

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
| **Race photos** | Organiser | Improves presentation, but not the accuracy or tracking of results. Needs file storage |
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

**Accounts** sit beside this model. An account has one role and can be linked to a rider or a team. Fans have favourites, and every commissaire decision is kept in a **decision log** with its reason.

**Key decisions**

- **Results belong to the entry, not to the rider.** When a rider changes teams, old results still show the right team.
- **Standings are calculated, never entered.** Correcting one stage immediately corrects every standing after it.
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

1. As a guest, see the active race with its live top 10, and upcoming races.
2. Sign in with a demo user to open everything else.
3. Follow the live stage: groups, time gaps, events and virtual general classification.
4. After the finish, see the top 10 marked "Unofficial" while the commissaire reviews the result. Media see the full provisional result.
5. After confirmation, see the official result and all five classifications, and save favourites.

![Fan: home, demo sign-in, live stage and official result](docs/wireframes/3-fan.png)

**4. Riders and team staff see their own data**

1. A rider signs in and opens "My races": standing, gap to the leader and results by stage.
2. Team staff sign in and open "My team": the same information for every rider in the team.

![Rider and team staff: My races and My team](docs/wireframes/4-rider-and-staff.png)
