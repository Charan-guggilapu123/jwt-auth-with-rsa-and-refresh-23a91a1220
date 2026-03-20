#!/usr/bin/env sh
set -eu

API_BASE_URL="${API_BASE_URL:-http://localhost:${API_PORT:-8080}}"
UNIQUE_SUFFIX="$(date +%s)"
USERNAME="user_${UNIQUE_SUFFIX}"
EMAIL="${USERNAME}@example.com"
PASSWORD="StrongPass!9"

require_cmd() {
  if ! command -v "$1" >/dev/null 2>&1; then
    echo "Missing required command: $1"
    exit 1
  fi
}

require_cmd curl
require_cmd jq

echo "[1/6] Registering user: ${USERNAME}"
REGISTER_RESPONSE="$(curl -sS -X POST "${API_BASE_URL}/auth/register" \
  -H "Content-Type: application/json" \
  -d "{\"username\":\"${USERNAME}\",\"email\":\"${EMAIL}\",\"password\":\"${PASSWORD}\"}")"

REGISTER_ID="$(echo "$REGISTER_RESPONSE" | jq -r '.id // empty')"
if [ -z "$REGISTER_ID" ]; then
  echo "Registration failed: $REGISTER_RESPONSE"
  exit 1
fi

echo "Registration success: user id=${REGISTER_ID}"

echo "[2/6] Logging in"
LOGIN_RESPONSE="$(curl -sS -X POST "${API_BASE_URL}/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"username\":\"${USERNAME}\",\"password\":\"${PASSWORD}\"}")"

ACCESS_TOKEN="$(echo "$LOGIN_RESPONSE" | jq -r '.access_token // empty')"
REFRESH_TOKEN="$(echo "$LOGIN_RESPONSE" | jq -r '.refresh_token // empty')"

if [ -z "$ACCESS_TOKEN" ] || [ -z "$REFRESH_TOKEN" ]; then
  echo "Login failed: $LOGIN_RESPONSE"
  exit 1
fi

echo "Login success. Access and refresh tokens acquired."

echo "[3/6] Calling protected profile endpoint with access token"
PROFILE_RESPONSE="$(curl -sS "${API_BASE_URL}/api/profile" -H "Authorization: Bearer ${ACCESS_TOKEN}")"
PROFILE_USERNAME="$(echo "$PROFILE_RESPONSE" | jq -r '.username // empty')"
if [ "$PROFILE_USERNAME" != "$USERNAME" ]; then
  echo "Profile check failed: $PROFILE_RESPONSE"
  exit 1
fi

echo "Profile check success."

echo "[4/6] Refreshing access token"
REFRESH_RESPONSE="$(curl -sS -X POST "${API_BASE_URL}/auth/refresh" \
  -H "Content-Type: application/json" \
  -d "{\"refresh_token\":\"${REFRESH_TOKEN}\"}")"

NEW_ACCESS_TOKEN="$(echo "$REFRESH_RESPONSE" | jq -r '.access_token // empty')"
if [ -z "$NEW_ACCESS_TOKEN" ]; then
  echo "Refresh failed: $REFRESH_RESPONSE"
  exit 1
fi

echo "Token refresh success."

echo "[5/6] Calling profile endpoint with refreshed token"
PROFILE_RESPONSE_2="$(curl -sS "${API_BASE_URL}/api/profile" -H "Authorization: Bearer ${NEW_ACCESS_TOKEN}")"
PROFILE_USERNAME_2="$(echo "$PROFILE_RESPONSE_2" | jq -r '.username // empty')"
if [ "$PROFILE_USERNAME_2" != "$USERNAME" ]; then
  echo "Second profile check failed: $PROFILE_RESPONSE_2"
  exit 1
fi

echo "Second profile check success."

echo "[6/6] Logging out"
LOGOUT_STATUS="$(curl -sS -o /dev/null -w "%{http_code}" -X POST "${API_BASE_URL}/auth/logout" \
  -H "Content-Type: application/json" \
  -d "{\"refresh_token\":\"${REFRESH_TOKEN}\"}")"

if [ "$LOGOUT_STATUS" != "204" ]; then
  echo "Logout failed: HTTP ${LOGOUT_STATUS}"
  exit 1
fi

echo "Logout success."

echo "Authentication flow completed successfully."
