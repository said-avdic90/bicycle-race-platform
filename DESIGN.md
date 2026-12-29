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
| **Commissaire** | Publish a correct, official result | Records abandons and penalties, corrects and confirms results on their assigned races | Created by administrator |
| **Administrator** | Keep the platform's people and teams in order | Creates accounts and teams, assigns riders and staff to teams, assigns commissaires to races, blocks accounts | Demo account included |

**Shared screens.** Eight roles do not mean eight applications:

- Guest, fan and media use the same race pages, with different levels of detail.
- Rider and team staff use the same panel, limited to one rider or to the whole team.
- Organiser, commissaire and administrator each have their own workspace.

**Key rules**

- **Only a commissaire can change results.** Organisers and administrators cannot, so the people who run a race do not decide its outcome. For the same reason, the administrator assigns the commissaire to a race, not the organiser.
- **A rider exists without an account.** The administrator can link an account to a rider later, so a race never waits for riders to get logins.
- **Adding a team to a race adds all its riders.** The organiser can then remove individuals or add single riders. The line-up is saved for that race, so a later transfer does not change old results.
- **Blocking an account takes effect immediately and deletes nothing.** Administrators cannot block themselves.

**Priorities.** Commissaire, organiser, fan and guest get the most depth, because together they cover the full path from creating a race to following its official result. Administrator, rider and team staff get simpler screens. The extra media views come last.

### 1.2 MVP Features

The MVP is built around one path: **live race → provisional result → commissaire confirms → official standings.** Every other feature supports it.

| # | Feature | For | What it covers | Depth |
|---|---|---|---|---|
| 1 | **Home page** | Guest | Active and upcoming races, live top 10 | Full |
| 2 | **Race page** | Fan | Stages, start list, results and five classifications: general, points, mountains, youth and team | Full |
| 3 | **Live stage** | Fan | Kilometres to go, groups on the road, time gaps, key events, virtual general classification | Full |
| 4 | **Rider and team profiles** | Fan | Basic details, results and statistics | Simple |
| 5 | **Favourites** | Fan | Riders, teams and races, highlighted on the home page | Simple |
| 6 | **Result review** | Commissaire | Abandons, penalties and corrections, with a preview of their effect on the standings | Full |
| 7 | **Stage confirmation** | Commissaire | Makes the result official. Reopening it requires a reason | Full |
| 8 | **Race simulator** | Commissaire | Start, pause and speed control, so a race in progress can be shown at any time | Full |
| 9 | **Race setup** | Organiser | Multi-stage or one-day race, with its stages | Full |
| 10 | **Start list** | Organiser | Add a whole team or individual riders | Full |
| 11 | **Accounts** | Administrator | Create and block accounts, assign roles | Simple |
| 12 | **Teams and assignments** | Administrator | Riders and staff to teams, commissaires to races | Simple |
| 13 | **My panel** | Rider, team staff | "My races" or "My team": one screen with a different scope | Simple |
| 14 | **Detailed race view** | Media | Provisional results, commissaire decisions, split times, CSV export | If time allows |
| 15 | **Sign-in** | Everyone | Fan registration and one-click demo accounts for every role | Simple |

### 1.3 Post-MVP Features

Left out on purpose, so that the features above can be done well.

| Feature | For | Why later |
|---|---|---|
| **Route on a map** | Organiser | Drawing a route on Google Maps needs an external account and API key, which the MVP must run without |
| **Live tracking on a map** | Fan | Shows riders, or the simulation, moving along the route. Depends on the route map and, for real races, on GPS devices. Groups and time gaps already tell the race story |
| **Email and in-app notifications** | Fan, team staff | Email needs an external service. In-app alerts build on favourites, once those are in use |
| **Live fan chat** | Fan | Needs moderation and abuse handling to be safe, which is a product of its own |
| **Online appeals** | Team staff | A team contests a decision on a specific race. It needs its own process with deadlines, after the commissaire workflow is proven |
| **Race photos** | Organiser | Improves presentation, but not the accuracy or tracking of results. Needs file storage |
| **Team time trials** | Organiser, commissaire | Use separate timing rules that affect every classification |
