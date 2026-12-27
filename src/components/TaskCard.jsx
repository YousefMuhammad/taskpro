import { useEffect, useState } from "react";

const categories = ["Work", "Personal", "Study", "Other"];

function getStatus(task) {
  const due = new Date(`${task.date}T${task.time || "23:59"}`);
  const today = new Date().toISOString().slice(0, 10);

  if (due < new Date()) return "overdue";
  if (task.date === today) return "today";
  return "upcoming";
}

function validate(task) {
  const errors = {};

  if (!task.title.trim()) errors.title = "A title is required.";
  if (!task.date) errors.date = "Choose a date.";
  if (!task.time) errors.time = "Choose a time.";

  if (
    task.date &&
    task.time &&
    new Date(`${task.date}T${task.time}`) <= new Date()
  ) {
    errors.date = "Choose a future date and time.";
  }

  return errors;
}

export default function TaskCard({
  task,
  editing,
  onEdit,
  onCancel,
  onSave,
  onDelete
}) {
  const [form, setForm] = useState(task);
  const [errors, setErrors] = useState({});
  const status = getStatus(task);

  useEffect(() => {
    setForm(task);
    setErrors({});
  }, [task, editing]);

  function update(name, value) {
    const next = { ...form, [name]: value };
    setForm(next);
    setErrors(validate(next));
  }

  function save() {
    const nextErrors = validate(form);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length) return;
    onSave(form);
  }

  function handleKey(event) {
    if (event.key === "Escape") onCancel();

    if (event.key === "Enter" && event.target.tagName !== "TEXTAREA") {
      event.preventDefault();
      save();
    }
  }

  if (editing) {
    return (
      <article className="task-card" onKeyDown={handleKey}>
        <div className="task-content edit-form">
          <input
            autoFocus
            value={form.title}
            onChange={(e) => update("title", e.target.value)}
            placeholder="Task title"
          />
          {errors.title && <small className="error">{errors.title}</small>}

          <textarea
            value={form.description}
            onChange={(e) => update("description", e.target.value)}
            rows="3"
            placeholder="Description"
          />

          <div className="two-col">
            <input
              type="date"
              value={form.date}
              onChange={(e) => update("date", e.target.value)}
            />
            <input
              type="time"
              value={form.time}
              onChange={(e) => update("time", e.target.value)}
            />
          </div>

          {errors.date && <small className="error">{errors.date}</small>}
          {errors.time && <small className="error">{errors.time}</small>}

          <select
            value={form.category}
            onChange={(e) => update("category", e.target.value)}
          >
            {categories.map((category) => (
              <option key={category}>{category}</option>
            ))}
          </select>

          <div className="task-actions">
            <button onClick={save}>Save</button>
            <button onClick={onCancel}>Cancel (Esc)</button>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className={`task-card ${status}`}>
      <div className="status-bar" />

      <div className="task-main">
        <div className="check-circle">
          {status === "overdue" ? "!" : "✓"}
        </div>

        <div className="task-content">
          <div className="task-top">
            <h3>{task.title}</h3>
            <span className={`status-pill ${status}`}>
              {status === "overdue"
                ? "Overdue"
                : status === "today"
                  ? "Today"
                  : "Upcoming"}
            </span>
          </div>

          {task.description && <p>{task.description}</p>}

          <div className="task-meta">
            <span>◷ {task.date} · {task.time}</span>
            <span className="category-pill">{task.category}</span>
          </div>
        </div>
      </div>

      <div className="task-actions">
        <button onClick={onEdit}>Edit</button>
        <button onClick={onDelete}>Delete</button>
      </div>
    </article>
  );
}
