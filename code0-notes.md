# Code0 notes

How I used the Code0 VS Code extension while building BugPulse (MongoDB, Express, React, Node).
Each entry says what I asked, how Code0 helped, what I checked myself, and the outcome.
Code0 was wrong or unnecessary in several places, and I note those too.

## Task 1: Understanding the status workflow

- **Asked Code0:** how the bug status transitions work in this project, and who may make each move.
- **How it helped:** it found `server/models/Bug.js` and `server/routes/bugs.js` by itself and summarised the rules: a `TRANSITIONS` map decides which moves are valid, only the assignee can start or resolve a bug, only the reporter can close or reopen it, and resolving requires resolution details.
- **What I verified myself:** I compared its explanation with the `TRANSITIONS` object and the role checks in the `/status` route. Its summary missed the `Reopened -> In Progress` move and described assigning as reporter-only, although `/assign` has no role check. I then tested the rules with `server/scripts/smoke-test.js` (output below): an invalid move such as Open -> Resolved returns 400, and the role checks return 403.
- **Outcome:** this led me to a real gap (see Task 3): a bug could be set to `Assigned` through `/status` without choosing a developer.

## Task 2: Security and error-handling review

- **Asked Code0:** to review the server code for security and error-handling problems.
- **How it helped:** it produced a long list with file and line references. The useful items were the missing `JWT_SECRET` check at startup, CORS being open to every origin, errors that are not logged, and `/assign` having no role check.
- **What I verified myself:** I tested its claims instead of trusting them.
  - "Role escalation": wrong. The user schema only allows `reporter` and `developer`, and the test registering with role `admin` is rejected with 400.
  - "Invalid ObjectId causes a 500": wrong. `GET /api/bugs/123` returns 400 through the global error handler.
  - "Assigned -> In Progress is not covered by an authorization check": wrong. The assignee check covers In Progress and Resolved.
  - Unnecessary for this project: 15-minute tokens with refresh rotation, bcrypt cost 12, a password pepper, and the stale `name` in the token.
- **Outcome:** I added a startup check that stops the server when `JWT_SECRET` is missing. I listed open CORS, the 7-day token lifetime and the missing role check on `/assign` as known limitations.

## Task 3: Test cases for the status route

- **Asked Code0:** to write test cases for `PATCH /api/bugs/:id/status`, including role checks, invalid transitions and the missing-resolution case.
- **How it helped:** it produced a structured list covering valid transitions, invalid transitions, role checks, missing resolution and authentication errors. It also pointed out a real authorization gap: `Open -> Assigned` through `/status` had no role check.
- **What I verified myself:** Code0 noted the project has no test setup, so I wrote `server/scripts/smoke-test.js`, a script that sends real requests to the running server and prints PASS or FAIL. The status-route cases I ran: Open -> Resolved (400), reporter starting work (403), resolving without details (400), developer closing (403), closing a closed bug (400), and the gap case. Before my fix the gap case failed because the server accepted the request.
- **Outcome:** I rejected `Assigned` on the `/status` route (the bug must be assigned through `/assign`), and the gap case now returns 400. All smoke-test checks pass.

## Task 4: Debugging an import error

- **Asked Code0:** what caused `Failed to resolve import "./Badges"` and how to fix it.
- **How it helped:** it searched the project and read the files, but its diagnosis was wrong. It blamed the missing `.jsx` extension and then noted that its own build succeeded.
- **What I verified myself:** other extensionless imports such as `./Login` and `./BugList` worked, so the extension was not the cause. The real cause was that `Badges.jsx` did not exist yet when other files imported it, because I had added the new files in the wrong order. The errors stopped as soon as the file was created, and Vite logged a reload for it.
- **Outcome:** no code change was needed. Code0 could not reproduce the error because the file existed by the time it looked.

## Task 5: Small refactor

- **Asked Code0:** for small readability refactors without changing behaviour.
- **How it helped:** it edited `client/src/App.jsx`, adding named `goList` and `openBug` callbacks in place of repeated inline arrow functions. It also added the `.jsx` extension to one import, which was not needed.
- **What I verified myself:** I read the change with `git diff client/src/App.jsx` and clicked through the app (login, open a bug, back, report bug, brand link) to confirm navigation still works. Code0 said it would also extract the sidebar and content area into functions, but it did not.
- **Outcome:** I kept the named callbacks. The behaviour is unchanged.

## Test output

Output of `node scripts/smoke-test.js` from the `server` folder 

```
First run (before the fix): 22 passed, 1 failed (the Assigned-through-/status gap, got 200)
Second run (after the fix): 23 passed, 0 failed

PASS  Register developer  (expected 201, got 201)
PASS  Register reporter  (expected 201, got 201)
PASS  Duplicate email is rejected  (expected 409, got 409)
PASS  Password shorter than 6 characters is rejected  (expected 400, got 400)
PASS  Registering with role 'admin' is rejected  (expected 400, got 400)
PASS  Login with wrong password is rejected  (expected 401, got 401)
PASS  Request without a token is rejected  (expected 401, got 401)
PASS  Invalid bug id returns 400, not 500  (expected 400, got 400)
PASS  Bug without a title is rejected  (expected 400, got 400)
PASS  Reporter creates a bug  (expected 201, got 201)
PASS  Open -> Resolved is rejected (skips steps)  (expected 400, got 400)
PASS  Setting Assigned through /status is rejected (must use /assign)  (expected 400, got 400)
PASS  Assigning a developer works  (expected 200, got 200)
PASS  Status becomes Assigned after assigning  (expected Assigned, got Assigned)
PASS  Reporter cannot start work (assignee only)  (expected 403, got 403)
PASS  Assignee starts work  (expected 200, got 200)
PASS  Resolving without resolution details is rejected  (expected 400, got 400)
PASS  Assignee resolves with details  (expected 200, got 200)
PASS  Developer cannot close the bug (reporter only)  (expected 403, got 403)
PASS  Reporter closes the bug  (expected 200, got 200)
PASS  A closed bug cannot be reopened  (expected 400, got 400)
PASS  Adding a comment works  (expected 201, got 201)
PASS  Empty comment is rejected  (expected 400, got 400)

23 passed, 0 failed
```