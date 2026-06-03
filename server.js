const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');

const connectDB = require('./config/db');
const { seedDefaultSevas } = require('./controllers/sevaController');
const authRoutes = require('./routes/authRoutes');
const sevaRoutes = require('./routes/sevaRoutes');
const bookingRoutes = require('./routes/bookingRoutes');
const donationRoutes = require('./routes/donationRoutes');
const eventRoutes = require('./routes/eventRoutes');
const adminRoutes = require('./routes/adminRoutes');

dotenv.config();

const app = express();

app.use(express.json());
app.use(
  cors({
    origin: process.env.CORS_ORIGIN || '*',
    credentials: true,
  })
);

app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'temple-management-backend' });
});

app.use('/api/auth', authRoutes);
app.use('/api/sevas', sevaRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/donations', donationRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/admin', adminRoutes);

app.use((req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

app.use((error, req, res, next) => {
  const statusCode = res.statusCode && res.statusCode !== 200 ? res.statusCode : 500;
  res.status(statusCode).json({
    message: error.message || 'Internal server error',
  });
});

const startServer = async () => {
  try {
    await connectDB();
    await seedDefaultSevas();

    const port = process.env.PORT || 5000;
    app.listen(port, () => {
      console.log(`Temple Management API running on port ${port}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
};

startServer();