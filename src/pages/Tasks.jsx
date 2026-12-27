import { useEffect, useMemo, useState } from "react";
import TaskForm from "../components/TaskForm.jsx";
import TaskList from "../components/TaskList.jsx";
import { apiHeaders } from "../utils/clientId.js";

const KEY = "taskpro_tasks";
const categories = ["Work", "Personal", "Study", "Other"];

function loadTasks() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "[]");
  } catch {
    return [];
  }
}

function saveTasks(tasks) {
  localStorage.setItem(KEY, JSON.stringify(tasks));

  const syncedTasks = tasks.map((task) => {
    const due = task.date && task.time ? new Date(`${task.date}T${task.time}`) : null;
    return {
      ...task,
      dueAt: due && Number.isFinite(due.getTime()) ? due.toISOString() : null
    };
  });

  fetch("/api/tasks", {
    method: "POST",
    headers: apiHeaders(),
    body: JSON.stringify(syncedTasks)
  }).catch(() => {});
}

export default function Tasks() {
  const [tasks, setTasks] = useState(loadTasks);
  const [filter, setFilter] = useState("All");
  const [message, setMessage] = useState("");

  useEffect(() => {
    saveTasks(tasks);
  }, [tasks]);

  useEffect(() => {
    function updateFromStorage() {
      setTasks(loadTasks());
    }

    window.addEventListener("storage", updateFromStorage);
    return () => window.removeEventListener("storage", updateFromStorage);
  }, []);

  useEffect(() => {
    if (!message) return;

    const timer = setTimeout(() => setMessage(""), 3000);
    return () => clearTimeout(timer);
  }, [message]);

  function addTask(task) {
    setTasks((current) => [
      ...current,
      { ...task, id: crypto.randomUUID() }
    ]);
    setMessage("Task added successfully.");
  }

  function editTask(task) {
    setTasks((current) =>
      current.map((item) => (item.id === task.id ? task : item))
    );
    setMessage("Task updated successfully.");
  }

  function deleteTask(id) {
    if (!window.confirm("Delete this task permanently?")) return;
    setTasks((current) => current.filter((task) => task.id !== id));
  }

  const counts = useMemo(() => {
    const result = { All: tasks.length };

    categories.forEach((category) => {
      result[category] = tasks.filter(
        (task) => task.category === category
      ).length;
    });

    return result;
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    return [...tasks]
      .filter((task) => filter === "All" || task.category === filter)
      .sort(
        (a, b) =>
          new Date(`${a.date}T${a.time}`) -
          new Date(`${b.date}T${b.time}`)
      );
  }, [tasks, filter]);

  return (
    <div className="container tasks-page">
      {message && <div className="toast">✓ {message}</div>}

      <div className="page-title">
        <div>
          <p className="eyebrow">WORKSPACE</p>
          <h1>My tasks</h1>
          <p>Capture it, schedule it, get it done.</p>
        </div>
      </div>

      <section className="task-layout">
        <TaskForm onAdd={addTask} />

        <section className="task-list-wrap">
          <div className="filters">
            <div className="tabs">
              {Object.keys(counts).map((category) => (
                <button
                  key={category}
                  className={filter === category ? "active" : ""}
                  onClick={() => setFilter(category)}
                >
                  {category} <b>{counts[category]}</b>
                </button>
              ))}
            </div>
          </div>

          <TaskList
            tasks={filteredTasks}
            onEdit={editTask}
            onDelete={deleteTask}
          />
        </section>
      </section>
    </div>
  );
}
