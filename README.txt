TASKPRO 2.0 - CLOUDFLARE FULL-STACK EDITION

This version is adapted for Cloudflare Workers + Vite + D1. It no longer runs the old Express/filesystem server.

WHAT IS INCLUDED
- React + Vite frontend served as Cloudflare static assets.
- Cloudflare Worker API at /api/*.
- Cloudflare D1 storage for task sync and push subscriptions.
- Scheduled reminder checks once per minute using a Cloudflare Cron Trigger.
- Web Push using a Web-Crypto-compatible package (no Node-only web-push server).
- Per-browser local client IDs so different browser profiles do not share tasks or subscriptions.

IMPORTANT LIMITS
- This project does not currently have user accounts or login. The client ID is a browser/device partition, not account authentication. Clearing site data or switching browser profiles creates a different local workspace.
- The current task list remains in localStorage on the device and is synced to D1 for scheduled reminders. This version does not yet provide cross-device account sync.
- Cron reminders are checked every minute, so they are not guaranteed to fire at the exact second of the task time.
- Push notifications require HTTPS, browser permission, and a browser that supports Web Push. On iPhone/iPad, install the site to the Home Screen first where required by Safari.

REQUIREMENTS
- Node.js 20 or newer (Node 22 LTS recommended).
- A Cloudflare account with Workers and D1 available.
- npm and an internet connection for dependency installation.

SETUP
1. Extract this folder and open it in VS Code. Make sure package.json is at the project root.
2. Install packages:
   npm install
3. Create the D1 database:
   npx wrangler d1 create taskpro-db
4. Copy the database_id from the command output into wrangler.jsonc, replacing REPLACE_WITH_YOUR_D1_DATABASE_ID.
5. Apply the database schema:
   npx wrangler d1 migrations apply taskpro-db --remote
6. Generate a VAPID key pair once:
   npm run generate:vapid
   Keep the PRIVATE key private. Do not commit it or send it to anyone.
7. Add the VAPID secrets to Cloudflare. Run each command and paste the matching value when prompted:
   npx wrangler secret put VAPID_PUBLIC_KEY
   npx wrangler secret put VAPID_PRIVATE_KEY
   Optional contact address:
   npx wrangler secret put VAPID_SUBJECT
   Use a mailto: address you control for VAPID_SUBJECT.
8. Deploy:
   npm run deploy
9. Open the workers.dev URL printed by Wrangler. Visit Tasks, add a task with a future time, then click Enable alerts and allow notifications.

LOCAL DEVELOPMENT
- npm run dev starts the Vite development server. For the Worker + D1 integration, use the Cloudflare Vite plugin's local runtime and apply migrations locally:
  npx wrangler d1 migrations apply taskpro-db --local
- For local push testing, configure local secrets in .dev.vars (never commit this file):
  VAPID_PUBLIC_KEY=...
  VAPID_PRIVATE_KEY=...
  VAPID_SUBJECT=mailto:you@example.com

USEFUL COMMANDS
- npm run build
- npm run preview
- npm run db:migrate:remote
- npm run deploy

SECURITY NOTES
- Never commit .dev.vars, VAPID private keys, or real user data.
- The device ID is only a lightweight partition key. Add real authentication before using this app for sensitive or multi-user data.
- Keep the VAPID key pair stable. Generating a new pair invalidates existing browser subscriptions; users will need to enable alerts again.
