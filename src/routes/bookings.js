const express = require('express');
const router = express.Router();
const { Pool } = require('pg');

const pool = new Pool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
});

// Отримати всі бронювання
router.get('/', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM bookings ORDER BY created_at DESC');
        res.json(result.rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Створити бронювання
router.post('/', async (req, res) => {
    const { event_id, user_id, quantity } = req.body;

    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        const eventResult = await client.query(
            'SELECT * FROM events WHERE id = $1 FOR UPDATE',
            [event_id]
        );

        if (eventResult.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({ error: 'Event not found' });
        }

        const event = eventResult.rows[0];

        if (event.available_tickets < quantity) {
            await client.query('ROLLBACK');
            return res.status(400).json({ error: 'Not enough tickets available' });
        }

        const totalPrice = parseFloat(event.price) * quantity;
        const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

        const bookingResult = await client.query(
            `INSERT INTO bookings (event_id, user_id, quantity, total_price, status, expires_at)
       VALUES ($1, $2, $3, $4, 'pending', $5)
       RETURNING *`,
            [event_id, user_id, quantity, totalPrice, expiresAt]
        );

        await client.query(
            'UPDATE events SET available_tickets = available_tickets - $1 WHERE id = $2',
            [quantity, event_id]
        );

        await client.query('COMMIT');
        res.status(201).json(bookingResult.rows[0]);

    } catch (error) {
        await client.query('ROLLBACK');
        res.status(500).json({ error: error.message });
    } finally {
        client.release();
    }
});

module.exports = router;