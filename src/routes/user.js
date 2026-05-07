import express from 'express';
import db from '../db.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// Get other users
router.get('/', protect, async (req, res) => {
    try {
        const [users] = await db.query('SELECT id, username, public_key FROM users WHERE id != ?', [req.user.id]);
        res.json(users);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

export default router;
