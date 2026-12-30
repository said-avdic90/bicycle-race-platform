# Business Rules

The exact rules the MVP follows. [DESIGN.md](../DESIGN.md) explains the reasons behind them.

- Every rule has an ID. Use it in test names, for example `test_RES_2_same_group_same_time`.
- If a rule is missing or unclear, ask. Do not invent one.
- If code and a rule disagree, the rule is right until it is changed here.

## 1. Roles and Access

The MVP roles are guest, fan, rider, team staff, media, organiser and commissaire. The administrator comes after the MVP.

### 1.1 Who can do what

| Action | Guest | Fan | Rider | Team staff | Media | Organiser | Commissaire |
|---|:-:|:-:|:-:|:-:|:-:|:-:|:-:|
| Save favourites | – | Yes | – | – | – | – | – |
| Create, edit and publish a race | – | – | – | – | – | Own races | – |
| Edit a start list | – | – | – | – | – | Own races | – |
| Start, pause and change the speed of a stage | – | – | – | – | – | – | Yes |
| Record, edit and delete live events | – | – | – | – | – | – | Yes |
| Correct a result | – | – | – | – | – | – | Yes |
| Confirm or reopen a stage | – | – | – | – | – | – | Yes |
| Reset the demo data (DEMO-6) | – | Yes | Yes | Yes | Yes | Yes | Yes |

### 1.2 Who can see what

| Information | Guest | Fan | Rider | Team staff | Media | Organiser | Commissaire |
|---|:-:|:-:|:-:|:-:|:-:|:-:|:-:|
| Home page with active and upcoming races | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| Privacy policy, and terms and conditions | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| Sketched profiles of the current stage and of upcoming races, with their sprints and climbs | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| Live top 10, and unofficial top 10 after the finish | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| All published races, including finished ones: race pages, start lists, official results and classifications | – | Yes | Yes | Yes | Yes | Yes | Yes |
| Rider and team profiles | – | Yes | Yes | Yes | Yes | Yes | Yes |
| Full live stage: groups, gaps, events, virtual GC | – | Yes | Yes | Yes | Yes | Yes | Yes |
| Full provisional result | – | – | – | – | Yes | – | Yes |
| Decision log with reasons | – | – | – | – | Yes | – | Yes |
| Effect of a correction before it is confirmed | – | – | – | – | – | – | Yes |
| Draft races | – | – | – | – | – | Own races | – |
| Post-MVP pages (section 10) | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| "My races" panel | – | – | Own data | – | – | – | – |
| "My team" panel | – | – | – | Own team | – | – | – |

### 1.3 Access rules

- **ACC-1** The server checks every permission. Hiding a button is not enough.
- **ACC-2** An account has exactly one role.
- **ACC-3** Only a commissaire can change results. Organisers never can, even on their own races.
- **ACC-4** Any commissaire can run any published race.
- **ACC-5** An organiser can change only the races they created.
- **ACC-6** A rider account is linked to one rider, and a team staff account to one team. Their panels show only that rider or team. The active race comes first, or else the last finished one, or else the next.
- **ACC-7** A rider can exist without an account.
- **ACC-8** A fan can save any rider, any team and any published race as a favourite. A saved race stays saved in later years. The home page shows each favourite with its latest official place, in the race that ACC-6 puts first.

## 2. Races and Start Lists

