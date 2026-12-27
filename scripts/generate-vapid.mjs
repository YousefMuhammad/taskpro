import { generateVapidKeys } from "@mmmike/web-push/vapid";
const keys = await generateVapidKeys();
console.log("Copy these values into Cloudflare Worker secrets. Keep PRIVATE_KEY secret.");
console.log(JSON.stringify(keys, null, 2));
