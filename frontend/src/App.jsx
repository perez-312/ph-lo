import { useEffect, useMemo, useState } from "react";
import { api } from "./api";

export default function App() {
  const [boards, setBoards] = useState([]);
  const [boardId, setBoardId] = useState(null);

  const [columns, setColumns] = useState([]);
  const [tasksByColumn, setTasksByColumn] = useState({}); // { [columnId]: Task[] }

  const [newBoardName, setNewBoardName] = useState("");
  const [newTaskTitle, setNewTaskTitle] = useState("");

  const [error, setError] = useState("");

  const selectedBoard = useMemo(
    () => boards.find((b) => b.id === Number(boardId)) || null,
    [boards, boardId]
  );

  async function refreshBoards(selectLatest = false) {
    const data = await api.listBoards();
    setBoards(data);
    if (selectLatest && data.length > 0) {
      setBoardId(String(data[0].id)); // list is desc, latest is first
    }
  }

  async function loadBoard(boardIdNum) {
    const cols = await api.getColumns(boardIdNum);
    setColumns(cols);

    const tasksMap = {};
    for (const col of cols) {
      tasksMap[col.id] = await api.listTasksForColumn(col.id);
    }
    setTasksByColumn(tasksMap);
  }

  useEffect(() => {
    refreshBoards(true).catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    if (!boardId) return;
    setError("");
    loadBoard(Number(boardId)).catch((e) => setError(e.message));
  }, [boardId]);

  async function onCreateBoard(e) {
    e.preventDefault();
    setError("");
    const name = newBoardName.trim();
    if (!name) return;

    try {
      await api.createBoard(name);
      setNewBoardName("");
      await refreshBoards(true);
    } catch (e) {
      setError(e.message);
    }
  }

  async function onCreateTask(e) {
    e.preventDefault();
    setError("");
    const title = newTaskTitle.trim();
    if (!title) return;
    if (!columns.length) return;

    // default: add to first column (Todo / position 0)
    const firstCol = columns[0];

    try {
      await api.createTask({ column_id: firstCol.id, title });
      setNewTaskTitle("");
      await loadBoard(Number(boardId));
    } catch (e) {
      setError(e.message);
    }
  }

  async function onMoveTask(taskId, fromColumnId, direction) {
    setError("");
    const idx = columns.findIndex((c) => c.id === fromColumnId);
    const targetIdx = direction === "right" ? idx + 1 : idx - 1;
    const target = columns[targetIdx];
    if (!target) return;

    try {
      await api.moveTask({ taskId, to_column_id: target.id });
      await loadBoard(Number(boardId));
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <div style={{ fontFamily: "system-ui, sans-serif", padding: 16, maxWidth: 1100, margin: "0 auto" }}>
      <header style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 16 }}>
        <div>
          <h1 style={{ margin: 0 }}>phLO</h1>
          <div style={{ opacity: 0.7, marginTop: 4 }}>Kanban MVP (frontend → FastAPI)</div>
        </div>

        <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
          <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <span style={{ opacity: 0.7 }}>Board</span>
            <select
              value={boardId || ""}
              onChange={(e) => setBoardId(e.target.value)}
              style={{ padding: "6px 8px" }}
            >
              {boards.length === 0 && <option value="">No boards yet</option>}
              {boards.map((b) => (
                <option key={b.id} value={String(b.id)}>
                  {b.name} (#{b.id})
                </option>
              ))}
            </select>
          </label>
        </div>
      </header>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginTop: 16 }}>
        <form onSubmit={onCreateBoard} style={{ border: "1px solid #ddd", borderRadius: 10, padding: 12 }}>
          <div style={{ fontWeight: 600, marginBottom: 8 }}>Create board</div>
          <div style={{ display: "flex", gap: 8 }}>
            <input
              value={newBoardName}
              onChange={(e) => setNewBoardName(e.target.value)}
              placeholder="e.g., Demo Board"
              style={{ flex: 1, padding: 8 }}
            />
            <button type="submit" style={{ padding: "8px 12px" }}>Create</button>
          </div>
        </form>

        <form onSubmit={onCreateTask} style={{ border: "1px solid #ddd", borderRadius: 10, padding: 12 }}>
          <div style={{ fontWeight: 600, marginBottom: 8 }}>
            Add task {selectedBoard ? `to "${selectedBoard.name}"` : ""}
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <input
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              placeholder='e.g., "Ship MVP UI"'
              style={{ flex: 1, padding: 8 }}
              disabled={!boardId}
            />
            <button type="submit" style={{ padding: "8px 12px" }} disabled={!boardId}>
              Add
            </button>
          </div>
          <div style={{ marginTop: 8, opacity: 0.7, fontSize: 12 }}>
            Adds to the first column (usually “Todo”). We’ll make this selectable later.
          </div>
        </form>
      </div>

      {error && (
        <div style={{ marginTop: 12, padding: 10, background: "#fff3f3", border: "1px solid #ffcccc", borderRadius: 10 }}>
          <strong>Error:</strong> {error}
        </div>
      )}

      <main style={{ marginTop: 16 }}>
        <div style={{ display: "flex", gap: 12, overflowX: "auto", paddingBottom: 8 }}>
          {columns.map((col) => (
            <div
              key={col.id}
              style={{
                minWidth: 320,
                border: "1px solid #ddd",
                borderRadius: 12,
                padding: 12,
                background: "#fafafa",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                <div style={{ fontWeight: 700 }}>{col.name}</div>
                <div style={{ opacity: 0.7, fontSize: 12 }}>#{col.id}</div>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {(tasksByColumn[col.id] || []).map((t) => (
                  <div
                    key={t.id}
                    style={{
                      border: "1px solid #e2e2e2",
                      borderRadius: 10,
                      padding: 10,
                      background: "white",
                    }}
                  >
                    <div style={{ fontWeight: 600 }}>{t.title}</div>
                    <div style={{ opacity: 0.7, fontSize: 12, marginTop: 6 }}>
                      Task #{t.id} • pos {t.position}
                    </div>

                    <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                      <button
                        onClick={() => onMoveTask(t.id, col.id, "left")}
                        disabled={columns.findIndex((c) => c.id === col.id) === 0}
                        style={{ padding: "6px 10px" }}
                      >
                        ←
                      </button>
                      <button
                        onClick={() => onMoveTask(t.id, col.id, "right")}
                        disabled={columns.findIndex((c) => c.id === col.id) === columns.length - 1}
                        style={{ padding: "6px 10px" }}
                      >
                        →
                      </button>
                    </div>
                  </div>
                ))}

                {(tasksByColumn[col.id] || []).length === 0 && (
                  <div style={{ opacity: 0.6, fontSize: 13 }}>No tasks yet.</div>
                )}
              </div>
            </div>
          ))}

          {columns.length === 0 && (
            <div style={{ opacity: 0.7 }}>
              Create/select a board to load columns.
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
