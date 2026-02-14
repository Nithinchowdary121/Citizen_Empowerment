import express from 'express';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';

const router = express.Router();

// --- Signup Route ---
router.post('/signup', async (req, res) => {
  try {
    const { email, password, role } = req.body;
    if (!email || !password)
      return res.status(400).json({ error: 'Email and password are required' });
    if (typeof email !== 'string' || !email.trim())
      return res.status(400).json({ error: 'Please enter a valid email' });
    if (password.length < 6)
      return res.status(400).json({ error: 'Password must be at least 6 characters' });

    const normalizedEmail = String(email).trim().toLowerCase();
    // Case-insensitive check so we don't create duplicate accounts (e.g. Test@mail.com vs test@mail.com)
    const existing = await User.findOne({ email: { $regex: new RegExp(`^${normalizedEmail.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') } });
    if (existing)
      return res.status(400).json({ error: 'An account with this email already exists. Please log in instead.' });

    const hashed = await bcrypt.hash(password, 10);
    const newUser = new User({ email: normalizedEmail, password: hashed, role: role || 'citizen' });
    await newUser.save();

    res.status(201).json({ message: 'Account created successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// --- Login Route ---
router.post('/login', async (req, res) => {
  try {
    const { email, password, role } = req.body;
    if (role === 'admin') {
      const adminPass = process.env.ADMIN_PASSWORD;
      if (!adminPass) {
        console.error('ADMIN_PASSWORD is not set in .env');
        return res.status(500).json({ error: 'Admin login not configured' });
      }
      if (password === adminPass) {
        return res.json({ message: 'Admin login successful' });
      }
      return res.status(401).json({ error: 'Invalid admin password' });
    }

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ email: { $regex: new RegExp(`^${normalizedEmail.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') } });
    if (!user)
      return res.status(400).json({ error: 'User not found' });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch)
      return res.status(401).json({ error: 'Incorrect password' });

    res.json({ message: 'Login successful' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;