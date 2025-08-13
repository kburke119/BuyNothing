import fetch from "node-fetch";

const base = process.env.SITE_URL || "http://localhost:5000";
const endpoints = ["/api/products", "/api/auth/me", "/api/rewards"];

console.log(`Running health check against: ${base}`);

for (const ep of endpoints) {
  try {
    const res = await fetch(base + ep, { redirect: "manual" });
    console.log(`${ep}: ${res.status}`);
    
    // Allow 200 (success), 401 (unauthorized - expected for /api/auth/me), 403 (forbidden)
    if (![200, 401, 403].includes(res.status)) {
      console.error(`❌ Endpoint ${ep} returned unexpected status: ${res.status}`);
      process.exit(1);
    }
  } catch (error) {
    console.error(`❌ Failed to connect to ${ep}:`, error.message);
    process.exit(1);
  }
}

console.log("✅ All API endpoints are healthy");