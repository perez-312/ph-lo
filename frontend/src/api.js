const API_BASE = "http://127.0.0.1:8000";

async function request(path, options = {}) {
  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      headers: { "Content-Type": "application/json", ...(options.headers || {}) },
      ...options,
    });
  } catch (err) {
    throw new Error(
      `Network error calling ${API_BASE}${path}: ${err?.message || String(err)}`
    );
  }

  if (!res.ok) {
    let msg = `HTTP ${res.status}`;
    try {
      const data = await res.json();
      if (data?.detail) {
        msg = typeof data.detail === "string" ? data.detail : JSON.stringify(data.detail);
      }
    } catch {
      // if it's not JSON, try best-effort text
      try {
        const text = await res.text();
        if (text) msg = `${msg} - ${text}`;
      } catch {}
    }
    throw new Error(`${msg} (${path})`);
  }

  // 204 or empty body safety
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

export const api = {
  listBoards: () => request("/boards/"),
  createBoard: (name) => request("/boards/", { method: "POST", body: JSON.stringify({ name }) }),
  getColumns: (boardId) => request(`/boards/${boardId}/columns/`),
  listTasksForColumn: (columnId) => request(`/columns/${columnId}/tasks/`),
  createTask: ({ column_id, title }) =>
    request("/tasks/", { method: "POST", body: JSON.stringify({ column_id, title }) }),
  moveTask: ({ taskId, to_column_id }) =>
    request(`/tasks/${taskId}/move`, { method: "PATCH", body: JSON.stringify({ to_column_id }) }),
  deleteTask: (taskId) =>
  request(`/tasks/${taskId}`, { method: "DELETE" }),
  deleteBoard: (boardId) =>
  request(`/boards/${boardId}`, { method: "DELETE" }),
};

