# How AI Was Used

**Tools.** Claude Code with the Claude Opus 5.6 model, for planning, code, tests and documents. ChatGPT, for a second opinion on the plan.

## How I Worked

1. **Strategy first.** I came with my own ideas and worked them out in planning conversations with Claude, before there was any code: roles and users, features, workflows, the domain model, the database and the business rules.
2. **A second opinion.** I also checked the decisions of the plan with ChatGPT, to see if there were gaps.
3. **Instructions for the AI.** Then I set up [CLAUDE.md](CLAUDE.md), with the business rules and the coding rules that Claude follows in every session. The most important ones: ask when a rule is missing, do only the step that was asked for, and commit only after my approval.
4. **One step at a time.** The work was split into steps, and Claude implemented them one by one. After every step I reviewed the code and tested the app in the browser and in Postman.
5. **Again until it was right.** We went in circles with changes until I was satisfied. Only then was the step committed.

[WORKLOG.md](WORKLOG.md) lists all steps in order, with who proposed and who decided what.

## What I Changed

I worked most on the domain model and the database, because everything else depends on them. I took penalties out of the MVP, gave live events to the commissaire instead of the simulator, and only then let Claude create the tables. I also chose a wider set of roles than it proposed.

I made these changes by reviewing and asking for them, not by editing the files myself.

## How the Results Were Checked

- Expected values in the tests of the classifications are worked out separately, never copied from what the code returned.
- Claude broke the calculation in 29 ways on purpose, to see if the tests notice. One mistake slipped through, so that test was made stronger.
- A second, independent version of the calculation gave the same standings in 6,000 random races.
- The start with one command was tried on a clean copy of the repository.

## Where AI Helped

- It found gaps in my rules before they became bugs. For example, it asked what happens to later stages when a rider is disqualified afterwards.
- It wrote more than 900 automated tests, and tried its own work on the running app before showing it to me.

## Where AI Failed

- **It ran ahead.** At the start I asked only for an empty repository. It wrote a whole design document and began with the backend on its own. I stopped it, had everything deleted, and started again my way: separate `backend` and `frontend` folders, files with rules for the AI, and one approved commit at a time.
- **It could not sketch the database I had in mind.** Its first diagram ended in a syntax error. The model behind it had penalties that I did not want, and the simulator, not a person, reported the live events. It took several rounds before I accepted it.
- **Its reasons were weak.** The arguments for FastAPI, PostgreSQL and calculated standings did not convince me, so I replaced them with my own.
- **It took a shortcut with the sign-in.** One click signed a user in, without a password. I asked for a real form.
- **It did not think of the first impression.** Whoever opened the app saw a stage that was waiting for a start. I asked for one that is already live.
- **It called the redesign finished too early.** It had forgotten the list of all races, and I noticed that it still looked old-fashioned. I also sent back the live top 10, because it was too plain.
- **Its tests were not enough.** All of them passed, but the kilometres ridden and left did not add up to the length of the stage. Only trying it in the browser showed that.
