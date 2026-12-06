# Vistula Task Manager Extended

An extended Task Manager built with plain HTML, CSS and JavaScript, using **Supabase** (PostgreSQL + REST API) as the database and hosted on **GitHub Pages**. Compared to the first version it adds **task categories** (a one-to-many relationship), filtering and a statistics page.

**Student ID:** 79831

## Links

- Live application: https://vistula-team-project-79831.github.io/vistula-task-manager-extended/
- Statistics page: https://vistula-team-project-79831.github.io/vistula-task-manager-extended/statistics.html
- Application info (JSON): https://vistula-team-project-79831.github.io/vistula-task-manager-extended/info.json
- Repository: https://github.com/vistula-team-project-79831/vistula-task-manager-extended

## Features

- Display, create, edit and delete tasks
- Mark tasks as completed / incomplete
- Display and create categories
- Assign a category when creating a task, change it while editing or directly from the task list
- Category name shown next to every task
- Filter by category and/or completion status (e.g. only incomplete *University* tasks)
- All data stored in Supabase, so it is still there after a page refresh

## Database structure

A separate Supabase project is used, so the database from Practical Assignment 1 is unchanged. The full SQL is in [`database.sql`](database.sql).

**categories**

| Column | Type | Notes |
|--------|------|-------|
| `id` | BIGINT | Primary key, generated automatically (identity) |
| `name` | TEXT | Required (`NOT NULL`) |

**tasks**

| Column | Type | Notes |
|--------|------|-------|
| `id` | BIGINT | Primary key, generated automatically (identity) |
| `title` | TEXT | Required (`NOT NULL`) |
| `description` | TEXT | Optional |
| `completed` | BOOLEAN | Default `false` |
| `category_id` | BIGINT | Foreign key → `categories.id` |

## Relationship between tasks and categories

`categories` → `tasks` is a **one-to-many** relationship:

- each task belongs to one category (`tasks.category_id` holds the category's `id`);
- each category can contain many tasks.

The foreign key `tasks.category_id REFERENCES categories(id)` makes sure a task can only point to a category that exists. Because of this foreign key, the Supabase REST API (PostgREST) can embed related data, so `select=*,categories(name)` returns every task together with its category name in a single request.

## Row Level Security

RLS is enabled on both tables. The public (`anon`) role may read both tables, create categories, and create, update and delete tasks; empty names and titles are rejected by the policies. Only the public publishable key is stored in `config.json`. No secret key, service role key or database password is published.

## Example REST API requests

Base URL: `https://yopfdmivetmphaxmbxre.supabase.co/rest/v1`
Headers: `apikey: <publishable key>` and `Authorization: Bearer <publishable key>`

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/categories?select=*` | Retrieve all categories |
| POST | `/categories` | Create a category |
| GET | `/tasks?select=*,categories(name)` | Retrieve tasks together with category names |
| GET | `/tasks?category_id=eq.1` | Retrieve tasks from category 1 (University) |
| GET | `/tasks?completed=eq.false` | Retrieve incomplete tasks |
| GET | `/tasks?select=*,categories(name)&category_id=eq.1&completed=eq.false` | Incomplete University tasks |
| PATCH | `/tasks?id=eq.1` | Update task 1, including its category |
| DELETE | `/tasks?id=eq.1` | Delete task 1 |

Examples with `curl`:

```bash
KEY=sb_publishable_mVjqHcvOyGIJThEeQTgnUw_lLdFa9v2
URL=https://yopfdmivetmphaxmbxre.supabase.co/rest/v1

# all categories
curl "$URL/categories?select=*" -H "apikey: $KEY" -H "Authorization: Bearer $KEY"

# create a category
curl -X POST "$URL/categories" -H "apikey: $KEY" -H "Authorization: Bearer $KEY" \
  -H "Content-Type: application/json" -H "Prefer: return=representation" \
  -d '{"name": "Hobby"}'

# tasks with category names
curl "$URL/tasks?select=*,categories(name)" -H "apikey: $KEY" -H "Authorization: Bearer $KEY"

# move task 1 to category 2 (Work)
curl -X PATCH "$URL/tasks?id=eq.1" -H "apikey: $KEY" -H "Authorization: Bearer $KEY" \
  -H "Content-Type: application/json" -d '{"category_id": 2}'
```

## Project files

| File | Purpose |
|------|---------|
| `index.html` | Main Task Manager page |
| `app.js` | Application logic (tasks, categories, filters via the Supabase REST API) |
| `style.css` | Styling |
| `config.json` | Public Supabase configuration |
| `info.json` | Application information (`studentId`, `applicationName`, `version`) |
| `statistics.html` | Statistics page, added by my partner through a Pull Request |
| `database.sql` | SQL that creates the tables, the relationship, RLS policies and sample data |

## Team collaboration (Pull Requests)

- My partner's Pull Request to this repository (statistics page, merged): https://github.com/vistula-team-project-79831/vistula-task-manager-extended/pull/1
- My Pull Request to my partner's repository (statistics page, merged): https://github.com/vistula-team-project-79836/vistula-task-manager-extended/pull/1
