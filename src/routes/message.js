import express from 'express';
import db from '../db.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// Send message
router.post('/', protect, async (req, res) => {
    const { receiverId, ciphertext } = req.body;
    try {
        await db.query('INSERT INTO messages (sender_id, receiver_id, ciphertext) VALUES (?, ?, ?)', [req.user.id, receiverId, ciphertext]);
        res.status(201).json({ message: 'Sent' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Get conversation
router.get('/:otherId', protect, async (req, res) => {
    try {
        const [msgs] = await db.query(
            'SELECT * FROM messages WHERE (sender_id=? AND receiver_id=?) OR (sender_id=? AND receiver_id=?) ORDER BY timestamp',
            [req.user.id, req.params.otherId, req.params.otherId, req.user.id]
        );
        res.json(msgs);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

export default router;
