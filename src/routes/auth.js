import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import db, { initDb } from '../db.js';

const router = express.Router();
const SECRET = process.env.JWT_SECRET || 'secret';

// Initialize Database Table route
router.get('/init', async (req, res) => {
    try {
        await initDb();
        res.json({ message: 'Database ready' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Register
router.post('/register', async (req, res) => {
    const { username, password, publicKey } = req.body;
    try {
        const hash = await bcrypt.hash(password, 10);
        await db.query('INSERT INTO users (username, password_hash, public_key) VALUES (?, ?, ?)', [username, hash, publicKey]);
        res.status(201).json({ message: 'User created' });
    } catch (err) {
        const error = err.code === 'ER_DUP_ENTRY' ? 'Username taken' : err.message;
        res.status(400).json({ error });
    }
});

// Login
router.post('/login', async (req, res) => {
    const { username, password } = req.body;
    try {
        const [rows] = await db.query('SELECT * FROM users WHERE username = ?', [username]);
        const user = rows[0];

        if (user && await bcrypt.compare(password, user.password_hash)) {
            const token = jwt.sign({ id: user.id, username: user.username }, SECRET);
            return res.json({ token, user: { id: user.id, username: user.username } });
        }
        res.status(401).json({ error: 'Auth failed' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

export default router;
