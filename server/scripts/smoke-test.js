// Runs the main BugPulse API checks against a running server and prints PASS/FAIL.
// Usage (server must be running):  node scripts/smoke-test.js
// Optional: API_URL=http://localhost:5000/api node scripts/smoke-test.js

const BASE = process.env.API_URL || "http://localhost:5000/api";
const stamp = Date.now(); // makes test emails unique on every run
let passed = 0;
let failed = 0;

async function call(method, path, { token, body } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = {};
  try {
    data = await res.json();
  } catch {
    // some responses may have no JSON body
  }
  return { status: res.status, data };
}

function check(name, actual, expected, hint = "") {
  const ok = actual === expected;
  if (ok) passed++;
  else failed++;
  console.log(
    `${ok ? "PASS" : "FAIL"}  ${name}  (expected ${expected}, got ${actual})` +
      (!ok && hint ? `\n      -> ${hint}` : "")
  );
}

async function run() {
  console.log(`Testing ${BASE}\n`);

  // --- Accounts and validation ---
  const dev = await call("POST", "/auth/register", {
    body: { name: "Dev Test", email: `dev${stamp}@test.com`, password: "123456", role: "developer" },
  });
  const rep = await call("POST", "/auth/register", {
    body: { name: "Reporter Test", email: `rep${stamp}@test.com`, password: "123456", role: "reporter" },
  });
  check("Register developer", dev.status, 201);
  check("Register reporter", rep.status, 201);
  if (dev.status !== 201 || rep.status !== 201) {
    console.log("\nCannot continue. Check the server is running and the database is connected.");
    process.exit(1);
  }
  const devToken = dev.data.token;
  const repToken = rep.data.token;
  const devId = dev.data.user.id;

  const dup = await call("POST", "/auth/register", {
    body: { name: "Dup", email: `rep${stamp}@test.com`, password: "123456" },
  });
  check("Duplicate email is rejected", dup.status, 409);

  const shortPw = await call("POST", "/auth/register", {
    body: { name: "Short", email: `short${stamp}@test.com`, password: "123" },
  });
  check("Password shorter than 6 characters is rejected", shortPw.status, 400);

  const admin = await call("POST", "/auth/register", {
    body: { name: "Admin Try", email: `admin${stamp}@test.com`, password: "123456", role: "admin" },
  });
  check("Registering with role 'admin' is rejected", admin.status, 400);

  const wrongPw = await call("POST", "/auth/login", {
    body: { email: `rep${stamp}@test.com`, password: "wrongpass" },
  });
  check("Login with wrong password is rejected", wrongPw.status, 401);

  // --- Authentication and bad input ---
  const noToken = await call("GET", "/bugs");
  check("Request without a token is rejected", noToken.status, 401);

  const badId = await call("GET", "/bugs/123", { token: repToken });
  check("Invalid bug id returns 400, not 500", badId.status, 400);

  const noTitle = await call("POST", "/bugs", { token: repToken, body: { description: "No title" } });
  check("Bug without a title is rejected", noTitle.status, 400);

  // --- Bug workflow ---
  const bug = await call("POST", "/bugs", {
    token: repToken,
    body: { title: "Smoke test bug", description: "Created by smoke-test.js", severity: "Critical", priority: "P1" },
  });
  check("Reporter creates a bug", bug.status, 201);
  const id = bug.data._id;

  const skip = await call("PATCH", `/bugs/${id}/status`, { token: repToken, body: { status: "Resolved" } });
  check("Open -> Resolved is rejected (skips steps)", skip.status, 400);

  const selfAssign = await call("PATCH", `/bugs/${id}/status`, { token: repToken, body: { status: "Assigned" } });
  check(
    "Setting Assigned through /status is rejected (must use /assign)",
    selfAssign.status,
    400,
    "Gap: apply the guard for status === 'Assigned' in routes/bugs.js"
  );

  const assign = await call("PATCH", `/bugs/${id}/assign`, { token: repToken, body: { assignedTo: devId } });
  check("Assigning a developer works", assign.status, 200);
  check("Status becomes Assigned after assigning", assign.data.status, "Assigned");

  const wrongStart = await call("PATCH", `/bugs/${id}/status`, { token: repToken, body: { status: "In Progress" } });
  check("Reporter cannot start work (assignee only)", wrongStart.status, 403);

  const start = await call("PATCH", `/bugs/${id}/status`, { token: devToken, body: { status: "In Progress" } });
  check("Assignee starts work", start.status, 200);

  const noRes = await call("PATCH", `/bugs/${id}/status`, { token: devToken, body: { status: "Resolved" } });
  check("Resolving without resolution details is rejected", noRes.status, 400);

  const resolve = await call("PATCH", `/bugs/${id}/status`, {
    token: devToken,
    body: { status: "Resolved", resolution: "Fixed in smoke test" },
  });
  check("Assignee resolves with details", resolve.status, 200);

  const devClose = await call("PATCH", `/bugs/${id}/status`, { token: devToken, body: { status: "Closed" } });
  check("Developer cannot close the bug (reporter only)", devClose.status, 403);

  const close = await call("PATCH", `/bugs/${id}/status`, { token: repToken, body: { status: "Closed" } });
  check("Reporter closes the bug", close.status, 200);

  const reopenClosed = await call("PATCH", `/bugs/${id}/status`, { token: repToken, body: { status: "Reopened" } });
  check("A closed bug cannot be reopened", reopenClosed.status, 400);

  const comment = await call("POST", `/bugs/${id}/comments`, { token: devToken, body: { text: "Looks good" } });
  check("Adding a comment works", comment.status, 201);

  const emptyComment = await call("POST", `/bugs/${id}/comments`, { token: devToken, body: { text: "   " } });
  check("Empty comment is rejected", emptyComment.status, 400);

  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
}

run().catch((err) => {
  console.error(`Could not reach the server at ${BASE}: ${err.message}`);
  process.exit(1);
});