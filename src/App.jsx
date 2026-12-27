import { Suspense, lazy, useEffect, useState } from "react";
import { Link, NavLink, Outlet, Route, Routes } from "react-router-dom";
import Home from "./pages/Home.jsx";
import Tasks from "./pages/Tasks.jsx";
import NotFound from "./pages/NotFound.jsx";
import { apiHeaders } from "./utils/clientId.js";
import { serializeSubscription, subscribe } from "@mmmike/web-push/client";

const About = lazy(() => import("./pages/About.jsx"));

async function enableNotifications() {
  if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
    throw new Error("Push notifications are not supported by this browser.");
  }

  const keyResponse = await fetch("/api/vapid-public-key");
  if (!keyResponse.ok) throw new Error("Push notifications are not configured on the server yet.");
  const { publicKey } = await keyResponse.json();
  const registration = await navigator.serviceWorker.register("/sw.js");
  const result = await subscribe(publicKey, { registration });

  if (result.status === "denied") throw new Error("Notification permission was not granted.");
  if (result.status === "unsupported") throw new Error("This browser does not support push notifications.");

  const response = await fetch("/api/subscribe", {
    method: "POST",
    headers: apiHeaders(),
    body: JSON.stringify(serializeSubscription(result.subscription))
  });
  if (!response.ok) throw new Error("Could not save this device's notification subscription.");
}

function Layout() {
  const [message, setMessage] = useState("");
  const [notificationBusy, setNotificationBusy] = useState(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);

  function showMessage(text) {
    setMessage(text);
    setTimeout(() => setMessage(""), 4000);
  }

  async function handleEnableNotifications() {
    setNotificationBusy(true);
    try {
      await enableNotifications();
      setNotificationsEnabled(true);
      showMessage("Notifications enabled on this device.");
    } catch (error) {
      showMessage(error.message || "Could not enable notifications.");
    } finally {
      setNotificationBusy(false);
    }
  }

  return (
    <>
      <header className="topbar">
        <div className="container topbar-inner">
          <Link className="brand" to="/">
            <span className="brand-mark">✓</span>
            Task<span>Pro</span>
          </Link>

          <nav className="nav-links">
            <NavLink end to="/">Dashboard</NavLink>
            <NavLink to="/tasks">Tasks</NavLink>
            <NavLink to="/about">About</NavLink>
          </nav>

          <div className="nav-actions">
            <button className="nav-notify" type="button" onClick={handleEnableNotifications} disabled={notificationBusy || notificationsEnabled}>
              {notificationBusy ? "Enabling..." : notificationsEnabled ? "Alerts enabled" : "Enable alerts"}
            </button>
            <Link className="nav-cta" to="/tasks">+ New task</Link>
          </div>
        </div>
      </header>

      {message && <div className="toast">{message}</div>}

      <main className="page-shell">
        <Outlet context={{ showMessage }} />
      </main>

      <footer className="footer">
        <div className="container footer-inner">
          <span>© {new Date().getFullYear()} TaskPro</span>
          <span>Language: {navigator.language || "en-US"}</span>
        </div>
      </footer>
    </>
  );
}

function AboutPage() {
  return (
    <Suspense fallback={<div className="loading">Loading TaskPro...</div>}>
      <About />
    </Suspense>
  );
}

export default function App() {
  return (
    <>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/tasks" element={<Tasks />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </>
  );
}
