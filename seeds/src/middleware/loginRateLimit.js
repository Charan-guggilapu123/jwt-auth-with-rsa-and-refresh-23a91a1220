const WINDOW_MS = 60 * 1000;
const MAX_FAILED_ATTEMPTS = 5;

const attemptsByIp = new Map();

function getAttemptState(ip) {
  const now = Date.now();
  const existing = attemptsByIp.get(ip);

  if (!existing || existing.windowStart + WINDOW_MS <= now) {
    const state = { failedCount: 0, windowStart: now };
    attemptsByIp.set(ip, state);
    return state;
  }

  return existing;
}

function loginRateLimit(req, res, next) {
  const ip = req.ip || req.socket.remoteAddress || "unknown";
  const state = getAttemptState(ip);

  if (state.failedCount >= MAX_FAILED_ATTEMPTS) {
    const retryAfterSeconds = Math.ceil((state.windowStart + WINDOW_MS - Date.now()) / 1000);
    res.setHeader("X-RateLimit-Limit", String(MAX_FAILED_ATTEMPTS));
    res.setHeader("X-RateLimit-Remaining", "0");
    res.setHeader("Retry-After", String(Math.max(retryAfterSeconds, 1)));
    return res.status(429).json({
      error: "rate_limited",
      message: "Too many failed login attempts. Please try again later.",
    });
  }

  res.locals.loginRateLimit = {
    ip,
    state,
    maxFailedAttempts: MAX_FAILED_ATTEMPTS,
  };

  res.setHeader("X-RateLimit-Limit", String(MAX_FAILED_ATTEMPTS));
  res.setHeader("X-RateLimit-Remaining", String(MAX_FAILED_ATTEMPTS - state.failedCount));
  return next();
}

function recordFailedLoginAttempt(req) {
  const ip = req.ip || req.socket.remoteAddress || "unknown";
  const state = getAttemptState(ip);
  state.failedCount += 1;
}

function clearFailedLoginAttempts(req) {
  const ip = req.ip || req.socket.remoteAddress || "unknown";
  attemptsByIp.delete(ip);
}

module.exports = {
  loginRateLimit,
  recordFailedLoginAttempt,
  clearFailedLoginAttempts,
};
