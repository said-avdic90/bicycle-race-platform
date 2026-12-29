# Bicycle Race Platform: Design (Short Version)

The full version, with reasoning and details, is in [DESIGN.md](DESIGN.md).

**The problem.** Fans want to know at once who leads and by how much, but a result only becomes final after an official has checked it.

**The idea.** Every result has a clear status, and one commissaire decision makes it official. All standings follow from it automatically.

## 1. Product Design

The product follows one path: **live race → provisional result → commissaire confirms → official standings.**

### 1.1 Users

| User | Key need | What they do | Account |
|---|---|---|---|
| **Guest** | See quickly what is being raced now | Sees active and upcoming races, with the live top 10 | None |
| **Fan** | Follow races and favourites closely | Follows races, riders and teams, and saves favourites | Self-registered |
| **Media** | Report detailed and reliable results | Fan view plus provisional results, decisions, split times and CSV export | By administrator |
| **Rider** | Know their own results and standing | Fan view plus their own races and statistics | By administrator |
| **Team staff** | Track the whole team | Fan view plus every rider in their team | By administrator |
| **Organiser** | Have a race ready before the start | Creates races and start lists | By administrator |
| **Commissaire** | Publish a correct, official result | Records live events, corrects and confirms results | By administrator |
| **Administrator** | Keep people and teams in order | Manages accounts, teams and assignments | After the MVP |

In the MVP, a script creates 10–20 demo users covering every role except administrator, together with the teams and riders. The Account column describes the full product.

Only the commissaire can change results, so the people who run a race do not decide its outcome. In the MVP, any commissaire can run any published race.

### 1.2 MVP Features

- **Full depth:** home page, race page with five classifications, live stage (refreshes every 10 seconds), live event entry, result review, stage confirmation, race simulator, race setup, start list
- **Simple:** rider and team profiles, favourites, "My races" / "My team" panel, sign-in with demo users
- **If time allows:** detailed race view for media

### 1.3 Post-MVP Features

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
| Race photos | Do not improve results or tracking |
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
- **The simulator measures, the commissaire records and decides.** Every decision is logged with its reason.
- **Abandons are result statuses:** DNS, DNF, OTL and DSQ.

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
3. **Fan:** sees the home page as a guest → signs in with a demo user → follows the live stage → sees an unofficial top 10 after the finish → sees the official result once confirmed, and saves favourites.
4. **Rider and team staff:** sign in → open "My races" or "My team".

Wireframes for all four are in [docs/wireframes](docs/wireframes).
