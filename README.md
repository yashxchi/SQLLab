# SQLLab — YASHXCHI

A static, mobile-friendly SQL playground for students. It deploys directly to GitHub Pages and needs no backend, API key, account system, or server process.

## Important engine disclosure

GitHub Pages only serves static files. It cannot host a MySQL Server process, and browsers cannot run a complete MySQL Server instance. SQLLab therefore runs **SQLite 3 compiled to WebAssembly (sql.js)** inside the student's browser, with a small compatibility layer for common MySQL teaching syntax.

This is a real SQL database engine, not mocked query results. However, it is **not MySQL Server** and does not provide full MySQL compatibility. Common practice topics work, including `SELECT`, `INSERT`, `UPDATE`, `DELETE`, `CREATE TABLE`, `ALTER TABLE ... ADD COLUMN`, joins, aggregates, subqueries, `UNION`, `GROUP BY`, `ORDER BY`, `LIMIT`, `SHOW TABLES`, `SHOW DATABASES`, `USE database_name`, `CREATE DATABASE`, `CREATE DATABASE IF NOT EXISTS`, `DROP DATABASE`, `DROP DATABASE IF EXISTS`, `CREATE SCHEMA` / `DROP SCHEMA` aliases, `DESCRIBE`, `SHOW COLUMNS`, `SHOW CREATE TABLE`, `AUTO_INCREMENT` in common integer-primary-key definitions, `IFNULL`, `CONCAT`, `NOW`, `CURDATE`, `DATABASE()`, and common `DATE_FORMAT` tokens. Some syntax is translated to equivalent SQLite operations.

Features such as stored procedures, triggers with MySQL-specific syntax, events, users/privileges, `GRANT`, `DELIMITER`, MySQL replication, server variables, `INFORMATION_SCHEMA` parity, full `ALTER TABLE` semantics, and every MySQL function/type are not supported. Do not use this to claim students are executing against an actual MySQL Server. If exact MySQL Server behavior is a hard requirement, a separately hosted MySQL backend is necessary.

## Features

- Monaco Editor via public CDN: SQL highlighting (registered locally to avoid a missing CDN SQL-contribution module), line numbers, indentation, autocomplete, Ctrl/Cmd + Enter. If Monaco cannot load, a built-in SQL text editor fallback keeps the workspace usable.
- Real SQLite WASM execution in the browser; no mock result generator.
- MySQL-learning compatibility for common classroom statements.
- Multiple independent virtual databases per browser profile.
- Database management commands: `CREATE DATABASE`, `SHOW DATABASES`, `USE`, `DROP DATABASE`, plus `CREATE SCHEMA` / `DROP SCHEMA` aliases.
- Database selector and one-click database creation in the explorer.
- Each database is separately persisted in IndexedDB; switching databases saves the previous database first.
- Preloaded `StudentDB` with `Employees`, `Departments`, and `Students` tables.
- Results grid, row numbers, row counts, timing, multi-result tabs, messages/errors, CSV export.
- IndexedDB persistence: changes remain in that browser on that device after reload.
- Reset active database (StudentDB restores the sample schema; other databases are cleared), responsive mobile layout, collapsible explorer, YASHXCHI watermark.
- No accounts, no analytics, no student query upload to a SQL backend.

## Deploy on GitHub Pages

1. Create a public GitHub repository, for example `sqllab`.
2. Upload all files and folders from this project to the repository root.
3. Push the files to the `main` branch (the included workflow also accepts `master`).
4. Open **Settings → Pages** in the repository.
5. Under **Build and deployment**, choose **GitHub Actions** as the source.
6. Open the **Actions** tab and wait for **Deploy SQLLab to GitHub Pages** to finish.
7. Your site will be available at `https://YOUR-USERNAME.github.io/REPOSITORY-NAME/`.

Every push to `main` or `master` automatically redeploys the website. No build step is needed because the site is plain static HTML/CSS/JavaScript.

## Run locally

Because browser storage and WebAssembly are best tested over HTTP, run a local static server from the project root:

```bash
python -m http.server 8080
```

Open `http://localhost:8080`.

## Database manager quick test

Run this sequence in the editor to verify multiple virtual databases:

```sql
CREATE DATABASE IF NOT EXISTS PracticeDB;
SHOW DATABASES;
USE PracticeDB;
CREATE TABLE Demo (id INT PRIMARY KEY AUTO_INCREMENT, name VARCHAR(50));
INSERT INTO Demo (name) VALUES ('Aarav'), ('Priya');
SELECT * FROM Demo;
SHOW TABLES;
USE StudentDB;
SHOW TABLES FROM PracticeDB;
DROP DATABASE PracticeDB;
```

`CREATE DATABASE` creates a separate browser-stored SQLite database file. It is not a MySQL server schema. `DROP DATABASE` removes that database from the current browser profile. The last remaining database cannot be dropped.

## Student data and privacy

Each browser profile gets its own local database stored in IndexedDB. Each named database is isolated from the other databases in that browser profile. Data does not synchronize between devices or browsers and can be cleared by the browser's site-data settings. Query execution happens on the student's device. The editor and database libraries are downloaded from public CDNs (cdnjs and jsDelivr), so an internet connection is required on first load. After browser caching, availability depends on the browser's cache policy.

## Project structure

```text
SQLLab-YASHXCHI/
├── .github/workflows/pages.yml
├── index.html
├── README.md
└── src/
    ├── app.js
    └── style.css
```

**Brand:** SQLLab · Built for students · YASHXCHI


## Mobile performance update

- Phones and touch devices use a lightweight native SQL textarea editor instead of downloading Monaco.
- A large persistent Run Query action is available at the bottom of the mobile editor.
- Enter inserts a newline; Ctrl+Enter runs a query when a physical keyboard is connected.
- Desktop continues to use Monaco, loaded only on desktop.
- SQL engine initialization and editor initialization are started concurrently.
- Mobile result tables support touch horizontal scrolling.

This project still executes SQLite compiled to WebAssembly with MySQL-learning compatibility commands; it is not a MySQL Server instance.
