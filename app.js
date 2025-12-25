const STORAGE_KEY = "codexproj_first_todos_v1";

const DEFAULT_TODOS = [
  buildTodo("Set three priorities for today", "High", -1000 * 60 * 60),
  buildTodo("Sketch the next feature in 15 minutes", "Medium", -1000 * 60 * 30),
  buildTodo("Close one open loop before lunch", "Low", -1000 * 60 * 5)
];

const state = {
  todos: loadTodos() || DEFAULT_TODOS,
  filter: "all",
  editingId: null
};

const form = document.getElementById("todo-form");
const input = document.getElementById("todo-input");
const prioritySelect = document.getElementById("priority-select");
const list = document.getElementById("todo-list");
const emptyState = document.getElementById("empty-state");
const clearCompletedButton = document.getElementById("clear-completed");
const filterButtons = Array.from(document.querySelectorAll(".filter-button"));
const countTotal = document.getElementById("count-total");
const countActive = document.getElementById("count-active");
const countDone = document.getElementById("count-done");
const progressBar = document.getElementById("progress-bar");
const progressLabel = document.getElementById("progress-label");

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = input.value.trim();
  if (!text) {
    return;
  }
  addTodo(text, prioritySelect.value);
  input.value = "";
  input.focus();
});

clearCompletedButton.addEventListener("click", () => {
  state.todos = state.todos.filter((todo) => !todo.done);
  state.editingId = null;
  saveTodos();
  render();
});

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    setFilter(button.dataset.filter || "all");
  });
});

render();

function buildTodo(text, priority, offsetMs = 0) {
  return {
    id: createId(),
    text,
    priority,
    done: false,
    createdAt: new Date(Date.now() + offsetMs).toISOString()
  };
}

function createId() {
  return `t_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function loadTodos() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return null;
    }
    return parsed;
  } catch (error) {
    return null;
  }
}

function saveTodos() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.todos));
  } catch (error) {
    // Storage might be unavailable, but the UI should still work.
  }
}

function setFilter(filter) {
  state.filter = filter;
  render();
}

function addTodo(text, priority) {
  const todo = buildTodo(text, priority);
  state.todos.unshift(todo);
  saveTodos();
  render();
}

function updateTodo(id, updates) {
  state.todos = state.todos.map((todo) =>
    todo.id === id ? { ...todo, ...updates } : todo
  );
}

function deleteTodo(id) {
  state.todos = state.todos.filter((todo) => todo.id !== id);
  if (state.editingId === id) {
    state.editingId = null;
  }
  saveTodos();
  render();
}

function toggleTodo(id) {
  state.todos = state.todos.map((todo) =>
    todo.id === id ? { ...todo, done: !todo.done } : todo
  );
  saveTodos();
  render();
}

function startEditing(id) {
  state.editingId = id;
  render();
}

function cancelEditing() {
  state.editingId = null;
  render();
}

function saveEditing(id, value) {
  const trimmed = value.trim();
  if (!trimmed) {
    return;
  }
  updateTodo(id, { text: trimmed });
  state.editingId = null;
  saveTodos();
  render();
}

function getFilteredTodos() {
  if (state.filter === "active") {
    return state.todos.filter((todo) => !todo.done);
  }
  if (state.filter === "done") {
    return state.todos.filter((todo) => todo.done);
  }
  return state.todos;
}

function render() {
  list.innerHTML = "";
  const filtered = getFilteredTodos();

  if (filtered.length === 0) {
    emptyState.style.display = "block";
    emptyState.textContent =
      state.todos.length === 0
        ? "No tasks yet. Add one above."
        : "No tasks match this filter.";
  } else {
    emptyState.style.display = "none";
  }

  filtered.forEach((todo) => {
    list.appendChild(renderTodoItem(todo));
  });

  updateStats();
  updateFilterButtons();

  if (state.editingId) {
    const activeInput = list.querySelector(`input[data-editing-id="${state.editingId}"]`);
    if (activeInput) {
      activeInput.focus();
      activeInput.setSelectionRange(activeInput.value.length, activeInput.value.length);
    }
  }
}

function renderTodoItem(todo) {
  const li = document.createElement("li");
  li.className = "todo-item";
  if (todo.done) {
    li.classList.add("done");
  }
  if (state.editingId === todo.id) {
    li.classList.add("editing");
  }

  const toggle = document.createElement("button");
  toggle.className = "toggle";
  toggle.type = "button";
  toggle.setAttribute(
    "aria-label",
    todo.done ? "Mark task as active" : "Mark task as done"
  );
  toggle.addEventListener("click", () => toggleTodo(todo.id));

  const content = document.createElement("div");
  content.className = "todo-content";

  if (state.editingId === todo.id) {
    const editInput = document.createElement("input");
    editInput.className = "edit-input";
    editInput.value = todo.text;
    editInput.dataset.editingId = todo.id;
    editInput.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        saveEditing(todo.id, editInput.value);
      }
      if (event.key === "Escape") {
        event.preventDefault();
        cancelEditing();
      }
    });
    content.appendChild(editInput);
  } else {
    const text = document.createElement("span");
    text.className = "todo-text";
    text.textContent = todo.text;
    content.appendChild(text);
  }

  const meta = document.createElement("div");
  meta.className = "todo-meta";

  const badge = document.createElement("span");
  badge.className = `badge badge-${todo.priority.toLowerCase()}`;
  badge.textContent = todo.priority;
  meta.appendChild(badge);

  const dateLabel = document.createElement("span");
  dateLabel.textContent = `Added ${formatDate(todo.createdAt)}`;
  meta.appendChild(dateLabel);

  content.appendChild(meta);

  const actions = document.createElement("div");
  actions.className = "todo-actions";

  if (state.editingId === todo.id) {
    const saveButton = document.createElement("button");
    saveButton.className = "action-button";
    saveButton.type = "button";
    saveButton.textContent = "Save";
    saveButton.addEventListener("click", () => saveEditing(todo.id, getEditValue(todo.id)));

    const cancelButton = document.createElement("button");
    cancelButton.className = "action-button";
    cancelButton.type = "button";
    cancelButton.textContent = "Cancel";
    cancelButton.addEventListener("click", () => cancelEditing());

    actions.append(saveButton, cancelButton);
  } else {
    const editButton = document.createElement("button");
    editButton.className = "action-button";
    editButton.type = "button";
    editButton.textContent = "Edit";
    editButton.addEventListener("click", () => startEditing(todo.id));

    const deleteButton = document.createElement("button");
    deleteButton.className = "action-button danger";
    deleteButton.type = "button";
    deleteButton.textContent = "Delete";
    deleteButton.addEventListener("click", () => deleteTodo(todo.id));

    actions.append(editButton, deleteButton);
  }

  li.append(toggle, content, actions);
  return li;
}

function getEditValue(id) {
  const input = list.querySelector(`input[data-editing-id="${id}"]`);
  return input ? input.value : "";
}

function updateFilterButtons() {
  filterButtons.forEach((button) => {
    const isActive = button.dataset.filter === state.filter;
    button.classList.toggle("is-active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });
}

function updateStats() {
  const total = state.todos.length;
  const done = state.todos.filter((todo) => todo.done).length;
  const active = total - done;
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);

  countTotal.textContent = String(total);
  countActive.textContent = String(active);
  countDone.textContent = String(done);
  progressBar.style.width = `${percent}%`;
  progressLabel.textContent = `${percent} percent complete`;
}

function formatDate(isoString) {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric"
  });
}
