use leptos::prelude::*;

#[derive(Clone, Copy, PartialEq)]
enum Filter {
    All,
    Todo,
    Done,
}

#[derive(Clone)]
struct Task {
    id: usize,
    title: String,
    completed: bool,
}

fn initial_tasks() -> Vec<Task> {
    vec![
        Task {
            id: 1,
            title: "Préparer le café".into(),
            completed: true,
        },
        Task {
            id: 2,
            title: "Lire les notes du projet".into(),
            completed: false,
        },
        Task {
            id: 3,
            title: "Répondre aux messages".into(),
            completed: false,
        },
        Task {
            id: 4,
            title: "Faire une pause".into(),
            completed: true,
        },
        Task {
            id: 5,
            title: "Mettre à jour la documentation".into(),
            completed: false,
        },
        Task {
            id: 6,
            title: "Vérifier les retours".into(),
            completed: false,
        },
        Task {
            id: 7,
            title: "Ranger le bureau".into(),
            completed: true,
        },
        Task {
            id: 8,
            title: "Planifier la semaine".into(),
            completed: false,
        },
        Task {
            id: 9,
            title: "Envoyer le compte rendu".into(),
            completed: false,
        },
        Task {
            id: 10,
            title: "Fermer les tâches terminées".into(),
            completed: true,
        },
    ]
}

#[component]
fn App() -> impl IntoView {
    let (tasks, set_tasks) = signal(initial_tasks());
    let (filter, set_filter) = signal(Filter::All);
    let (new_task, set_new_task) = signal(String::new());

    let remaining_count = move || tasks.get().iter().filter(|task| !task.completed).count();
    let visible_tasks = move || {
        tasks
            .get()
            .into_iter()
            .filter(|task| match filter.get() {
                Filter::All => true,
                Filter::Todo => !task.completed,
                Filter::Done => task.completed,
            })
            .collect::<Vec<_>>()
    };

    let add_task = move |event: leptos::ev::SubmitEvent| {
        event.prevent_default();
        let title = new_task.get_untracked().trim().to_owned();
        if title.is_empty() {
            return;
        }

        set_tasks.update(|current_tasks| {
            let id = current_tasks.iter().map(|task| task.id).max().unwrap_or(0) + 1;
            current_tasks.push(Task {
                id,
                title,
                completed: false,
            });
        });
        set_new_task.set(String::new());
    };

    let toggle_task = move |id: usize| {
        set_tasks.update(|current_tasks| {
            if let Some(task) = current_tasks.iter_mut().find(|task| task.id == id) {
                task.completed = !task.completed;
            }
        });
    };

    view! {
        <main class="app-shell">
            <header class="page-header">
                <p class="eyebrow">"POC · RUST + LEPTOS"</p>
                <h1>"Mes tâches"</h1>
                <p class="subtitle">"Une petite liste pour organiser la journée."</p>
            </header>

            <section class="task-panel" aria-labelledby="task-list-title">
                <form class="add-form" on:submit=add_task>
                    <label class="visually-hidden" for="new-task">"Nouvelle tâche"</label>
                    <input
                        id="new-task"
                        type="text"
                        prop:value=move || new_task.get()
                        placeholder="Ajouter une tâche…"
                        maxlength="120"
                        on:input=move |event| set_new_task.set(event_target_value(&event))
                    />
                    <button type="submit" disabled=move || new_task.get().trim().is_empty()>
                        "Ajouter"
                    </button>
                </form>

                <div class="list-heading">
                    <h2 id="task-list-title">"Aujourd'hui"</h2>
                    <span class="task-count" aria-live="polite">
                        {move || format!("{} à faire", remaining_count())}
                    </span>
                </div>

                <div class="filters" role="group" aria-label="Filtrer les tâches">
                    <button
                        class="filter"
                        type="button"
                        class:active=move || filter.get() == Filter::All
                        aria-pressed=move || (filter.get() == Filter::All).to_string()
                        on:click=move |_| set_filter.set(Filter::All)
                    >
                        "Toutes"
                    </button>
                    <button
                        class="filter"
                        type="button"
                        class:active=move || filter.get() == Filter::Todo
                        aria-pressed=move || (filter.get() == Filter::Todo).to_string()
                        on:click=move |_| set_filter.set(Filter::Todo)
                    >
                        "À faire"
                    </button>
                    <button
                        class="filter"
                        type="button"
                        class:active=move || filter.get() == Filter::Done
                        aria-pressed=move || (filter.get() == Filter::Done).to_string()
                        on:click=move |_| set_filter.set(Filter::Done)
                    >
                        "Terminées"
                    </button>
                </div>

                <ul class="task-list">
                    <For
                        each=visible_tasks
                        key=|task| task.id
                        children=move |task| {
                            let id = task.id;
                            let completed = task.completed;
                            let title = task.title.clone();
                            view! {
                                <li class=if completed { "task completed" } else { "task" }>
                                    <label class="task-label">
                                        <input
                                            type="checkbox"
                                            checked=completed
                                            on:change=move |_| toggle_task(id)
                                        />
                                        <span class="checkbox-mark" aria-hidden="true"></span>
                                        <span class="task-title">{title}</span>
                                    </label>
                                </li>
                            }
                        }
                    />
                </ul>
            </section>

            <footer class="page-footer">
                <span>{move || format!("{} tâches", tasks.get().len())}</span>
                <span>"Les changements restent dans cette page."</span>
            </footer>
        </main>
    }
}

fn main() {
    mount_to_body(App);
}
