const express = require("express");
const pool = require("../db");
const { requireAuth } = require("../middleware/auth");
const { decodeAndVerifyToken } = require("../services/tokenService");

const router = express.Router();

router.get("/profile", requireAuth, async (req, res, next) => {
  try {
    const username = req.auth.sub;

    const result = await pool.query(
      "SELECT id, username, email FROM users WHERE username = $1",
      [username]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        error: "not_found",
        message: "User not found.",
      });
    }

    const user = result.rows[0];

    return res.status(200).json({
      id: user.id,
      username: user.username,
      email: user.email,
      roles: Array.isArray(req.auth.roles) ? req.auth.roles : ["user"],
    });
  } catch (error) {
    return next(error);
  }
});

router.get("/verify-token", (req, res) => {
  const token = req.query.token;
  if (!token) {
    return res.status(200).json({
      valid: false,
      reason: "Token is required",
    });
  }

  const result = decodeAndVerifyToken(token);
  return res.status(200).json(result);
});

module.exports = router;
