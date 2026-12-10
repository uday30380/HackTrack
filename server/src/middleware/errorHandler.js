const notFound = (req, res, next) => {
  const error = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
  error.statusCode = 404;
  next(error);
};

const formatValidationError = (err) => {
  const errors = {};
  for (const [field, detail] of Object.entries(err.errors || {})) {
    errors[field] = detail.message;
  }
  return errors;
};

const getValidStatusCode = (err) => {
  const rawStatus = err.statusCode || err.status;
  return Number.isInteger(rawStatus) && rawStatus >= 400 && rawStatus <= 599 ? rawStatus : 500;
};

// Express recognizes error-handling middleware only when it has all four parameters
const errorHandler = (err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  let statusCode = getValidStatusCode(err);
  let message = err.message || 'Internal server error';
  let errors = err.errors || {};

  if (err instanceof SyntaxError && statusCode === 400 && 'body' in err) {
    message = 'Invalid JSON in request body';
    errors = {};
  } else if (err.name === 'CastError') {
    statusCode = 400;
    const field = err.path === '_id' ? 'id' : err.path || 'id';
    message = `Invalid ${field} format`;
    errors = { [field]: 'Must be a valid format' };
  } else if (err.name === 'ValidationError') {
    statusCode = 400;
    message = 'Validation failed';
    errors = formatValidationError(err);
  } else if (err.code === 11000) {
    statusCode = 400;
    const duplicateField = Object.keys(err.keyPattern || err.keyValue || {})[0] || 'field';
    message = 'Duplicate field value';
    errors = { [duplicateField]: `${duplicateField} already exists` };
  } else if (statusCode >= 500) {
    message = 'Internal server error';
    errors = {};
    if (process.env.NODE_ENV === 'production') {
      console.error(`[Error ${statusCode}] ${err.message}`);
    } else if (process.env.NODE_ENV !== 'test') {
      console.error(err);
    }
  }

  res.status(statusCode).json({
    success: false,
    message,
    errors,
  });
};

module.exports = {
  notFound,
  errorHandler,
};
