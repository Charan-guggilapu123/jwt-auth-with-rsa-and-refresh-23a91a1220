const path = require("path");
const dotenv = require("dotenv");

dotenv.config();

function requireEnv(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

const config = {
  apiPort: Number(process.env.API_PORT || 8080),
  appIssuer: process.env.APP_ISSUER || "week16-auth-api",
  databaseUrl: requireEnv("DATABASE_URL"),
  jwtPrivateKeyPath: path.resolve(
    process.cwd(),
    process.env.JWT_PRIVATE_KEY_PATH || "./keys/private.pem"
  ),
  jwtPublicKeyPath: path.resolve(
    process.cwd(),
    process.env.JWT_PUBLIC_KEY_PATH || "./keys/public.pem"
  ),
  accessTokenExpiresInSeconds: Number(
    process.env.ACCESS_TOKEN_EXPIRES_IN_SECONDS || 900
  ),
  refreshTokenExpiresInDays: Number(process.env.REFRESH_TOKEN_EXPIRES_IN_DAYS || 7),
  bcryptSaltRounds: Number(process.env.BCRYPT_SALT_ROUNDS || 10),
};

module.exports = config;
