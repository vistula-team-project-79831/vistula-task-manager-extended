let config = null;
let editingId = null;
let categories = [];

const $ = (id) => document.getElementById(id);
const form = $('task-form');
const titleInput = $('task-title');
const descriptionInput = $('task-description');
const categorySelect = $('task-category');
const submitButton = $('task-submit');
const cancelButton = $('task-cancel');
const formHeading = $('form-heading');
const taskList = $('task-list');
const statusMessage = $('status-message');
const categoryForm = $('category-form');
const categoryNameInput = $('category-name');
const categoryList = $('category-list');
const filterCategory = $('filter-category');
const filterStatus = $('filter-status');

function showStatus(text, isError = false) {
  statusMessage.textContent = text;
  statusMessage.className = isError ? 'error' : 'success';
}

// Generic call to the Supabase REST API: api('GET', 'tasks', '?select=*')
async function api(method, table, query = '', body = null) {
  const options = {
    method,
    headers: {
      apikey: config.supabasePublishableKey,
      Authorization: `Bearer ${config.supabasePublishableKey}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation'
    }
  };
  if (body) options.body = JSON.stringify(body);

  const response = await fetch(`${config.supabaseUrl}/rest/v1/${table}${query}`, options);
  if (!response.ok) {
    let details = response.statusText;
    try {
      const err = await response.json();
      details = err.message || details;
    } catch (e) {}
    throw new Error(`${method} /${table} failed (${response.status}): ${details}`);
  }
  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

/* ---------- Categories ---------- */

async function loadCategories() {
  // GET /categories?select=*
  categories = await api('GET', 'categories', '?select=*&order=id.asc');
  renderCategories();
}

function renderCategories() {
  categoryList.innerHTML = '';
  categories.forEach(c => {
    const li = document.createElement('li');
    li.textContent = c.name;
    categoryList.appendChild(li);
  });

  const keepTask = categorySelect.value;
  const keepFilter = filterCategory.value;

  categorySelect.innerHTML = '';
  filterCategory.innerHTML = '<option value="all">All categories</option>';
  categories.forEach(c => {
    categorySelect.add(new Option(c.name, c.id));
    filterCategory.add(new Option(c.name, c.id));
  });

  if (keepTask && categories.some(c => String(c.id) === keepTask)) categorySelect.value = keepTask;
  if (keepFilter && [...filterCategory.options].some(o => o.value === keepFilter)) filterCategory.value = keepFilter;
}

categoryForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const name = categoryNameInput.value.trim();
  if (!name) {
    showStatus('Category name is required.', true);
    return;
  }
  try {
    // POST /categories
    await api('POST', 'categories', '', { name });
    categoryForm.reset();
    showStatus(`Category "${name}" added.`);
    await loadCategories();
  } catch (error) {
    showStatus(`Could not add category: ${error.message}`, true);
  }
});

/* ---------- Tasks ---------- */

function buildTaskQuery() {
  // GET /tasks?select=*,categories(name) plus optional filters
  let query = '?select=*,categories(name)&order=id.asc';
  if (filterCategory.value !== 'all') query += `&category_id=eq.${filterCategory.value}`;
  if (filterStatus.value !== 'all') query += `&completed=eq.${filterStatus.value}`;
  return query;
}

let loadCounter = 0;

async function loadTasks() {
  const requestId = ++loadCounter;
  try {
    const tasks = await api('GET', 'tasks', buildTaskQuery());
    if (requestId !== loadCounter) return; // a newer request was started – ignore this one
    renderTasks(tasks);
  } catch (error) {
    showStatus(`Could not load tasks: ${error.message}`, true);
  }
}

function renderTasks(tasks) {
  taskList.innerHTML = '';
  if (tasks.length === 0) {
    taskList.innerHTML = '<p class="empty">No tasks match the selected filters.</p>';
    return;
  }

  tasks.forEach(task => {
    const item = document.createElement('div');
    item.className = 'task-item' + (task.completed ? ' completed' : '');
    item.dataset.id = task.id;

    const header = document.createElement('div');
    header.className = 'task-header';

    const title = document.createElement('h3');
    title.className = 'task-title';
    title.textContent = task.title;

    const badge = document.createElement('span');
    badge.className = 'task-category';
    badge.textContent = task.categories ? task.categories.name : 'No category';

    header.append(title, badge);

    const description = document.createElement('p');
    description.className = 'task-description';
    description.textContent = task.description || '';

    const status = document.createElement('span');
    status.className = 'task-status';
    status.textContent = task.completed ? 'Completed' : 'Not completed';

    // Quick category change directly on the task
    const moveSelect = document.createElement('select');
    moveSelect.className = 'task-move';
    moveSelect.title = 'Change category';
    categories.forEach(c => moveSelect.add(new Option(c.name, c.id)));
    if (task.category_id === null) moveSelect.add(new Option('No category', ''), 0);
    moveSelect.value = task.category_id ?? '';
    moveSelect.addEventListener('change', () => changeCategory(task.id, moveSelect.value));

    const toggleBtn = document.createElement('button');
    toggleBtn.className = 'toggle-task';
    toggleBtn.textContent = task.completed ? 'Mark incomplete' : 'Mark complete';
    toggleBtn.addEventListener('click', () => toggleTask(task));

    const editBtn = document.createElement('button');
    editBtn.className = 'edit-task';
    editBtn.textContent = 'Edit';
    editBtn.addEventListener('click', () => startEdit(task));

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'delete-task';
    deleteBtn.textContent = 'Delete';
    deleteBtn.addEventListener('click', () => deleteTask(task.id));

    const actions = document.createElement('div');
    actions.className = 'task-actions';
    actions.append(moveSelect, toggleBtn, editBtn, deleteBtn);

    item.append(header, description, status, actions);
    taskList.appendChild(item);
  });
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const title = titleInput.value.trim();
  const description = descriptionInput.value.trim();
  const category_id = categorySelect.value ? Number(categorySelect.value) : null;

  if (!title) {
    showStatus('Task title is required.', true);
    return;
  }

  try {
    if (editingId === null) {
      await api('POST', 'tasks', '', { title, description, completed: false, category_id });
      showStatus('Task added.');
    } else {
      // PATCH /tasks?id=eq.{id}
      await api('PATCH', 'tasks', `?id=eq.${editingId}`, { title, description, category_id });
      showStatus('Task updated.');
    }
    resetForm();
    await loadTasks();
  } catch (error) {
    showStatus(`Could not save task: ${error.message}`, true);
  }
});

function startEdit(task) {
  editingId = task.id;
  titleInput.value = task.title;
  descriptionInput.value = task.description || '';
  if (task.category_id !== null) categorySelect.value = task.category_id;
  formHeading.textContent = 'Edit task';
  submitButton.textContent = 'Save changes';
  cancelButton.hidden = false;
  titleInput.focus();
}

function resetForm() {
  editingId = null;
  form.reset();
  formHeading.textContent = 'New task';
  submitButton.textContent = 'Add task';
  cancelButton.hidden = true;
}

cancelButton.addEventListener('click', resetForm);

async function changeCategory(id, categoryId) {
  try {
    await api('PATCH', 'tasks', `?id=eq.${id}`, { category_id: categoryId ? Number(categoryId) : null });
    showStatus('Category changed.');
    await loadTasks();
  } catch (error) {
    showStatus(`Could not change category: ${error.message}`, true);
  }
}

async function toggleTask(task) {
  try {
    await api('PATCH', 'tasks', `?id=eq.${task.id}`, { completed: !task.completed });
    showStatus('Task status changed.');
    await loadTasks();
  } catch (error) {
    showStatus(`Could not change status: ${error.message}`, true);
  }
}

async function deleteTask(id) {
  if (!confirm('Delete this task?')) return;
  try {
    await api('DELETE', 'tasks', `?id=eq.${id}`);
    if (editingId === id) resetForm();
    showStatus('Task deleted.');
    await loadTasks();
  } catch (error) {
    showStatus(`Could not delete task: ${error.message}`, true);
  }
}

filterCategory.addEventListener('change', loadTasks);
filterStatus.addEventListener('change', loadTasks);

async function init() {
  try {
    const response = await fetch('config.json');
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    config = await response.json();
  } catch (error) {
    showStatus(`Could not load config.json: ${error.message}`, true);
    return;
  }
  try {
    await loadCategories();
  } catch (error) {
    showStatus(`Could not load categories: ${error.message}`, true);
  }
  await loadTasks();
}

init();