- **RACE-1** A race is a draft until its organiser publishes it. A published race cannot go back to draft.
- **RACE-2** A race needs at least one stage before it can be published. A one-day race has exactly one stage. A published race always keeps at least one.
- **RACE-3** A stage has a date, a type (flat, hilly or mountain) and a distance of at most 400 km. Stages are numbered by date, and those on the same day in the order they were added. The year of a race is the year of its first stage.
- **RACE-4** Sprints and climbs lie between the start and the finish. Every climb has category 1 (hardest), 2 or 3 (easiest). Two of them cannot be at the same kilometre.
- **RACE-5** The organiser can edit a race and its start list until the first stage starts. After that, both are locked.
- **RACE-6** Adding a team adds all its current riders who are not in the start list yet. The organiser can then remove individuals.
- **RACE-7** A single rider is added with their current team. A rider without a team cannot be added.
- **RACE-8** A rider appears once in a start list, and each bib number is used once. The system gives the numbers: every team has its own ten, for example 11 to 20, and a new rider gets the lowest free number in it. A team with more than ten riders gets another ten.
- **RACE-9** The start list keeps the team a rider had when added. A later transfer does not change it.
- **RACE-10** A published race is upcoming until its first stage starts, finished when every stage is official, and active in between.
- **RACE-11** The profile of a stage is a sketch, because there is no data about real heights. It is drawn from the type of the stage and from the place and category of its climbs, and it is marked as schematic.

## 3. Stage Lifecycle

| From | To | What triggers it |
|---|---|---|
| Scheduled | Live | A commissaire starts the stage |
| Live | Provisional | Automatic, when the last rider has finished |
| Provisional | Official | A commissaire confirms the result |
| Official | Provisional | A commissaire reopens the stage and gives a reason |

- **STG-1** No other change of state is allowed.
- **STG-2** A stage can start only if the race is published, the start list is not empty and every earlier stage is official.
- **STG-3** A stage cannot be reopened while another stage of the same race is live.
- **STG-4** Public standings count official stages in an unbroken sequence from stage 1. While stage 3 is reopened, the public sees the standings after stage 2.

## 4. Live Stage

- **LIVE-1** Every page with races, results or standings refreshes every 10 seconds, also after a race, because a result can be reopened.
- **LIVE-2** The simulator provides kilometres, groups, gaps, the order at sprints and climbs, and finish times. It never records events or makes decisions.
- **LIVE-3** Only a commissaire records live events: attack, crash, abandon or note. Each event has a kilometre, filled in automatically and editable. The automatic one is where the riders of the event are, or the first rider if there are none. An event cannot be ahead of its riders.
- **LIVE-4** An attack or abandon needs at least one rider. For a crash or note, riders are optional. A note needs a text.
- **LIVE-5** New events can be added only while the stage is live. Existing ones can be edited or deleted until the stage is official.
- **LIVE-6** An abandon sets the rider's status to DNF and removes them from the groups. They keep their place at sprints and climbs passed before that kilometre and get none after it. Deleting it while the stage is live undoes this. After the finish, the status changes only through a correction (COR-1). A rider can abandon only once, and not after reaching the finish.
- **LIVE-7** Attacks, crashes and notes never affect results or standings.
- **LIVE-8** The live top 10 is the order on the road. After the finish it is marked "Unofficial" until the stage is confirmed.
- **LIVE-9** The virtual general classification is the official one plus the current gaps on the road. It leaves out the current stage's time bonuses. Riders who are level keep their official order.
- **LIVE-10** A stage starts at ×30 and can run at ×1, ×10, ×30 or ×60. The commissaire can change the speed or pause at any time.
- **LIVE-11** Every rider has one type, which the simulator uses. A sprinter is strongest on flat stages and at sprints, a climber in the mountains and at climbs, and an all-rounder is good everywhere.
- **LIVE-12** The same stage with the same riders always plays out the same way. An abandon does not change how the others ride.
- **LIVE-13** The largest group on the road is the peloton. The first group ahead of it is the breakaway, others ahead are chasers, and all groups behind it are dropped.

## 5. Results and Time Gaps

| Status | Meaning | Position and time |
|---|---|---|
| FINISHED | Completed the stage | Yes |
| DNS | Did not start | No |
| DNF | Did not finish | No |
| OTL | Outside the time limit | No |
| DSQ | Disqualified | No |

