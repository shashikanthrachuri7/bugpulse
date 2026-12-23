import { useState } from "react";
import { api } from "../api";
import { Pulse } from "./Badges";

const FLOW = [
  ["Open", "A reporter files the bug"],
  ["Assigned", "A developer takes ownership"],
  ["In progress", "The fix is underway"],
  ["Resolved", "The developer records what changed"],
  ["Closed", "The reporter confirms the fix"],
];

export default function Login({ onLogin }) {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "reporter" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const isLogin = mode === "login";

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const switchMode = () => {
    setError("");
    setMode(isLogin ? "register" : "login");
  };

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const body = isLogin ? { email: form.email, password: form.password } : form;
      const data = await api(`/auth/${mode}`, { method: "POST", body });
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));
      onLogin(data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth">
      <section className="auth-aside">
        <div>
          <div className="brand"><Pulse /> BugPulse</div>
          <h1>Know what to fix first.</h1>
          <p>Every bug has a severity, an owner and a fix-by time, so the urgent ones never get buried.</p>
        </div>
        <ol className="flow" aria-label="How a bug moves through BugPulse">
          {FLOW.map(([name, text]) => (
            <li key={name}>
              {name}
              <small>{text}</small>
            </li>
          ))}
        </ol>
      </section>

      <section className="auth-main">
        <form className="auth-card" onSubmit={submit} noValidate>
          <h2>{isLogin ? "Log in" : "Create your account"}</h2>
          <p>{isLogin ? "Use the email and password you registered with." : "Pick the role that matches your work."}</p>

          {error && <div className="alert" role="alert">{error}</div>}

          {!isLogin && (
            <>
              <div className="field">
                <label htmlFor="name">Full name</label>
                <input id="name" className="input" value={form.name} onChange={set("name")} autoComplete="name" />
              </div>
              <div className="field">
                <span className="label" id="role-label">Your role</span>
                <div className="seg" role="group" aria-labelledby="role-label">
                  {[["reporter", "Reporter"], ["developer", "Developer"]].map(([value, label]) => (
                    <button
                      type="button"
                      key={value}
                      aria-pressed={form.role === value}
                      onClick={() => setForm({ ...form, role: value })}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <span className="hint">Reporters file and verify bugs. Developers fix them.</span>
              </div>
            </>
          )}

          <div className="field">
            <label htmlFor="email">Email</label>
            <input id="email" type="email" className="input" value={form.email} onChange={set("email")} autoComplete="email" />
          </div>
          <div className="field">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              className="input"
              value={form.password}
              onChange={set("password")}
              autoComplete={isLogin ? "current-password" : "new-password"}
            />
            {!isLogin && <span className="hint">At least 6 characters.</span>}
          </div>

          <button className="btn btn-primary btn-block" disabled={busy}>
            {busy ? "Please wait..." : isLogin ? "Log in" : "Create account"}
          </button>
          <p className="switch">
            {isLogin ? "New to BugPulse? " : "Already have an account? "}
            <button type="button" onClick={switchMode}>{isLogin ? "Create an account" : "Log in"}</button>
          </p>
        </form>
      </section>
    </div>
  );
}