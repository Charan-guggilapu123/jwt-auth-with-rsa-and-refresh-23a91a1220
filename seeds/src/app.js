const express = require("express");
const authRoutes = require("./routes/authRoutes");
const apiRoutes = require("./routes/apiRoutes");
const { HttpError, errorResponse } = require("./utils/errors");

const app = express();

app.use(express.json());

app.get("/health", (_req, res) => {
  res.status(200).json({ status: "ok" });
});

app.use("/auth", authRoutes);
app.use("/api", apiRoutes);

app.use((_req, _res, next) => {
  next(new HttpError(404, "not_found", "Route not found."));
});

app.use((err, _req, res, _next) => {
  const status = err.status || 500;
  const error = err.error || "internal_server_error";
  const message = err.message || "An unexpected error occurred.";
  res.status(status).json(errorResponse(error, message));
});

module.exports = app;
