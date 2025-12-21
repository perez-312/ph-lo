const API_BASE = "http://127.0.0.1:8000";

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options,
  });

  if (!res.ok) {
    let msg = `HTTP ${res.status}`;
    try {
      const data = await res.json();
      if (data?.detail) msg = data.detail;
    } catch {}
    throw new Error(msg);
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
};