function errorHandler(err, req, res, next) {
  console.error('[API Error]', err);

  // PostgreSQL unique_violation
  if (err.code === '23505') {
    return res.status(409).json({
      message: 'A record with this unique value already exists.',
      error: err.detail || err.message,
    });
  }

  // PostgreSQL foreign_key_violation
  if (err.code === '23503') {
    return res.status(400).json({
      message: 'Referenced record does not exist.',
    });
  }

  // PostgreSQL check_violation
  if (err.code === '23514') {
    return res.status(400).json({
      message: 'Invalid field value provided.',
    });
  }

  const status = err.statusCode || 500;
  res.status(status).json({
    message: err.message || 'Internal server error',
  });
}

module.exports = errorHandler;
