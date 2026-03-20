const bcrypt = require("bcrypt");
const pool = require("./index");
const config = require("../config");

async function runSeed() {
  const username = "seed_user";
  const email = "seed_user@example.com";
  const plainPassword = "SeedUser!123";
  const passwordHash = await bcrypt.hash(plainPassword, config.bcryptSaltRounds);

  await pool.query(
    `INSERT INTO users (username, email, password_hash)
     VALUES ($1, $2, $3)
     ON CONFLICT (username) DO NOTHING`,
    [username, email, passwordHash]
  );

  console.log("Database seed completed.");
}

runSeed()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
