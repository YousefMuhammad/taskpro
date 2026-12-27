import { useState } from "react";
import TaskCard from "./TaskCard.jsx";

function Empty() {
  return (
    <div className="empty">
      <div className="empty-icon">✓</div>
      <h3>No tasks here</h3>
      <p>Add a task or choose another category.</p>
    </div>
  );
}

export default function TaskList({ tasks, onEdit, onDelete }) {
  const [editingId, setEditingId] = useState(null);

  if (!tasks.length) return <Empty />;

  return (
    <div className="task-list">
      {tasks.map((task) => (
        <TaskCard
          key={task.id}
          task={task}
          editing={editingId === task.id}
          onEdit={() => setEditingId(task.id)}
          onCancel={() => setEditingId(null)}
          onSave={(updated) => {
            onEdit(updated);
            setEditingId(null);
          }}
          onDelete={() => onDelete(task.id)}
        />
      ))}
    </div>
  );
}
