// Setup file for Jest tests with all environment variables set for testing

process.env.JWT_SECRET = 'test-jwt-secret';
process.env.COOKIE_SECRET = 'test-cookie-secret';
process.env.CORS_ORIGINS = 'http://localhost:3000';
process.env.BCRYPT_SALT_ROUNDS = '12';
process.env.ACCESS_TOKEN_TTL = '15m';
process.env.REFRESH_TOKEN_TTL = '7d';
process.env.NODE_ENV = 'test';
