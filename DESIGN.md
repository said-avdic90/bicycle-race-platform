# Bicycle Race Platform: Design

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
| **Commissaire** | Publish a correct, official result | Records live events and abandons, corrects and confirms results on their assigned races | Created by administrator |
| **Administrator** | Keep the platform's people and teams in order | Creates teams, assigns riders and staff to teams, assigns commissaires to races. Manages accounts after the MVP | Created by script |

**Accounts in the MVP.** A script creates 10–20 demo users covering every role, and runs automatically on startup. The Account column describes the full product, where registration and account management are added (see 1.3).

**Shared screens.** Eight roles do not mean eight applications:

- Guest, fan and media use the same race pages, with different levels of detail.
- Rider and team staff use the same panel, limited to one rider or to the whole team.
- Organiser, commissaire and administrator each have their own workspace.

**Key rules**

- **Only a commissaire can change results.** Organisers and administrators cannot, so the people who run a race do not decide its outcome. For the same reason, the administrator assigns the commissaire to a race, not the organiser.
- **A rider exists without an account.** The administrator can link an account to a rider later, so a race never waits for riders to get logins.
- **Adding a team to a race adds all its riders.** The organiser can then remove individuals or add single riders. The line-up is saved for that race, so a later transfer does not change old results.

**Priorities.** Commissaire, organiser, fan and guest get the most depth, because together they cover the full path from creating a race to following its official result. Administrator, rider and team staff get simpler screens. The extra media views come last.

### 1.2 MVP Features

The MVP is built around one path: **live race → provisional result → commissaire confirms → official standings.** Every other feature supports it.

| # | Feature | For | What it covers | Depth |
|---|---|---|---|---|
| 1 | **Home page** | Guest | Active and upcoming races, live top 10 | Full |
| 2 | **Race page** | Fan | Stages, start list, results and five classifications: general, points, mountains, youth and team | Full |
| 3 | **Live stage** | Fan | Kilometres to go, groups on the road, time gaps, key events, virtual general classification. Refreshes every 10 seconds | Full |
| 4 | **Rider and team profiles** | Fan | Basic details, results and statistics | Simple |
| 5 | **Favourites** | Fan | Riders, teams and races, highlighted on the home page | Simple |
| 6 | **Live event entry** | Commissaire | Records attacks, crashes, abandons and notes during a stage | Full |
| 7 | **Result review** | Commissaire | Corrects a rider's status, time or position with a reason, and previews the effect on the standings | Full |
| 8 | **Stage confirmation** | Commissaire | Makes the result official. Reopening it requires a reason | Full |
| 9 | **Race simulator** | Commissaire | Stands in for a timing system: moves the race and provides groups, gaps, sprint and climb order, and finish times. Start, pause and speed control | Full |
| 10 | **Race setup** | Organiser | Multi-stage or one-day race, with its stages | Full |
| 11 | **Start list** | Organiser | Add a whole team or individual riders | Full |
| 12 | **Teams and assignments** | Administrator | Riders and staff to teams, commissaires to races | Simple |
| 13 | **My panel** | Rider, team staff | "My races" or "My team": one screen with a different scope | Simple |
| 14 | **Detailed race view** | Media | Provisional results, commissaire decisions, split times, CSV export | If time allows |
| 15 | **Sign-in** | Everyone | One-click sign-in with the demo users created by the script | Simple |

### 1.3 Post-MVP Features

Left out on purpose, so that the features above can be done well.

| Feature | For | Why later |
|---|---|---|
| **Registration and account management** | Fan, administrator | Fans register themselves. The administrator creates accounts, assigns roles and blocks accounts, which takes effect immediately and deletes nothing. Demo users from a script are enough to show every role |
| **Instant updates over WebSockets** | Fan | Fans would see live events the moment they happen. The MVP polls every 10 seconds, which is simpler, reliable and enough to follow a stage |
| **Route on a map** | Organiser | Drawing a route on Google Maps needs an external account and API key, which the MVP must run without |
| **Live tracking on a map** | Fan | A GPS tag on every bike would show riders moving along the route on Google Maps, with the simulator able to feed the same view. Depends on the route map and on hardware |
| **Live video** | Fan | Streaming the race needs cameras, broadcast rights and separate streaming infrastructure |
| **Time and points penalties** | Commissaire | Result corrections and disqualification cover the essential cases first |
| **Email and in-app notifications** | Fan, team staff | Email needs an external service. In-app alerts build on favourites, once those are in use |
| **Live fan chat** | Fan | Needs moderation and abuse handling to be safe, which is a product of its own |
| **Online appeals** | Team staff | A team contests a decision on a specific race. It needs its own process with deadlines, after the commissaire workflow is proven |
| **Race photos** | Organiser | Improves presentation, but not the accuracy or tracking of results. Needs file storage |
| **Team time trials** | Organiser, commissaire | Use separate timing rules that affect every classification |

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
| **Race, edition, stage** | A race is the lasting event, an edition is one year of it, and a stage is one day. **A one-day classic is an edition with one stage**, so both kinds share one model |
| **Entry** | One line of the start list: a rider, the team they ride for in this edition, and a bib number |
| **Waypoint** | An intermediate sprint or categorised climb at a given kilometre, planned before the start |
| **Waypoint result** | The order of riders at a waypoint. Provided by the simulator, and a commissaire can correct it |
| **Stage result** | A rider's status, position and time. Status is finished, did not start (DNS), did not finish (DNF), outside the time limit (OTL) or disqualified (DSQ) |
| **Live event** | An attack, crash, abandon or note entered by the commissaire during the stage, with the kilometre and the riders involved |

**Accounts** sit beside this model. An account has one role and can be linked to a rider or a team. Commissaires are assigned to editions, fans have favourites, and every commissaire decision is kept in a **decision log** with its reason.

**Key decisions**

- **Results belong to the entry, not to the rider.** When a rider changes teams, old results still show the right team.
- **Standings are calculated, never entered.** Correcting one stage immediately corrects every standing after it.
- **The simulator measures, the commissaire records and decides.** Recording an abandon sets the rider's status to DNF and removes them from the race on the road. Other live events never affect the standings.
- **A stage moves through four states:** scheduled → live → provisional → official. Public standings count official stages only. Reopening an official stage returns it to provisional.

**Classifications**

| Classification | How it is calculated |
|---|---|
| **General** | Total stage time minus time bonuses. Lowest time leads |
| **Points** | Points at the finish and at intermediate sprints |
| **Mountains** | Points at categorised climbs |
| **Youth** | The general classification, young riders only |
| **Team** | Each team's three best times on every stage, added together |

A **time gap** is the difference to the leader. Riders who finish in the same group get the same time. A rider who abandons or is disqualified leaves the individual classifications, but their earlier stage results stay visible. Points scales, time bonuses and the youth age limit are fixed and the same for every race in the MVP.
