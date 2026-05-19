export const errorHandler = (err, req, res, next) => {
  const isDev = process.env.NODE_ENV !== 'production';
  // Always log internally for debugging
  console.error(`[${new Date().toISOString()}] ${req.method} ${req.path} —`, err.message);
  const status = err.status || err.statusCode || 500;
  // In production, hide raw error details from the client
  const message = (isDev || status < 500)
    ? (err.message || 'Internal server error')
    : 'Internal server error';
  res.status(status).json({ error: message });
};
