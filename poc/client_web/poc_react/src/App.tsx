import { useState, type FormEvent } from 'react';

type Task = {
  id: number;
  title: string;
  completed: boolean;
};

type Filter = 'all' | 'todo' | 'done';

const initialTasks: Task[] = [
  { id: 1, title: 'Préparer le café', completed: true },
  { id: 2, title: 'Lire les notes du projet', completed: false },
  { id: 3, title: 'Répondre aux messages', completed: false },
  { id: 4, title: 'Faire une pause', completed: true },
  { id: 5, title: 'Mettre à jour la documentation', completed: false },
  { id: 6, title: 'Vérifier les retours', completed: false },
  { id: 7, title: 'Ranger le bureau', completed: true },
  { id: 8, title: 'Planifier la semaine', completed: false },
  { id: 9, title: 'Envoyer le compte rendu', completed: false },
  { id: 10, title: 'Fermer les tâches terminées', completed: true },
];

const filters: { id: Filter; label: string }[] = [
  { id: 'all', label: 'Toutes' },
  { id: 'todo', label: 'À faire' },
  { id: 'done', label: 'Terminées' },
];

export default function App() {
  const [tasks, setTasks] = useState(initialTasks);
  const [filter, setFilter] = useState<Filter>('all');
  const [newTask, setNewTask] = useState('');
  const remainingCount = tasks.filter((task) => !task.completed).length;
  const visibleTasks = tasks.filter((task) => {
    if (filter === 'todo') return !task.completed;
    if (filter === 'done') return task.completed;
    return true;
  });

  function addTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = newTask.trim();
    if (!title) return;

    setTasks((currentTasks) => [
      ...currentTasks,
      {
        id: Math.max(0, ...currentTasks.map((task) => task.id)) + 1,
        title,
        completed: false,
      },
    ]);
    setNewTask('');
  }

  function toggleTask(id: number) {
    setTasks((currentTasks) =>
      currentTasks.map((task) =>
        task.id === id ? { ...task, completed: !task.completed } : task,
      ),
    );
  }

  return (
    <main className="app-shell">
      <header className="page-header">
        <p className="eyebrow">POC · REACT + TYPESCRIPT + VITE</p>
        <h1>Mes tâches</h1>
        <p className="subtitle">Une petite liste pour organiser la journée.</p>
      </header>

      <section className="task-panel" aria-labelledby="task-list-title">
        <form className="add-form" onSubmit={addTask}>
          <label className="visually-hidden" htmlFor="new-task">
            Nouvelle tâche
          </label>
          <input
            id="new-task"
            type="text"
            value={newTask}
            onChange={(event) => setNewTask(event.target.value)}
            placeholder="Ajouter une tâche…"
            maxLength={120}
          />
          <button type="submit" disabled={!newTask.trim()}>
            Ajouter
          </button>
        </form>

        <div className="list-heading">
          <h2 id="task-list-title">Aujourd'hui</h2>
          <span className="task-count" aria-live="polite">
            {remainingCount} à faire
          </span>
        </div>

        <div className="filters" role="group" aria-label="Filtrer les tâches">
          {filters.map((option) => (
            <button
              key={option.id}
              type="button"
              className={filter === option.id ? 'filter active' : 'filter'}
              aria-pressed={filter === option.id}
              onClick={() => setFilter(option.id)}
            >
              {option.label}
            </button>
          ))}
        </div>

        <ul className="task-list">
          {visibleTasks.map((task) => (
            <li className={task.completed ? 'task completed' : 'task'} key={task.id}>
              <label className="task-label">
                <input
                  type="checkbox"
                  checked={task.completed}
                  onChange={() => toggleTask(task.id)}
                />
                <span className="checkbox-mark" aria-hidden="true" />
                <span className="task-title">{task.title}</span>
              </label>
            </li>
          ))}
        </ul>
      </section>

      <footer className="page-footer">
        <span>{tasks.length} tâches</span>
        <span>Les changements restent dans cette page.</span>
      </footer>
    </main>
  );
}
