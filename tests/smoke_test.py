"""Offline smoke test for SQLLab's bundled sample schema and core SQL lessons."""
import pathlib
import re
import sqlite3

root = pathlib.Path(__file__).resolve().parents[1]
source = (root / "src" / "app.js").read_text(encoding="utf-8")
match = re.search(r"const seed=`(.*?)`;", source, re.S)
assert match, "Could not find the bundled StudentDB seed SQL"
conn = sqlite3.connect(":memory:")
conn.executescript(match.group(1))

expected = {"Employees": 12, "Departments": 5, "Students": 10}
for table, count in expected.items():
    actual = conn.execute(f"SELECT COUNT(*) FROM {table}").fetchone()[0]
    assert actual == count, f"{table}: expected {count}, got {actual}"

assert conn.execute("SELECT COUNT(*) FROM Employees WHERE Salary > 60000").fetchone()[0] > 0
assert conn.execute("SELECT Department, COUNT(*) FROM Employees GROUP BY Department").fetchall()
assert conn.execute("SELECT e.Name, d.Location FROM Employees e JOIN Departments d ON e.Department=d.DepartmentName").fetchall()
assert len(conn.execute("SELECT Name FROM Employees UNION ALL SELECT Name FROM Students").fetchall()) == 22
conn.execute("ALTER TABLE Students ADD COLUMN Email VARCHAR(100)")
conn.execute("UPDATE Students SET Email='student@example.com' WHERE StudentID=1")
assert conn.execute("SELECT Email FROM Students WHERE StudentID=1").fetchone()[0] == "student@example.com"
conn.execute("INSERT INTO Employees(Name,Age,Gender,Department,Salary) VALUES('Smoke Test',20,'Other','IT',30000)")
assert conn.execute("SELECT COUNT(*) FROM Employees").fetchone()[0] == 13
conn.execute("DELETE FROM Employees WHERE Name='Smoke Test'")
assert conn.execute("SELECT COUNT(*) FROM Employees").fetchone()[0] == 12
# Guard the browser-side database manager command handlers and UI wiring.
for token in (
    "CREATE\\s+(?:DATABASE|SCHEMA)",
    "DROP\\s+(?:DATABASE|SCHEMA)",
    "SHOW\\s+(?:DATABASES|SCHEMAS)",
    "^USE\\s+",
    "sqllab-yashxchi-database-list",
    "sqllab-yashxchi-active-database",
    "idb('readwrite',s=>s.delete(dbKey(name)))",
    "id=\"dbSelect\"",
    "id=\"newDbBtn\"",
):
    assert token in source or token in (root / "index.html").read_text(encoding="utf-8"), f"Missing database manager feature: {token}"
print("PASS: sample data, core SQL lessons, multi-database command handlers, IndexedDB persistence, and database manager UI")
