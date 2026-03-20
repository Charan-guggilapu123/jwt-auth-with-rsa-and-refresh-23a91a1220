const app = require("./app");
const config = require("./config");
const pool = require("./db");

async function ensureDatabaseReady() {
  await pool.query("SELECT 1");
}

async function startServer() {
  await ensureDatabaseReady();

  app.listen(config.apiPort, () => {
    console.log(`API running on port ${config.apiPort}`);
  });
}

startServer().catch((error) => {
  console.error("Failed to start server:", error);
  process.exit(1);
});
