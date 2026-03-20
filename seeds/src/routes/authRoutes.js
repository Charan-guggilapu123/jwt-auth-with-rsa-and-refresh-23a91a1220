const express = require("express");
const bcrypt = require("bcrypt");
const pool = require("../db");
const config = require("../config");
const { HttpError } = require("../utils/errors");
const { isStrongPassword, isValidEmail } = require("../utils/validation");
const {
  createAccessToken,
  createRefreshToken,
} = require("../services/tokenService");
const {
  loginRateLimit,
  recordFailedLoginAttempt,
  clearFailedLoginAttempts,
} = require("../middleware/loginRateLimit");

const router = express.Router();

router.post("/register", async (req, res, next) => {
  try {
    const { username, email, password } = req.body;

    if (!username || !email || !password) {
      throw new HttpError(400, "invalid_input", "username, email, and password are required.");
    }

    if (!isValidEmail(email)) {
      throw new HttpError(400, "invalid_input", "Email is invalid.");
    }

    if (!isStrongPassword(password)) {
      throw new HttpError(
        400,
        "weak_password",
        "Password must be at least 8 characters with one number and one special character."
      );
    }

    const passwordHash = await bcrypt.hash(password, config.bcryptSaltRounds);

    const result = await pool.query(
      `INSERT INTO users (username, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, username`,
      [username, email, passwordHash]
    );

    return res.status(201).json({
      id: result.rows[0].id,
      username: result.rows[0].username,
      message: "User registered successfully",
    });
  } catch (error) {
    if (error.code === "23505") {
      return next(new HttpError(409, "conflict", "Username or email already exists."));
    }
    return next(error);
  }
});

router.post("/login", loginRateLimit, async (req, res, next) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      throw new HttpError(401, "invalid_credentials", "Invalid username or password.");
    }

    const userResult = await pool.query(
      "SELECT id, username, password_hash FROM users WHERE username = $1",
      [username]
    );

    if (userResult.rowCount === 0) {
      recordFailedLoginAttempt(req);
      throw new HttpError(401, "invalid_credentials", "Invalid username or password.");
    }

    const user = userResult.rows[0];
    const validPassword = await bcrypt.compare(password, user.password_hash);

    if (!validPassword) {
      recordFailedLoginAttempt(req);
      throw new HttpError(401, "invalid_credentials", "Invalid username or password.");
    }

    clearFailedLoginAttempts(req);

    const accessToken = createAccessToken(user.username, ["user"]);
    const refreshToken = createRefreshToken();

    await pool.query(
      `INSERT INTO refresh_tokens (user_id, token, expires_at)
       VALUES ($1, $2, NOW() + ($3 || ' days')::interval)`,
      [user.id, refreshToken, config.refreshTokenExpiresInDays]
    );

    return res.status(200).json({
      token_type: "Bearer",
      access_token: accessToken,
      expires_in: config.accessTokenExpiresInSeconds,
      refresh_token: refreshToken,
    });
  } catch (error) {
    return next(error);
  }
});

router.post("/refresh", async (req, res, next) => {
  try {
    const { refresh_token: refreshToken } = req.body;

    if (!refreshToken) {
      throw new HttpError(401, "invalid_refresh_token", "Refresh token is invalid, expired, or revoked.");
    }

    const tokenResult = await pool.query(
      `SELECT rt.id, rt.user_id, rt.expires_at, u.username
       FROM refresh_tokens rt
       JOIN users u ON u.id = rt.user_id
       WHERE rt.token = $1`,
      [refreshToken]
    );

    if (tokenResult.rowCount === 0) {
      throw new HttpError(401, "invalid_refresh_token", "Refresh token is invalid, expired, or revoked.");
    }

    const tokenRow = tokenResult.rows[0];
    if (new Date(tokenRow.expires_at).getTime() <= Date.now()) {
      await pool.query("DELETE FROM refresh_tokens WHERE id = $1", [tokenRow.id]);
      throw new HttpError(401, "invalid_refresh_token", "Refresh token is invalid, expired, or revoked.");
    }

    const accessToken = createAccessToken(tokenRow.username, ["user"]);

    return res.status(200).json({
      token_type: "Bearer",
      access_token: accessToken,
      expires_in: config.accessTokenExpiresInSeconds,
    });
  } catch (error) {
    return next(error);
  }
});

router.post("/logout", async (req, res, next) => {
  try {
    const { refresh_token: refreshToken } = req.body;
    if (!refreshToken) {
      throw new HttpError(400, "invalid_input", "refresh_token is required.");
    }

    await pool.query("DELETE FROM refresh_tokens WHERE token = $1", [refreshToken]);
    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
