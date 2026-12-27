import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

const KEY = "taskpro_tasks";

function loadTasks() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "[]");
  } catch {
    return [];
  }
}

function getStatus(task) {
  const due = new Date(`${task.date}T${task.time || "23:59"}`);
  const today = new Date().toISOString().slice(0, 10);

  if (due < new Date()) return "overdue";
  if (task.date === today) return "today";
  return "upcoming";
}

export default function Home() {
  const [tasks, setTasks] = useState(loadTasks);

  useEffect(() => {
    function update() {
      setTasks(loadTasks());
    }

    window.addEventListener("storage", update);
    return () => window.removeEventListener("storage", update);
  }, []);

  const today = new Date().toISOString().slice(0, 10);
  const todayCount = tasks.filter((task) => task.date === today).length;
  const overdue = tasks.filter((task) => getStatus(task) === "overdue").length;

  const upcoming = [...tasks]
    .sort(
      (a, b) =>
        new Date(`${a.date}T${a.time}`) -
        new Date(`${b.date}T${b.time}`)
    )
    .slice(0, 4);

  return (
    <div className="container dashboard">
      <section className="hero">
        <div>
          <p className="eyebrow">YOUR PRODUCTIVITY HUB</p>
          <h1>
            Plan less. <em>Do more.</em>
          </h1>
          <p className="hero-copy">
            Organize your day, keep priorities visible, and never miss what matters.
          </p>
          <Link className="primary-btn" to="/tasks">
            Open my tasks →
          </Link>
        </div>

        <div className="hero-orb">
          <div className="orb-card">
            <span>Today</span>
            <strong>{todayCount}</strong>
            <small>tasks scheduled</small>
          </div>
        </div>
      </section>

      <section className="stats-grid">
        <div className="stat-card">
          <span>All tasks</span>
          <strong>{tasks.length}</strong>
        </div>

        <div className="stat-card">
          <span>Due today</span>
          <strong>{todayCount}</strong>
        </div>

        <div className="stat-card danger">
          <span>Overdue</span>
          <strong>{overdue}</strong>
        </div>
      </section>

      <section className="section-head">
        <div>
          <p className="eyebrow">UP NEXT</p>
          <h2>Upcoming tasks</h2>
        </div>
        <Link to="/tasks">View all →</Link>
      </section>

      {upcoming.length ? (
        <div className="mini-grid">
          {upcoming.map((task) => (
            <div className={`task-preview ${getStatus(task)}`} key={task.id}>
              <div className="task-dot" />
              <div>
                <strong>{task.title}</strong>
                <span>{task.date} · {task.time}</span>
              </div>
              <span className="category-pill">{task.category}</span>
            </div>
          ))}
        </div>
      ) : (
        <div className="empty compact">
          <div className="empty-icon">✓</div>
          <h3>No tasks yet</h3>
          <p>Add your first task and turn your plan into progress.</p>
        </div>
      )}
    </div>
  );
}
