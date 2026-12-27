const CLIENT_ID_KEY = "taskpro_client_id";

export function getClientId() {
  let id = localStorage.getItem(CLIENT_ID_KEY);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(CLIENT_ID_KEY, id);
  }
  return id;
}

export function apiHeaders(extra = {}) {
  return {
    "Content-Type": "application/json",
    "X-TaskPro-Client": getClientId(),
    ...extra
  };
}
