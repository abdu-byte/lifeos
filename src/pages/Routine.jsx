import React, { useState } from "react";
import { useLifeOS } from "../store/LifeOSContext";
import TaskCard from "../components/TaskCard";
import TaskModal from "../components/TaskModal";
import Card from "../components/Card";
import { IconPlus } from "../components/Icons";

export default function Routine() {
  const { tasks, addTask, updateTask, reorderTasks } = useLifeOS();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const move = (index, dir) => {
    const ids = tasks.map((t) => t.id);
    const target = index + dir;
    if (target < 0 || target >= ids.length) return;
    [ids[index], ids[target]] = [ids[target], ids[index]];
    reorderTasks(ids);
  };

  const openAdd = () => {
    setEditing(null);
    setModalOpen(true);
  };
  const openEdit = (task) => {
    setEditing(task);
    setModalOpen(true);
  };
  const save = (data) => {
    if (editing) updateTask(editing.id, data);
    else addTask(data);
  };

  return (
    <div className="space-y-5 pb-10">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-xl font-semibold text-ink">Today's Routine</h2>
          <p className="text-ink-faint text-sm mt-0.5">Every task counts down automatically and saves itself the instant it finishes.</p>
        </div>
        <button onClick={openAdd} className="flex items-center gap-1.5 bg-brand-gradient text-white text-sm font-medium px-4 py-2.5 rounded-xl focus-ring hover:opacity-90 shrink-0">
          <IconPlus className="w-4 h-4" /> Add Task
        </button>
      </div>

      {tasks.length === 0 ? (
        <Card className="text-center py-12">
          <p className="text-ink-muted">No tasks yet. Add your first task to start your routine.</p>
        </Card>
      ) : (
        <div className="space-y-4">
          {tasks.map((task, i) => (
            <TaskCard key={task.id} task={task} index={i} total={tasks.length} onEdit={openEdit} onMove={move} />
          ))}
        </div>
      )}

      <TaskModal open={modalOpen} onClose={() => setModalOpen(false)} onSave={save} initial={editing} />
    </div>
  );
}
