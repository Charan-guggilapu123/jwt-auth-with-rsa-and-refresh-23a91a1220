# Secure JWT Auth API (RS256)

A stateless authentication API built with Node.js, Express, PostgreSQL, and JWTs signed with RSA-2048 (RS256).

## Features

- User registration with password policy enforcement.
- Password hashing with bcrypt (10 rounds).
- Login with short-lived access token (15 minutes) and long-lived refresh token (7 days).
- Refresh endpoint for new access tokens.
- Protected profile endpoint.
- Public token verification endpoint.
- Logout endpoint to revoke refresh tokens.
- Brute-force mitigation on login: 5 failed attempts per minute per IP.
- Fully containerized with Docker and Docker Compose.
- DB schema initialization via seeding scripts.

## Project Structure

- `src/` application source code
- `src/db/schema.sql` schema definition
- `seeds/001_init.sql` database bootstrap SQL
- `Dockerfile` app image build
- `docker-compose.yml` multi-service orchestration
- `.env.example` environment template
- `generate-keys.sh` RSA key generation script
- `test-auth-flow.sh` end-to-end auth flow script

## Environment Variables

Copy `.env.example` to `.env` and update values if needed:

- `API_PORT`
- `APP_ISSUER`
- `DATABASE_URL`
- `DB_USER`
- `DB_PASSWORD`
- `DB_NAME`
- `JWT_PRIVATE_KEY_PATH`
- `JWT_PUBLIC_KEY_PATH`
- `ACCESS_TOKEN_EXPIRES_IN_SECONDS`
- `REFRESH_TOKEN_EXPIRES_IN_DAYS`
- `BCRYPT_SALT_ROUNDS`

## Setup

1. Generate RSA keys:

```sh
chmod +x generate-keys.sh
./generate-keys.sh
```

2. Create `.env` from `.env.example`.

3. Build and run services:

```sh
docker-compose up --build
```

4. Verify health:

- API health: `GET http://localhost:${API_PORT}/health`

## API Endpoints

### POST /auth/register

Request:

```json
{
  "username": "string",
  "email": "string",
  "password": "string"
}
```

Response `201`:

```json
{
  "id": 1,
  "username": "string",
  "message": "User registered successfully"
}
```

### POST /auth/login

Request:

```json
{
  "username": "string",
  "password": "string"
}
```

Response `200`:

```json
{
  "token_type": "Bearer",
  "access_token": "<jwt>",
  "expires_in": 900,
  "refresh_token": "<refresh-token>"
}
```

### POST /auth/refresh

Request:

```json
{
  "refresh_token": "string"
}
```

Response `200`:

```json
{
  "token_type": "Bearer",
  "access_token": "<jwt>",
  "expires_in": 900
}
```

### POST /auth/logout

Request:

```json
{
  "refresh_token": "string"
}
```

Response: `204 No Content`

### GET /api/profile

Header: `Authorization: Bearer <access_token>`

Response `200`:

```json
{
  "id": 1,
  "username": "string",
  "email": "string",
  "roles": ["user"]
}
```

### GET /api/verify-token?token=<access_token>

Response `200` valid token:

```json
{
  "valid": true,
  "claims": {
    "iss": "week16-auth-api",
    "sub": "username",
    "exp": 1710000000,
    "roles": ["user"]
  }
}
```

Response `200` invalid token:

```json
{
  "valid": false,
  "reason": "Token has expired"
}
```

## Rate Limiting Behavior

`POST /auth/login` is limited to failed attempts only:

- 5 failed attempts per minute per IP are allowed.
- The 6th failed attempt in the same window returns `429`.
- `429` includes `Retry-After`, `X-RateLimit-Limit`, and `X-RateLimit-Remaining: 0`.
- Successful login clears failed-attempt tracking.

## Test Script

Run full auth flow:

```sh
chmod +x test-auth-flow.sh
./test-auth-flow.sh
```

The script performs:

1. Register user
2. Login and capture tokens
3. Access protected profile
4. Refresh access token
5. Access profile with refreshed token
6. Logout (revoke refresh token)

## Notes

- `keys/` is intentionally ignored by git.
- The app signs JWTs with the private key and verifies with the public key.
- Access tokens use RS256 with claims `iss`, `sub`, `iat`, `exp`, `roles`.
