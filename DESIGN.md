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
| **Administrator** | Keep the platform's people and teams in order | Creates accounts and teams, assigns riders and staff to teams, blocks accounts | Demo account included |

**Shared screens.** Eight roles do not mean eight applications:

- Guest, fan and media use the same race pages, with different levels of detail.
- Rider and team staff use the same panel, limited to one rider or to the whole team.
- Organiser, commissaire and administrator each have their own workspace.

**Key rules**

- **Only a commissaire can change results.** Organisers and administrators cannot, so the people who run a race do not decide its outcome.
- **A rider exists without an account.** The administrator can link an account to a rider later, so a race never waits for riders to get logins.
- **Adding a team to a race adds all its riders.** The organiser can then remove individuals or add single riders. The line-up is saved for that race, so a later transfer does not change old results.
- **Blocking an account takes effect immediately and deletes nothing.** Administrators cannot block themselves.

**Priorities.** Commissaire, organiser, fan and guest get the most depth, because together they cover the full path from creating a race to following its official result. Administrator, rider and team staff get simpler screens. The extra media views come last.
