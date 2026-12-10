# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

Record your plan here before editing code.

- Presentation tier decision: React 19 with Vite, React Router, and Bootstrap. Every component loads data through the shared `getJson` helper in `src/api/client.ts`, which resolves the base URL from `import.meta.env.VITE_API_BASE_URL` and falls back to relative `/api` paths so the Vite proxy on port 5173 reaches the API on port 8000. Each view renders a `role="status"` loading state, a `role="alert"` error state, and an explicit empty state when no records exist.
- Logic tier decision: Express with TypeScript on port 8000. Thin routes in `src/routes/api.ts` delegate to services in `src/services/octofitService.ts`. Services validate payload shape and ID format at the boundary and translate invalid input into deliberate 4xx responses, so Mongoose cast errors never surface as 500s.
- Data tier decision: Mongoose models for User, Team, Activity, and Workout on MongoDB port 27017, each with required-field validation. The seed script upserts deterministic records keyed by natural identifiers, making repeated runs idempotent without clearing unrelated application records.
- Activity tracking approach: `GET /api/activities` lists stored activities. `POST /api/activities` requires well-formed `userId` and `teamId` values that reference existing records, validates `type` and positive `minutes`, stores `user`, `team`, `type`, and `minutes`, computes `points` from minutes, and stamps `occurredAt` at creation time.
- Team management approach: `GET /api/teams` lists teams with their members. `POST /api/teams` rejects a missing or blank `name` with `400`, preserves the submitted `name` and `mascot`, and stores member references to seeded users so listings keep the submitted values.
- Leaderboard approach: Aggregate activity `points` grouped by team, sort teams by `totalPoints` descending, and return each entry with `teamName`, `totalPoints`, and a 1-based `rank` assigned after sorting.
- Workout suggestions approach: Resolve the seeded user by the `:userEmail` path parameter and return `404` when no user matches. For a known user, inspect recent activities and the stored goal, then return suggestions whose first `focus` matches the goal or the most recent activity pattern, each with a human-readable `reason`.

## Test plan

Record the commands you run and what each failure means.

- Data-tier command: `npm run test:data --prefix octofit-tracker/backend`
- API command: `npm run test:api --prefix octofit-tracker/backend`
- Frontend command: `npm test --prefix octofit-tracker/frontend`
- Backend build command: `npm run build --prefix octofit-tracker/backend`
- Frontend build command: `npm run build --prefix octofit-tracker/frontend`

Baseline: run the data and API suites first to capture the red baseline from the intentionally incomplete implementation points, then implement in tier order (data, API, frontend), re-running the matching suite after each tier. A data-suite failure means the models or seed contract is unmet; an API-suite failure means route or service behavior diverges from the contract table above; a frontend failure means a component is not loading through the shared client or is missing a required state. Builds must stay green before moving to the next step.
