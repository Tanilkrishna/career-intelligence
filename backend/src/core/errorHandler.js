const AppError = require('./AppError');

const sendErrorDev = (err, res) => {
  res.status(err.statusCode).json({
    status: err.status,
    error: err,
    message: err.message,
    stack: err.stack
  });
};

const sendErrorProd = (err, res) => {
  // Operational, trusted error: send message to client
  if (err.isOperational) {
    res.status(err.statusCode).json({
      status: err.status,
      message: err.message
    });
  } else {
    // Programming or other unknown error: don't leak error details
    console.error('Request failed', err.name, err.code);
    res.status(500).json({
      status: 'error',
      message: 'Something went very wrong!'
    });
  }
};

module.exports = (err, req, res, next) => {
  if (err.type === 'entity.parse.failed') err = new AppError('Invalid JSON', 400);
  else if (err.type === 'entity.too.large') err = new AppError('Request too large', 413);
  else if (err.name === 'ZodError' && Array.isArray(err.issues)) {
    const messages = err.issues.map(issue => [issue.path.join('.'), issue.message].filter(Boolean).join(': '));
    err = new AppError(`Validation failed. ${messages.join('. ')}`, 400);
  } else if (err.name === 'ValidationError' && err.errors) {
    const messages = Object.values(err.errors).map(value => value.message);
    err = new AppError(`Invalid input data. ${messages.join('. ')}`, 400);
  }
  err.statusCode = err.statusCode || 500;
  err.status = err.status || 'error';
  if (process.env.NODE_ENV === 'development') return sendErrorDev(err, res);
  return sendErrorProd(err, res);
};
