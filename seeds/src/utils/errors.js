class HttpError extends Error {
  constructor(status, error, message) {
    super(message);
    this.status = status;
    this.error = error;
  }
}

function errorResponse(error, message) {
  return { error, message };
}

module.exports = {
  HttpError,
  errorResponse,
};
