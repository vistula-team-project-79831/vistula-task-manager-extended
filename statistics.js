// Statistics page - all numbers are calculated from the data in Supabase,
// nothing is hardcoded. Made by student 79836.

const refreshButton = document.getElementById("refresh-button");
const statsStatus = document.getElementById("stats-status");

// read Supabase URL and public key from config.json
async function loadConfig() {
  const response = await fetch("config.json");
  if (!response.ok) {
    throw new Error("Could not load config.json");
  }
  return await response.json();
}

// GET request to the Supabase REST API
async function getData(config, path) {
  const response = await fetch(config.supabaseUrl + "/rest/v1/" + path, {
    headers: {
      "apikey": config.supabasePublishableKey,
      "Authorization": "Bearer " + config.supabasePublishableKey
    }
  });
  if (!response.ok) {
    throw new Error("Request failed with status " + response.status);
  }
  return await response.json();
}

function showStatistics(tasks, categories) {
  const total = tasks.length;

  let completed = 0;
  for (const task of tasks) {
    if (task.completed) {
      completed++;
    }
  }
  const incomplete = total - completed;

  // if there are no tasks we can not divide by 0
  let percent = 0;
  if (total > 0) {
    percent = Math.round((completed / total) * 100);
  }

  document.getElementById("total-tasks").textContent = total;
  document.getElementById("completed-tasks").textContent = completed;
  document.getElementById("incomplete-tasks").textContent = incomplete;
  document.getElementById("completed-percent").textContent = percent + "%";

  // count tasks for every category (also categories with 0 tasks)
  const categoryTable = document.getElementById("category-stats");
  categoryTable.innerHTML = "";

  for (const category of categories) {
    let count = 0;
    for (const task of tasks) {
      if (task.category_id === category.id) {
        count++;
      }
    }
    addRow(categoryTable, category.name, count);
  }

  // tasks without category (category_id is empty)
  let withoutCategory = 0;
  for (const task of tasks) {
    if (task.category_id === null) {
      withoutCategory++;
    }
  }
  if (withoutCategory > 0) {
    addRow(categoryTable, "No category", withoutCategory);
  }
}

function addRow(table, name, count) {
  const row = document.createElement("tr");
  const nameCell = document.createElement("td");
  const countCell = document.createElement("td");
  nameCell.textContent = name;
  countCell.textContent = count;
  row.append(nameCell, countCell);
  table.appendChild(row);
}

async function refreshStatistics() {
  refreshButton.disabled = true;
  statsStatus.textContent = "Loading...";
  statsStatus.className = "";

  try {
    const config = await loadConfig();
    const tasks = await getData(config, "tasks?select=id,completed,category_id");
    const categories = await getData(config, "categories?select=*&order=id.asc");
    showStatistics(tasks, categories);
    statsStatus.textContent = "Updated at " + new Date().toLocaleTimeString();
    statsStatus.className = "success";
  } catch (error) {
    statsStatus.textContent = "Error: " + error.message;
    statsStatus.className = "error";
  }

  refreshButton.disabled = false;
}

refreshButton.addEventListener("click", refreshStatistics);

// load statistics when the page opens
refreshStatistics();