- **RES-1** Times are in whole seconds.
- **RES-2** Riders who finish in the same group get the same time, but each has their own position.
- **RES-3** A time gap is the rider's time minus the leader's time. It is never negative.
- **RES-4** Positions start at 1 with no repeats or missing numbers. A rider cannot be placed ahead of someone with a faster time.
- **RES-5** When a rider loses their position, everyone behind moves up. Points and bonuses are recalculated.
- **RES-6** The order at a sprint or climb changes only if the commissaire corrects it, or if a rider no longer counts on that stage (RES-8).
- **RES-7** The commissaire decides on OTL and DSQ. The system never sets them by itself.
- **RES-8** A rider with any status other than FINISHED does not take part in later stages. If a correction gives a rider such a status after later stages were ridden, their results, sprints and climbs on those stages stop counting once the corrected stage is official, and the others move up. Nothing is deleted, so they count again if the status is corrected back. While a stage is reopened, later stages count as they did before the reopening.
- **RES-9** If a correction gives a rider the status FINISHED after later stages were ridden without them, the rider gets DNS on the first stage they missed, once the corrected stage is official, and takes no part in the stages after it. The system sets this DNS itself. It cannot be corrected, because the rider did not ride, and it goes away if the earlier status is corrected back.

## 6. Classifications

- **CLS-1** Standings are always calculated from results and never entered by hand.
- **CLS-2** An individual classification includes only riders who finished every counted stage.
- **CLS-3** A rider who leaves the race keeps their earlier stage results.
- **CLS-4** A one-day race has only its stage result: no classifications and no time bonuses.
- **CLS-5** Points and bonuses are the same for every race.

| Classification | Calculation | Leader |
|---|---|---|
| **General** | Sum of stage times minus time bonuses | Lowest time |
| **Points** | Points at the finish and at sprints | Most points |
| **Mountains** | Points at climbs | Most points |
| **Youth** | General classification, young riders only | Lowest time |
| **Team** | Sum of the team's three best times on each stage | Lowest time |

- **CLS-6** A rider is young if they turn 25 or less in the year of the race.
- **CLS-7** Team times leave out time bonuses. The three riders can differ from stage to stage, and times set before a rider left the race still count.
- **CLS-8** A team with fewer than three finishers on a stage leaves the team classification.
- **CLS-9** The points and mountains classifications list only riders with at least one point.

### Statistics on profiles

- **STAT-1** Statistics are calculated from official results of published races, never entered by hand.
- **STAT-2** A rider has three: stage wins, best place on a stage, and races finished. The single stage of a one-day race counts too.
- **STAT-3** A rider finished a race when all its stages are official and the rider finished every one.
- **STAT-4** A team has two: stage wins and best place on a stage. They count riders for the team they rode for in that race (RACE-9).

### Points and time bonuses by place

| Where | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|--:|--:|--:|--:|--:|--:|--:|--:|--:|--:|
| Finish, points | 20 | 17 | 15 | 13 | 11 | 10 | 9 | 8 | 7 | 6 |
| Sprint, points | 10 | 6 | 4 | 2 | 1 | | | | | |
| Climb, category 1 | 10 | 8 | 6 | 4 | 2 | 1 | | | | |
| Climb, category 2 | 5 | 3 | 2 | 1 | | | | | | |
| Climb, category 3 | 2 | 1 | | | | | | | | |
| Finish, bonus seconds | 10 | 6 | 4 | | | | | | | |
| Sprint, bonus seconds | 3 | 2 | 1 | | | | | | | |

### Example

Riders A and B finish in the same group and C five seconds later. There were no sprints.

| Rider | Place | Stage time | Bonus | General time | Gap |
|---|--:|--:|--:|--:|--:|
| A | 1 | 4:00:00 | 10 s | 3:59:50 | 0:00 |
| B | 2 | 4:00:00 | 6 s | 3:59:54 | +0:04 |
| C | 3 | 4:00:05 | 4 s | 4:00:01 | +0:11 |

## 7. Ties

