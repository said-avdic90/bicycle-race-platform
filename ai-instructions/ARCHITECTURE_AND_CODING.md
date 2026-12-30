# Architecture and Coding

How the code is built and how AI assistants work on it. [BUSINESS_RULES.md](BUSINESS_RULES.md) says what the product must do, and [DESIGN.md](../DESIGN.md) explains why.

## 1. Technology

| Part | Choice |
|---|---|
| Backend | Python 3.13, FastAPI, SQLAlchemy, Alembic for migrations |
| Database | PostgreSQL |
| Frontend | React, TypeScript in strict mode, Vite, React Router |
| Data in the frontend | TanStack Query, which has polling built in |
| Styling | Tailwind CSS |
| Tests | pytest and Vitest |
| Code checks | Ruff, ESLint and the TypeScript compiler |

- Lock files (`uv.lock` and `package-lock.json`) fix every version, so each machine installs the same thing.
- A new library needs approval first.
- The whole system starts with `docker compose up`, with no manual steps, accounts or API keys.

## 2. Structure

```text
backend/
  app/
    api/         routes and access checks
    services/    stage lifecycle, corrections, transactions
    domain/      classification engine, simulator and shared types
    models/      database tables
    seed/        demo data
  migrations/
  tests/
frontend/
  public/        icon of the browser tab, flags and placeholder pictures
  src/
    index.css    colors and shared styles
    pages/       one folder per screen
    components/  shared parts
    api/         generated types and API calls
```

## 3. Architecture Rules

- **Calls go one way:** `api` → `services` → `domain`. A lower layer never imports a higher one.
- **`domain` is plain Python.** It does not import the database, FastAPI or anything from `services`. It takes data in and returns data.
- **Routes stay thin.** They check access, call one service and return the answer.
- **Services own transactions.** One user action is saved completely or not at all.
- **The server checks every permission.** The frontend only hides what a user cannot do.
- **The frontend never calculates standings, gaps or points.** It shows what the API returns. Only the sketches on the Post-MVP page count their made-up numbers themselves, because they have no API.
- **The simulator never reads the system clock.** The current race time is passed in, so tests give the same result every time.
- **Database changes go through migrations.** Never change tables by hand.

## 4. Coding Rules

**General**

- Code, names and comments are in English.
- Use the names from the domain model: `edition`, `entry`, `waypoint`, `stage_result`. Do not invent synonyms.
- A function does one thing. Split it when it needs a comment to separate its parts.
- Comments explain why, not what.
- No dead code, no commented-out code and no code for features that may come later. The one exception is the Post-MVP page, which stays in its own folder in `pages/` (BUSINESS_RULES.md, section 10).
- Points, bonuses and limits live in one place as named constants.

**Python**

- Every function has type hints.
- Services raise clear domain errors. The API turns them into HTTP responses in one place.
- Times are whole seconds in variables that end in `_seconds`. Formatting happens in the frontend.

**TypeScript and React**

- No `any`. API types are generated and never written by hand.
- Data from the API is read through TanStack Query, not copied into component state.
- Every screen handles loading, error and empty states.
- Screens work on a phone and with a keyboard. Color is never the only sign of a status.
- Colors are named by purpose in `src/index.css`, for example `primary` or `muted`, each with a value for the light and the dark theme. The default colors of Tailwind are switched off.

## 5. Tests

- Backend checks and tests run with `docker compose run --rm --build test`. They use their own PostgreSQL database, never the demo data.
- Frontend checks and tests run with `npm run lint` and `npm test` in `frontend/`.
- CI/CD comes after the MVP (DESIGN.md, section 2.8). Until then, run all checks by hand before every commit.
- Every rule about results, classifications and ties has a test named after its ID, for example `test_RES_2_same_group_same_time`.
- Expected values are worked out by hand, never copied from what the code returned.
- Permission tests cover every role in the tables of BUSINESS_RULES.md, section 1.
- A fixed bug gets a test that fails without the fix.
- A failing test is a question about the code. Never change or skip a test only to make it pass.

## 6. Rules for AI Assistants

**Before writing code**

- Read BUSINESS_RULES.md and this file.
- If a rule is missing or unclear, ask. Do not invent one.
- Do only the step that was asked for. Suggest extra work, but do not start it.

**Before saying it is done**

- Run the tests and code checks, and show the result.
- For a screen, open it in the browser and go through the workflow.
- Say plainly what was not checked or does not work yet.

**Always**

- Keep changes small enough to review in one sitting.
- When a rule or design decision changes, update the documents in the same step, including DESIGN_SHORT.md.
- Never put passwords, keys or real personal data in the repository. Demo data is fictional. The one exception is the shared password of the demo users, which is public on purpose (DEMO-3).
- Settings are in `.env`. It stays in the repository because this is a demo that is shared for review, so nothing sensitive may ever be added to it.

## 7. Git

- One commit covers one complete piece of work, and the tests pass.
- Commit only after approval, and push each approved commit right away. Never push anything else.
- The message is one short line in the imperative, for example `Add stage confirmation`.
- Update WORKLOG.md in the same commit when the step is worth recording.
