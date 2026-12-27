import { sendPushNotification } from "@mmmike/web-push/send";

const json = (data, status = 200) => Response.json(data, { status });
const clientIdPattern = /^[a-zA-Z0-9_-]{8,80}$/;

function getClientId(request) {
  const id = request.headers.get("X-TaskPro-Client") || "";
  return clientIdPattern.test(id) ? id : null;
}

async function readJson(request) {
  try { return await request.json(); } catch { return null; }
}

async function sendToClient(env, clientId, payload) {
  if (!env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_KEY) {
    throw new Error("VAPID keys are not configured.");
  }
  const rows = await env.DB.prepare(
    "SELECT endpoint, subscription_json FROM subscriptions WHERE client_id = ?"
  ).bind(clientId).all();
  let sent = 0;
  const remove = [];
  const privateKey = env.VAPID_PRIVATE_KEY;

  for (const row of rows.results || []) {
    const subscription = JSON.parse(row.subscription_json);
    try {
      const delivered = await sendPushNotification(subscription, payload, {
        publicKey: env.VAPID_PUBLIC_KEY,
        privateKey,
        subject: env.VAPID_SUBJECT || "mailto:admin@example.com"
      });
      if (delivered) sent += 1;
      else remove.push(row.endpoint);
    } catch (error) {
      const status = error?.status ?? error?.statusCode;
      if (status === 404 || status === 410) remove.push(row.endpoint);
      else console.error("Push delivery failed:", error);
    }
  }

  for (const endpoint of remove) {
    await env.DB.prepare(
      "DELETE FROM subscriptions WHERE client_id = ? AND endpoint = ?"
    ).bind(clientId, endpoint).run();
  }
  return sent;
}

async function handleApi(request, env) {
  const url = new URL(request.url);
  const clientId = getClientId(request);

  if (url.pathname === "/api/health" && request.method === "GET") {
    const result = await env.DB.prepare("SELECT COUNT(*) AS count FROM tasks").first();
    return json({ ok: true, storedTasks: result?.count ?? 0 });
  }
  if (url.pathname === "/api/vapid-public-key" && request.method === "GET") {
    if (!env.VAPID_PUBLIC_KEY) return json({ error: "Push notifications are not configured yet." }, 503);
    return json({ publicKey: env.VAPID_PUBLIC_KEY });
  }
  if (!clientId) return json({ error: "A valid TaskPro client ID is required." }, 400);

  if (url.pathname === "/api/subscribe" && request.method === "POST") {
    const subscription = await readJson(request);
    let endpointHost = "";
    try { endpointHost = new URL(subscription?.endpoint || "").hostname.toLowerCase(); }
    catch { return json({ error: "Invalid push subscription." }, 400); }
    const trustedPushHost = endpointHost === "fcm.googleapis.com" ||
      endpointHost === "web.push.apple.com" ||
      endpointHost === "push.services.mozilla.com" ||
      endpointHost.endsWith(".push.services.mozilla.com") ||
      endpointHost === "notify.windows.com" ||
      endpointHost.endsWith(".notify.windows.com") ||
      endpointHost === "wns.windows.com" ||
      endpointHost.endsWith(".wns.windows.com");
    if (!subscription?.endpoint?.startsWith("https://") || !trustedPushHost ||
        !subscription?.keys?.p256dh || !subscription?.keys?.auth) {
      return json({ error: "Invalid or unsupported push subscription." }, 400);
    }
    await env.DB.prepare(`
      INSERT INTO subscriptions (client_id, endpoint, subscription_json, updated_at)
      VALUES (?, ?, ?, datetime('now'))
      ON CONFLICT(client_id, endpoint) DO UPDATE SET
        subscription_json = excluded.subscription_json,
        updated_at = datetime('now')
    `).bind(clientId, subscription.endpoint, JSON.stringify(subscription)).run();
    return json({ ok: true });
  }

  if (url.pathname === "/api/tasks" && request.method === "POST") {
    const tasks = await readJson(request);
    if (!Array.isArray(tasks) || tasks.length > 500) {
      return json({ error: "Tasks must be an array containing no more than 500 items." }, 400);
    }
    const validTasks = tasks.filter((task) =>
      task && typeof task.id === "string" && task.id.length <= 100 &&
      typeof task.title === "string" && typeof task.date === "string" &&
      typeof task.time === "string"
    );
    const existing = await env.DB.prepare(
      "SELECT id FROM tasks WHERE client_id = ?"
    ).bind(clientId).all();
    const incomingIds = new Set(validTasks.map((task) => task.id));
    const statements = [];

    for (const row of existing.results || []) {
      if (!incomingIds.has(row.id)) {
        statements.push(env.DB.prepare(
          "DELETE FROM tasks WHERE client_id = ? AND id = ?"
        ).bind(clientId, row.id));
      }
    }
    for (const task of validTasks) {
      const dueAt = task.dueAt && Number.isFinite(Date.parse(task.dueAt))
        ? new Date(task.dueAt).toISOString() : null;
      statements.push(env.DB.prepare(`
        INSERT INTO tasks (client_id, id, title, due_at, task_json, sent_at, updated_at)
        VALUES (?, ?, ?, ?, ?, NULL, datetime('now'))
        ON CONFLICT(client_id, id) DO UPDATE SET
          title = excluded.title,
          due_at = excluded.due_at,
          task_json = excluded.task_json,
          sent_at = CASE WHEN tasks.due_at IS NOT excluded.due_at THEN NULL ELSE tasks.sent_at END,
          updated_at = datetime('now')
      `).bind(clientId, task.id, task.title.slice(0, 250), dueAt, JSON.stringify(task)));
    }
    if (statements.length) await env.DB.batch(statements);
    return json({ ok: true, synced: validTasks.length });
  }

  if (url.pathname === "/api/test-notification" && request.method === "POST") {
    const sent = await sendToClient(env, clientId, {
      title: "TaskPro • Test notification",
      body: "Notifications are working!",
      url: "/tasks",
      tag: "taskpro-test"
    });
    if (!sent) return json({ error: "No active subscription found. Enable notifications first." }, 400);
    return json({ ok: true, sent });
  }
  return json({ error: "API route not found." }, 404);
}

async function checkDueTasks(env) {
  const due = await env.DB.prepare(`
    SELECT tasks.client_id, tasks.id, tasks.title FROM tasks
    WHERE tasks.due_at IS NOT NULL AND tasks.due_at <= ? AND tasks.sent_at IS NULL
      AND EXISTS (SELECT 1 FROM subscriptions WHERE subscriptions.client_id = tasks.client_id)
    LIMIT 100
  `).bind(new Date().toISOString()).all();

  for (const task of due.results || []) {
    try {
      const sent = await sendToClient(env, task.client_id, {
        title: "TaskPro • Task Due",
        body: task.title || "A task is due.",
        taskId: task.id,
        url: "/tasks",
        tag: `taskpro-${task.id}`
      });
      if (sent > 0) {
        await env.DB.prepare(
          "UPDATE tasks SET sent_at = datetime('now') WHERE client_id = ? AND id = ? AND sent_at IS NULL"
        ).bind(task.client_id, task.id).run();
      }
    } catch (error) {
      console.error("Scheduled reminder failed:", task.id, error);
    }
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) {
      try { return await handleApi(request, env); }
      catch (error) {
        console.error("API error:", error);
        return json({ error: "The server could not complete this request." }, 500);
      }
    }
    return env.ASSETS.fetch(request);
  },
  async scheduled(_controller, env, ctx) {
    ctx.waitUntil(checkDueTasks(env));
  }
};
