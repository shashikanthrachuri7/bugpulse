# BugPulse

A bug tracker for small software teams, built with the MERN stack (MongoDB, Express, React, Node.js).
Testers report bugs, a developer is assigned, the bug moves through a fixed workflow, and every bug
shows a fix-by time so the urgent ones are easy to spot.

**Live demo:** https://bugpulse-1.onrender.com
(Free hosting: the first load after a quiet period can take about a minute while the server wakes up.)

## Features

- **Accounts and roles:** sign up and log in as a *Reporter* (files and verifies bugs) or a *Developer* (fixes bugs). Passwords are hashed and sessions use JWT.
- **Bug reports:** title, description, severity (Low, Medium, High, Critical) and priority (P1 to P4).
- **Assignment:** assign a bug to a registered developer.
- **Status workflow with enforced rules:** `Open -> Assigned -> In Progress -> Resolved -> Closed`, with `Resolved -> Reopened -> In Progress` when a fix fails. The server rejects invalid moves.
- **Role-based actions:** only the assignee can start or resolve a bug, and only the reporter can close or reopen it.
- **Resolution details:** a bug cannot be marked Resolved without describing the fix.
- **Comments** on every bug.
- **Fix-by timer:** the due time comes from severity (Critical 1 day, High 3 days, Medium 7 days, Low 14 days). A progress line fills up as the deadline nears and turns red when the bug is overdue.
- **List tools:** status tabs with counts, an "Only my bugs" filter, and open bugs sorted by what is due first.
- **Validation and error handling:** server-side checks with clear messages, plus friendly empty states and error banners in the UI.

## Technologies used

| Layer | Tools |
|---|---|
| Database | MongoDB Atlas, Mongoose |
| Backend | Node.js, Express, bcryptjs, jsonwebtoken, cors, dotenv |
| Frontend | React (Vite), plain CSS, Google Fonts (Archivo, Public Sans) |
| AI tool | Code0 VS Code extension |

## Architecture

```
bugpulse/
  server/
    index.js              Express app, MongoDB connection, error handler
    models/               User.js, Bug.js (status map and due-day rules live in Bug.js)
    middleware/auth.js    JWT check for protected routes
    routes/auth.js        register, login
    routes/bugs.js        list, create, details, assign, status, comments
    scripts/smoke-test.js API checks that run against the live server
  client/
    src/
      api.js              fetch helper that adds the token
      App.jsx             layout, navigation
      utils.js            fix-by calculation, constants
      components/         Login, BugList, NewBug, BugDetail, Badges
```

**Status workflow**

```
Open -> Assigned -> In Progress -> Resolved -> Closed
                         ^             |
                         |             v
                         +---- Reopened
```

**API**

| Method and route | Purpose |
|---|---|
| `POST /api/auth/register`, `POST /api/auth/login` | Create an account, log in |
| `GET /api/bugs`, `POST /api/bugs` | List bugs, report a bug |
| `GET /api/bugs/:id` | Bug details with comments |
| `GET /api/bugs/developers` | List developers for assignment |
| `PATCH /api/bugs/:id/assign` | Assign a developer |
| `PATCH /api/bugs/:id/status` | Change status (rules enforced), add resolution |
| `POST /api/bugs/:id/comments` | Add a comment |

All `/api/bugs` routes need an `Authorization: Bearer <token>` header.

## Setup and installation

You need Node.js 18 or newer and a MongoDB database (a free MongoDB Atlas cluster works).

```bash
git clone https://github.com/shashikanthrachuri7/bugpulse.git
cd bugpulse

cd server
npm install
cd ../client
npm install
```

Create `server/.env` (see `server/.env.example`):

```
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=any_long_random_text
```

The server stops at startup if `JWT_SECRET` is missing.

## Running the application

Use two terminals.

```bash
# Terminal 1: API on http://localhost:5000
cd server
node --watch index.js

# Terminal 2: React app on http://localhost:5173
cd client
npm run dev
```

Open http://localhost:5173, register one **Reporter** and one **Developer** account (use a private window for the second), and try the workflow.

The client calls the API at `http://localhost:5000/api` by default. Set `VITE_API_URL` (for example in `client/.env`) to point it at a different API address.

## Deployment

