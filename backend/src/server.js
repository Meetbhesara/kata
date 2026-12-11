require('dotenv').config();
const { createApp } = require('./app');

const PORT = process.env.PORT || 5000;

if (!process.env.DATABASE_URL || !process.env.JWT_SECRET) {
  console.warn(
    '[Startup Warning] DATABASE_URL or JWT_SECRET is missing. Copy backend/.env.example to backend/.env and configure PostgreSQL credentials.'
  );
}

const app = createApp();

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
