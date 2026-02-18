module.exports = function errorHandler(err, req, res, next) {
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Invalid JSON in request body' });
  }

  if (err?.name === 'ZodError') {
    return res.status(400).json({
      message: 'Validation error',
      errors: err.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
    });
  }

  if (err?.name === 'MulterError') {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ message: 'File too large. Maximum size is 5 MB.' });
    }
    return res.status(400).json({ message: err.message });
  }

  if (err?.message === 'Only PDF files are allowed') {
    return res.status(400).json({ message: 'Only PDF files are allowed. Please upload a valid PDF.' });
  }

  const status = err.statusCode || err.status || 500;
  const message = status === 500 ? 'Server error' : err.message;

  if (status === 500) {
    console.error('Unhandled error:', err);
  }

  res.status(status).json({ message });
};
