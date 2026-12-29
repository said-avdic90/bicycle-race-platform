# Worklog

The order in which I worked on this project, and the main decision at each step.

## 29 December 2026

1. **Read the brief.** Went through the requirements, deliverables and scoring before starting any work.
2. **Set up the repository.** Created an empty Git repository and a `.gitignore`. Every commit is small and approved by me.
3. **Created the project skeleton.** Added `backend`, `frontend`, the empty documents and two files for AI instructions: code standards and business rules.
4. **Defined the users.** The AI first suggested three roles to build and two only to describe. I chose a wider set, with accounts managed by an administrator. After a review we settled on eight roles, and only the commissaire can change results.
5. **Defined the MVP features.** Agreed on 15 features and how deep each one goes, built around one path: live race, provisional result, confirmation, official standings.
6. **Defined the post-MVP features.** Listed what comes later and why, including maps, live tracking, notifications, fan chat and team appeals.
7. **Defined the domain model.** Agreed on it through diagrams before writing anything down. I changed three things in the AI's proposal: penalties moved to post-MVP, the commissaire enters live events instead of the simulator, and the live page polls every 10 seconds, with WebSockets planned for later. Live event entry became the 16th MVP feature.
8. **Added a short design document.** `DESIGN_SHORT.md` summarises `DESIGN.md`, and both are kept in step.
9. **Moved accounts to post-MVP.** Registration and account management do not help show the race itself, so a script will create 10–20 demo users instead.
10. **Defined the MVP workflows.** Sketched wireframes for four workflows: organiser, commissaire, fan, and rider with team staff. I moved the whole administrator workflow to post-MVP. That left nobody to assign commissaires, so in the MVP any commissaire can run any published race.
11. **Checked the product design against the brief.** Every requested item was covered, but the check found three gaps, now fixed: no introduction, no user needs in the short version, and nothing on what fans see between the finish and the confirmed result.
12. **Wrote the business rules.** Turned the agreed design into numbered rules: who can do and see what, the stage lifecycle, points, time bonuses, tie-breaks and corrections. The numbers let tests point to the rule they check. Individual time trials also moved to post-MVP.
13. **Wrote the technical design.** I accepted the AI's proposal for the architecture, API and scaling, but rewrote the reasons for three decisions: FastAPI because the MVP needs a light framework, PostgreSQL because the data has a clear structure, and calculated standings until results reach millions. I also added Fantasy Zone to post-MVP.
14. **Set the architecture and coding rules.** Agreed on the technology, folder structure, coding and testing rules, and how AI assistants must work: ask when a rule is missing, do only the requested step, and show test results before calling anything done.
15. **Checked the technical design against the brief.** The check found five weak spots, now fixed: missing endpoints, no way to reach finished races, a CDN that ignored sign-in, no table overview, and an API and data flow missing from the short version.
16. **Chose the demo data.** 18 users, 8 teams with 64 riders and 4 races in different states. The AI pointed out that my first list had no organiser and too few riders for a real race. I then set 10 rider accounts, spread unevenly over two teams.
17. **Built the Docker skeleton.** The AI proposed a 12-step implementation plan and I accepted it. In the first step the web page, API and database start with one command. Tested from a clean copy of the repository, and by stopping the database and recreating the API container while the system was running.
18. **Built the database.** 15 tables, a migration that runs by itself on startup, and 30 tests on a real PostgreSQL. The key rules are protected by the database too, so a mistake in the code cannot break them. The AI also removed several protections in a copy, to check that the tests fail without them.
19. **Built the five classifications.** Before coding, the AI found two gaps in my rules. I decided that riders without points are not listed in the points and mountains classifications, and that a stage win still counts for the team after the rider leaves. The rules used in the calculation have tests with values worked out by hand. The AI then broke the code in 29 ways to check the tests. One mistake slipped through, so that test was made stronger. A second, independent version of the calculation gave the same standings in 6,000 random races.
