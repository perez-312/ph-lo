import { useEffect, useMemo, useState } from "react";
import { api } from "./api";
import "./App.css";

export default function App() {
  const [boards, setBoards] = useState([]);
  const [boardId, setBoardId] = useState(null);

  const [columns, setColumns] = useState([]);
  const [tasksByColumn, setTasksByColumn] = useState({});

  const [newBoardName, setNewBoardName] = useState("");
  const [newTaskTitle, setNewTaskTitle] = useState("");

  const [error, setError] = useState("");
  const [openCommentsId, setOpenCommentsId] = useState(null);
  const [commentsDraft, setCommentsDraft] = useState({});
  const toggleComments = (taskId) => setOpenCommentsId((cur) => (cur === taskId ? null : taskId));

  const selectedBoard = useMemo(
    () => boards.find((b) => b.id === Number(boardId)) || null,
    [boards, boardId]
  );

  const onTrashDragOver = (e) => {
  e.preventDefault();
};

const onTrashDrop = async (e) => {
  e.preventDefault();

  const boardRaw = e.dataTransfer.getData("boardId");
  const taskRaw = e.dataTransfer.getData("taskId");

  try {
    // 1) If a boardId was dragged, delete the board
    if (boardRaw) {
      const bId = Number(boardRaw);
      if (!bId) return;

      const ok = window.confirm(
        "Delete this board and all its columns/tasks? This cannot be undone."
      );
      if (!ok) return;

      await api.deleteBoard(bId);

      // Refresh boards list
      const data = await api.listBoards();
      setBoards(data);

      // Select next available board (or clear state)
      if (data.length > 0) {
        const nextId = String(data[0].id);
        setBoardId(nextId);
        await loadBoard(Number(nextId));
      } else {
        setBoardId(null);
        setColumns([]);
        setTasksByColumn({});
      }

      return; // IMPORTANT: do not also try to delete a task
    }

    // 2) Otherwise, delete a task
    const taskId = Number(taskRaw);
    if (!taskId) return;

    await api.deleteTask(taskId);

    // refresh UI for the currently selected board
    if (boardId) {
      await loadBoard(Number(boardId));
    }
  } catch (err) {
    setError(err.message || String(err));
  }
};

  async function refreshBoards(selectLatest = false) {
    const data = await api.listBoards();
    setBoards(data);
    if (selectLatest && data.length > 0) {
      setBoardId(String(data[0].id));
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

  async function moveTaskToColumn(taskId, toColumnId) {
    setError("");
    try {
      await api.moveTask({ taskId, to_column_id: toColumnId });
      await loadBoard(Number(boardId));
    } catch (e) {
      setError(e.message);
    }
  }

  function onTaskDragStart(e, taskId, fromColumnId) {
    e.dataTransfer.setData("text/plain", JSON.stringify({ taskId, fromColumnId }));
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("taskId", String(taskId));
    e.dataTransfer.effectAllowed = "move";
  }

  const onBoardDragStart = (e) => {
  if (!boardId) return;
  e.dataTransfer.setData("boardId", String(boardId));
  e.dataTransfer.effectAllowed = "move";
};

  function onColumnDragOver(e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  }

  async function onColumnDrop(e, toColumnId) {
    e.preventDefault();
    let payload;
    try {
      payload = JSON.parse(e.dataTransfer.getData("text/plain"));
    } catch {
      return;
    }
    if (!payload?.taskId) return;
    // If dropped onto same column, do nothing.
    if (payload.fromColumnId === toColumnId) return;
    await moveTaskToColumn(payload.taskId, toColumnId);
  }

  return (
    <div className="container">
      <div className="shell">
        <header className="header">
          <div>
            <h1>phLO</h1>
            <div className="muted">phLO your work, one task at a time...</div>
          </div>

          <div
            title="Drag the handle to trash to delete this board"
            style={{ display: "flex", alignItems: "center", gap: 10 }}
          >
            <span
              draggable
              onDragStart={onBoardDragStart}
              aria-label="Drag board to delete"
              style={{
                cursor: "grab",
                userSelect: "none",
                padding: "6px 10px",
                borderRadius: 10,
                border: "1px solid rgba(255,255,255,0.14)",
                background: "rgba(255,255,255,0.06)",
              }}
            >
              ⠿
            </span>

            <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <span className="muted">Board</span>
              <select value={boardId || ""} onChange={(e) => setBoardId(e.target.value)}>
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

        <div className="row2">
          <form onSubmit={onCreateBoard} className="card">
            <div style={{ fontWeight: 600, marginBottom: 8 }}>Create board</div>
            <div style={{ display: "flex", gap: 8 }}>
              <input
                value={newBoardName}
                onChange={(e) => setNewBoardName(e.target.value)}
                placeholder="e.g., Demo Board"
              />
              <button type="submit">Create</button>
            </div>
          </form>

          <form onSubmit={onCreateTask} className="card">
            <div style={{ fontWeight: 600, marginBottom: 8 }}>
              Add task {selectedBoard ? `to "${selectedBoard.name}"` : ""}
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <input
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                placeholder='e.g., "Ship MVP UI"'
                disabled={!boardId}
              />
              <button type="submit" disabled={!boardId}>Add</button>
            </div>
          </form>
        </div>

        {error && <div className="error"><strong>Error:</strong> {error}</div>}

        <div
          className="trashZone"
          onDragOver={onTrashDragOver}
          onDrop={onTrashDrop}
        >
          🗑️ Drag here to delete
        </div>

        <main style={{ marginTop: 16 }}>
          <div className="boardWrap">
            <div className="columns">
              {columns.map((col) => (
                <div
                  key={col.id}
                  className="column"
                  onDragOver={onColumnDragOver}
                  onDrop={(e) => onColumnDrop(e, col.id)}
                >
                  <div className="columnHeader">
                    <div className="columnTitle">
                      {col.name === "Todo" ? "To Do" : col.name}
                    </div>
                  </div>

                  {(tasksByColumn[col.id] || []).map((t) => (
                    <div
                      key={t.id}
                      className="task"
                      draggable
                      onDragStart={(e) => onTaskDragStart(e, t.id, col.id)}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "flex-start",
                          justifyContent: "space-between",
                          gap: 12,
                        }}
                      >
                        <div
                          style={{
                            fontWeight: 800,
                            textDecoration: "underline",
                            textUnderlineOffset: 4,
                          }}
                        >
                          {t.title}
                        </div>

                        <div style={{ display: "flex", gap: 8, flexShrink: 0 }}>
                          <button
                            onClick={() => onMoveTask(t.id, col.id, "left")}
                            disabled={columns.findIndex((c) => c.id === col.id) === 0}
                            aria-label="Move task left"
                          >
                            ←
                          </button>
                          <button
                            onClick={() => onMoveTask(t.id, col.id, "right")}
                            disabled={
                              columns.findIndex((c) => c.id === col.id) ===
                              columns.length - 1
                            }
                            aria-label="Move task right"
                          >
                            →
                          </button>
                        </div>
                      </div>

                      <div
                        style={{
                          marginTop: 8,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: 10,
                        }}
                      >
                        <button
                          onClick={() => toggleComments(t.id)}
                          style={{ padding: "8px 10px", fontSize: 13 }}
                        >
                          Comments
                        </button>
                      </div>

                      {openCommentsId === t.id && (
                        <div style={{ marginTop: 10 }}>
                          <textarea
                            value={commentsDraft[t.id] ?? ""}
                            onChange={(e) =>
                              setCommentsDraft((prev) => ({
                                ...prev,
                                [t.id]: e.target.value,
                              }))
                            }
                            placeholder="Write notes for this task..."
                            rows={3}
                            style={{ width: "100%", resize: "vertical" }}
                          />
                        </div>
                      )}
                    </div>
                  ))}

                  {(tasksByColumn[col.id] || []).length === 0 && (
                    <div className="muted">No tasks yet.</div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