| Classification | First tie-break | Second tie-break |
|---|---|---|
| **General, youth** | Lower sum of stage positions | Better position on the last stage |
| **Points** | More stage wins | Better place in the general classification |
| **Mountains** | More first places on category 1 climbs | Better place in the general classification |
| **Team** | More stage wins by its riders | Best-placed rider in the general classification |

- **TIE-1** Tie-breaks apply in the order shown.
- **TIE-2** A stage win counts for the team even if the rider later leaves the race.

## 8. Corrections

- **COR-1** A commissaire can correct a rider's status, time and position, and the order at a sprint or climb. Without a position, a rider is placed by time, as close to the old position as possible. At a sprint or climb, a rider gets a new place or none.
- **COR-2** Corrections are possible only while the stage is provisional. An official stage must be reopened first.
- **COR-3** Every correction and every reopening needs a reason. A confirmation does not.
- **COR-4** The commissaire sees the effect on the general classification before confirming: the standings after the confirmation, next to the public ones now.
- **COR-5** The decision log records every confirmation, reopening and correction: who decided, when, the old and new value, and the reason if there is one. Entries cannot be changed or deleted. Only a reset of the demo data empties the whole log (DEMO-6).
- **COR-6** After confirmation, all later standings are recalculated.

## 9. Demo Data

- **DEMO-1** A script runs automatically on startup and creates the users, teams, riders and races below.
- **DEMO-2** Running the script again does not create duplicates.
- **DEMO-3** Users sign in with a username and password. There is no registration. To make the demo easier, all demo users are listed with one shared password, and choosing one fills in the sign-in form.
- **DEMO-4** All names, teams and races are fictional. Only the countries are real.
- **DEMO-5** Dates count from the day of the first start or the last reset, so stage 5 of the tour is always on that day. It is already live at that moment: 1 hour and 40 minutes of it have been ridden, with three recorded events. It runs at ×10 instead of ×30 (LIVE-10), so it can be followed for about 17 more minutes.
- **DEMO-6** Any signed-in user can reset the database after confirming it. Everything goes back to the demo data of the first start, for all users, and everything added since then is deleted. Everyone stays signed in.
- **DEMO-7** Every team and every rider has one country: Belgium, Czechia, Great Britain, Italy, Spain or Sweden. Their profiles show its flag. The picture of a rider and the logo of a team are placeholders, the same for everyone.

### Users

| Role | Users | Linked to |
|---|--:|---|
| Organiser | 2 | Each has their own races |
| Commissaire | 2 | All published races |
| Rider | 10 | 2 riders from the first team, all 8 from the second |
| Team staff | 2 | One for each of these two teams |
| Media | 1 | |
| Fan | 1 | A few favourites already saved |
| **Total** | **18** | |

The ten riders are chosen to differ: for example the race leader, a young rider, a sprinter, a climber and one who has abandoned.

### Teams and riders

There are 8 teams with 8 riders each, 64 riders in total. Riders without an account take part in races like everyone else (ACC-7).

### Races

| Race | State | What it shows |
|---|---|---|
| Tour of the Rivers, six stages | In progress | Stages 1–4 are official, stage 5 is live with three events, stage 6 is scheduled |
| Hill Classic, one-day | Finished | An official result without classifications |
| Coast Classic, one-day | Upcoming | Published, visible on the home page |
| Tour of the Lakes, four stages | Draft | Visible only to its organiser, ready to publish |

The tour includes riders who have abandoned and a close general classification, so stage 5 can change the leader.

## 10. Not in the MVP

Do not build these: administrator screens, registration, penalties, time trials, WebSockets, maps, video, notifications, chat, appeals, Fantasy Zone, season statistics, race photos, uploading team logos and pictures of riders, more rider data, multiple languages, split times and the CSV export. The full list with reasons is in DESIGN.md, section 1.3.

The one exception is the Post-MVP page, with a page of its own for every sketch. These pages can show how such features could look, but only as sketches: all their data is made up and written in the frontend, they have no backend, and they never change or save anything.
