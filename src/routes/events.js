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

// Отримати всі події
router.get('/', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM events WHERE status = $1 ORDER BY date', ['published']);
        res.json(result.rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Отримати одну подію
router.get('/:id', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM events WHERE id = $1', [req.params.id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Event not found' });
        }
        res.json(result.rows[0]);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Створити подію
router.post('/', async (req, res) => {
    const { title, description, date, location, total_tickets, price } = req.body;

    try {
        const result = await pool.query(
            `INSERT INTO events (title, description, date, location, total_tickets, available_tickets, price, status)
       VALUES ($1, $2, $3, $4, $5, $5, $6, 'published')
       RETURNING *`,
            [title, description, date, location, total_tickets, price]
        );
        res.status(201).json(result.rows[0]);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;