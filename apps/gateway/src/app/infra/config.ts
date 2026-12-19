export const config = {
  port: Number(process.env['PORT'] ?? 3000),
  mongoUrl: process.env['MONGO_URL'] ?? 'mongodb://localhost:27017',
  mongoDb: process.env['MONGO_DB'] ?? 'blotter',
  redisUrl: process.env['REDIS_URL'] ?? 'redis://localhost:6379',
  frameMs: Number(process.env['FRAME_MS'] ?? 50),
  fillDelayMs: Number(process.env['FILL_DELAY_MS'] ?? 250),
  corsOrigin: process.env['CORS_ORIGIN'] ?? '*',
};
