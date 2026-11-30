<script lang="ts">
  import './style.css';

  type Task = {
    id: number;
    title: string;
    completed: boolean;
  };

  type Filter = 'all' | 'todo' | 'done';

  let tasks: Task[] = $state([
    { id: 1, title: 'Préparer le café', completed: true },
    { id: 2, title: 'Lire les notes du projet', completed: false },
    { id: 3, title: 'Répondre aux messages', completed: false },
    { id: 4, title: 'Faire une pause', completed: true },
    { id: 5, title: 'Mettre à jour la documentation', completed: false },
    { id: 6, title: 'Vérifier les retours', completed: false },
    { id: 7, title: 'Ranger le bureau', completed: true },
    { id: 8, title: 'Planifier la semaine', completed: false },
    { id: 9, title: 'Envoyer le compte rendu', completed: false },
    { id: 10, title: 'Fermer les tâches terminées', completed: true }
  ]);
  let filter: Filter = $state('all');
  let newTask = $state('');

  const remainingCount = $derived(tasks.filter((task) => !task.completed).length);
  const visibleTasks = $derived(tasks.filter((task) => {
    if (filter === 'todo') return !task.completed;
    if (filter === 'done') return task.completed;
    return true;
  }));

  function addTask(event: SubmitEvent) {
    event.preventDefault();
    const title = newTask.trim();
    if (!title) return;

    tasks = [
      ...tasks,
      {
        id: Math.max(0, ...tasks.map((task) => task.id)) + 1,
        title,
        completed: false
      }
    ];
    newTask = '';
  }

  function toggleTask(id: number) {
    tasks = tasks.map((task) =>
      task.id === id ? { ...task, completed: !task.completed } : task
    );
  }
</script>

<svelte:head>
  <title>Mes tâches — SvelteKit</title>
</svelte:head>

<main class="app-shell">
  <header class="page-header">
    <p class="eyebrow">POC · SVELTEKIT</p>
    <h1>Mes tâches</h1>
    <p class="subtitle">Une petite liste pour organiser la journée.</p>
  </header>

  <section class="task-panel" aria-labelledby="task-list-title">
    <form class="add-form" onsubmit={addTask}>
      <label class="visually-hidden" for="new-task">Nouvelle tâche</label>
      <input
        id="new-task"
        type="text"
        bind:value={newTask}
        placeholder="Ajouter une tâche…"
        maxlength="120"
      />
      <button type="submit" disabled={!newTask.trim()}>Ajouter</button>
    </form>

    <div class="list-heading">
      <h2 id="task-list-title">Aujourd'hui</h2>
      <span class="task-count" aria-live="polite">{remainingCount} à faire</span>
    </div>

    <div class="filters" role="group" aria-label="Filtrer les tâches">
      <button
        type="button"
        class="filter"
        class:active={filter === 'all'}
        aria-pressed={filter === 'all'}
        onclick={() => filter = 'all'}
      >Toutes</button>
      <button
        type="button"
        class="filter"
        class:active={filter === 'todo'}
        aria-pressed={filter === 'todo'}
        onclick={() => filter = 'todo'}
      >À faire</button>
      <button
        type="button"
        class="filter"
        class:active={filter === 'done'}
        aria-pressed={filter === 'done'}
        onclick={() => filter = 'done'}
      >Terminées</button>
    </div>

    <ul class="task-list">
      {#each visibleTasks as task (task.id)}
        <li class="task" class:completed={task.completed}>
          <label class="task-label">
            <input
              type="checkbox"
              checked={task.completed}
              onchange={() => toggleTask(task.id)}
            />
            <span class="checkbox-mark" aria-hidden="true"></span>
            <span class="task-title">{task.title}</span>
          </label>
        </li>
      {/each}
    </ul>
  </section>

  <footer class="page-footer">
    <span>{tasks.length} tâches</span>
    <span>Les changements restent dans cette page.</span>
  </footer>
</main>
