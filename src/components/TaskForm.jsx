import { useEffect, useRef, useState } from "react";

const categories = ["Work", "Personal", "Study", "Other"];
const emptyTask = {
  title: "",
  description: "",
  date: "",
  time: "",
  category: "Work"
};

function validate(task) {
  const errors = {};

  if (!task.title.trim()) errors.title = "A task title is required.";
  if (!task.date) errors.date = "Choose a date.";
  if (!task.time) errors.time = "Choose a time.";

  if (
    task.date &&
    task.time &&
    new Date(`${task.date}T${task.time}`) <= new Date()
  ) {
    errors.date = "The date and time must be in the future.";
  }

  return errors;
}

export default function TaskForm({ onAdd }) {
  const [form, setForm] = useState(emptyTask);
  const [errors, setErrors] = useState({});
  const titleInput = useRef(null);

  function update(name, value) {
    const next = { ...form, [name]: value };
    setForm(next);
    setErrors(validate(next));
  }

  function submit(event) {
    event.preventDefault();

    const nextErrors = validate(form);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length) {
      titleInput.current?.focus();
      return;
    }

    onAdd({ ...form });
    setForm(emptyTask);
    setErrors({});
    titleInput.current?.focus();
  }

  useEffect(() => {
    function handleKey(event) {
      if (
        event.key === "Enter" &&
        event.target.tagName !== "TEXTAREA" &&
        event.target.closest(".task-form")
      ) {
        submit(event);
      }
    }

    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  });

  return (
    <aside className="task-form card">
      <div className="card-heading">
        <h2>New task</h2>
      </div>

      <form onSubmit={submit} noValidate>
        <label>
          Title
          <input
            ref={titleInput}
            value={form.title}
            onChange={(e) => update("title", e.target.value)}
            placeholder="What needs to be done?"
          />
          {errors.title && <small className="error">{errors.title}</small>}
        </label>

        <label>
          Description
          <textarea
            value={form.description}
            onChange={(e) => update("description", e.target.value)}
            placeholder="Add a little context..."
            rows="3"
          />
        </label>

        <div className="two-col">
          <label>
            Date
            <input
              type="date"
              value={form.date}
              onChange={(e) => update("date", e.target.value)}
            />
            {errors.date && <small className="error">{errors.date}</small>}
          </label>

          <label>
            Time
            <input
              type="time"
              value={form.time}
              onChange={(e) => update("time", e.target.value)}
            />
            {errors.time && <small className="error">{errors.time}</small>}
          </label>
        </div>

        <label>
          Category
          <select
            value={form.category}
            onChange={(e) => update("category", e.target.value)}
          >
            {categories.map((category) => (
              <option key={category}>{category}</option>
            ))}
          </select>
        </label>

        <button className="primary-btn full" type="submit">
          Add task →
        </button>

        <p className="form-hint">Press Enter to add the task</p>
      </form>
    </aside>
  );
}
