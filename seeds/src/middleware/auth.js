const { verifyAccessToken } = require("../services/tokenService");
const { HttpError } = require("../utils/errors");

function requireAuth(req, _res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return next(new HttpError(401, "missing_token", "Authorization token is missing."));
  }

  const token = authHeader.slice("Bearer ".length).trim();

  try {
    const claims = verifyAccessToken(token);
    req.auth = claims;
    return next();
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  requireAuth,
};
