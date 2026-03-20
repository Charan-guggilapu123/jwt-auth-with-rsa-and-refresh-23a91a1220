const fs = require("fs");
const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const config = require("../config");
const { HttpError } = require("../utils/errors");

const privateKey = fs.readFileSync(config.jwtPrivateKeyPath, "utf8");
const publicKey = fs.readFileSync(config.jwtPublicKeyPath, "utf8");

function createAccessToken(username, roles = ["user"]) {
  return jwt.sign(
    { roles },
    privateKey,
    {
      algorithm: "RS256",
      issuer: config.appIssuer,
      subject: username,
      expiresIn: config.accessTokenExpiresInSeconds,
    }
  );
}

function verifyAccessToken(token) {
  try {
    return jwt.verify(token, publicKey, {
      algorithms: ["RS256"],
      issuer: config.appIssuer,
    });
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      throw new HttpError(401, "token_expired", "Access token has expired.");
    }
    throw new HttpError(401, "invalid_token", "Access token is invalid.");
  }
}

function decodeAndVerifyToken(token) {
  try {
    const claims = jwt.verify(token, publicKey, {
      algorithms: ["RS256"],
      issuer: config.appIssuer,
    });
    return {
      valid: true,
      claims: {
        iss: claims.iss,
        sub: claims.sub,
        exp: claims.exp,
        roles: claims.roles,
      },
    };
  } catch (error) {
    return {
      valid: false,
      reason: error.name === "TokenExpiredError" ? "Token has expired" : "Token is invalid",
    };
  }
}

function createRefreshToken() {
  return crypto.randomBytes(64).toString("base64url");
}

module.exports = {
  createAccessToken,
  verifyAccessToken,
  decodeAndVerifyToken,
  createRefreshToken,
};
