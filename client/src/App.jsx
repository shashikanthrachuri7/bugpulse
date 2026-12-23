import { useState } from "react";
import Login from "./components/Login";
import BugList from "./components/BugList";
import NewBug from "./components/NewBug";
import BugDetail from "./components/BugDetail";
import { Pulse } from "./components/Badges.jsx";

export default function App() {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      return null;
    }
  });
  const [view, setView] = useState({ page: "list" });

  const go = (page, id) => setView({ page, id });
  const goList = () => go("list");
  const openBug = (id) => go("detail", id);
  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
    setView({ page: "list" });
  };

  if (!user) return <Login onLogin={setUser} />;

  const section = view.page === "new" ? "new" : "list";

  return (
    <div className="shell">
      <aside className="side">
        <button className="brand" onClick={goList}>
          <Pulse /> BugPulse
        </button>
        <nav className="nav" aria-label="Main">
          <button aria-current={section === "list" ? "page" : undefined} onClick={goList}>
            All bugs
          </button>
          <button aria-current={section === "new" ? "page" : undefined} onClick={() => go("new")}>
            Report bug
          </button>
        </nav>
        <div className="who">
          <div>
            <b>{user.name}</b>
            <span>{user.role === "developer" ? "Developer" : "Reporter"}</span>
          </div>
          <button className="btn btn-quiet" onClick={logout}>Log out</button>
        </div>
      </aside>

      <main className="main">
        {view.page === "list" && (
          <BugList user={user} onOpen={openBug} onNew={() => go("new")} />
        )}
        {view.page === "new" && <NewBug onDone={goList} />}
        {view.page === "detail" && (
          <BugDetail key={view.id} id={view.id} user={user} onBack={goList} />
        )}
      </main>
    </div>
  );
}