- **Database:** MongoDB Atlas.
- **API:** a Render web service (root directory `server`, start command `node index.js`) with the environment variables `MONGO_URI` and `JWT_SECRET`. API address: https://bugpulse-4sh7.onrender.com/api
- **Web app:** a Render static site (root directory `client`, build command `npm install && npm run build`, publish directory `dist`) with `VITE_API_URL` set to the API address above.
- Secrets live only in the hosting dashboard and in a local `.env` file that is not committed.

## Screenshots

Taken from the deployed app.

| Reporter view | Developer view |
|---|---|
| ![Reporter view](screenshots/UI/REPORTER.png) | ![Developer view](screenshots/UI/developer.png) |

## Testing

- **Automated API checks:** with the server running, `node scripts/smoke-test.js` (from `server/`) creates test users and runs 23 checks covering validation, authentication, role rules, the status workflow, resolution details and comments. Last run: 23 passed, 0 failed.
- **Manual UI testing:** the full flow in the browser with a reporter and a developer in separate windows: report, assign, start work, resolve (with and without details), close, reopen, comment and filter.
- **Bugs found and fixed while testing:** a bug could be set to `Assigned` through the status route without choosing a developer; the route now rejects it and requires the assign option.

## AI development experience (Code0)

I used the Code0 extension inside VS Code with my project open, so it could read the real files. I asked it to explain, review, write test cases, debug and refactor, then checked its output against the code and the running app. It was not always right, and the notes record where I disagreed with it. The full write-up is in [`code0-notes.md`](code0-notes.md).

I also used a general-purpose AI assistant (Claude) for planning the project and the UI design. I tested and can explain the code I submitted.

### Tasks where I used Code0

1. **Understanding the status workflow:** it traced the transition rules through `Bug.js` and `routes/bugs.js`. I compared this with the code and found it missed the `Reopened -> In Progress` move.

2. **Security and error-handling review:** it listed many issues. I tested each claim: some were real (missing `JWT_SECRET` check, open CORS, no logging) and some were wrong (role escalation, invalid-id 500). I added the `JWT_SECRET` check.

<details>
<summary>Screenshots: Code0 security review (3)</summary>

<img src="screenshots/code0/task2-security-review-1.png" alt="Code0 security issues table, part 1" width="800">

<img src="screenshots/code0/task2-security-review-2.png" alt="Code0 security and error-handling issues, part 2" width="800">

<img src="screenshots/code0/task2-security-review-3.png" alt="Code0 additional concerns table" width="800">

</details>

3. **Test cases for the status route:** it produced a structured list and spotted that `Open -> Assigned` through the status route had no role check. I confirmed it with my smoke test, fixed it, and the test now passes.

<details>
<summary>Screenshots: Code0 test cases (7)</summary>

<img src="screenshots/code0/task3-test-writer-start.png" alt="Code0 checking the repository test setup" width="800">

<img src="screenshots/code0/task3-happy-paths.png" alt="Code0 happy-path test cases" width="800">

<img src="screenshots/code0/task3-invalid-transitions.png" alt="Code0 invalid transition test cases" width="800">

<img src="screenshots/code0/task3-role-checks.png" alt="Code0 role-check test cases, including the Open to Assigned gap" width="800">

<img src="screenshots/code0/task3-missing-resolution.png" alt="Code0 missing-resolution test cases" width="800">

<img src="screenshots/code0/task3-auth-errors.png" alt="Code0 authentication and error-handling test cases" width="800">

<img src="screenshots/code0/task3-summary-gaps.png" alt="Code0 summary of notable gaps" width="800">

</details>

4. **Debugging an import error:** its diagnosis (a missing file extension) was wrong. I traced the real cause, which was adding files in the wrong order.

5. **Small refactor:** it added named navigation callbacks in `App.jsx`. I reviewed the diff and re-tested navigation.

## Known limitations

- The role (Reporter or Developer) is chosen at sign-up; there is no admin role or approval step.
- Any logged-in user can assign a bug or comment on any bug.
- Tokens last 7 days and the app does not log out automatically when one expires.
- CORS is open to all origins, which is fine for local development but should be restricted in production.
- No pagination on the bug list.
- API tests are a smoke-test script, not a full unit-test suite.
- No email notifications or editing of a bug after it is reported.
