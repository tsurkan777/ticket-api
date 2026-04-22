require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');

const eventsRouter = require('./routes/events');
const bookingsRouter = require('./routes/bookings');

const app = express();
app.use(express.json());
app.use(cors());

const pool = new Pool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
});

// Health check
app.get('/health', async (req, res) => {
    try {
        const client = await pool.connect();
        await client.query('SELECT NOW()');
        client.release();
        res.json({ status: 'ok', db: 'connected', timestamp: new Date() });
    } catch (error) {
        res.status(500).json({ status: 'error', message: 'Database connection failed' });
    }
});

// Маршрути
app.use('/api/events', eventsRouter);
app.use('/api/bookings', bookingsRouter);

// Головна сторінка
app.get('/', (req, res) => {
    res.json({
        message: 'Ticket Booking API',
        endpoints: {
            health: 'GET /health',
            events: 'GET /api/events, POST /api/events',
            bookings: 'GET /api/bookings, POST /api/bookings'
        }
    });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
});