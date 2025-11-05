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

    const existing = await User.findOne({ email });
    if (existing)
      return res.status(400).json({ error: 'User already exists' });

    const hashed = await bcrypt.hash(password, 10);
    const newUser = new User({ email, password: hashed, role: role || 'citizen' });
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
    console.log('Login attempt:', { email, role }); // log attempt

    if (role === 'admin') {
      // Check admin
      if (password === process.env.ADMIN_PASSWORD) {
        return res.json({ message: 'Admin login successful' });
      } else {
        return res.status(401).json({ error: 'Invalid admin password' });
      }
    }

    const user = await User.findOne({ email });
    console.log('User found:', user ? 'yes' : 'no'); // log user found status
    
    if (!user) {
      return res.status(400).json({ error: 'User not found - please signup first' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    console.log('Password match:', isMatch ? 'yes' : 'no'); // log password match
    
    if (!isMatch) {
      return res.status(401).json({ error: 'Incorrect password' });
    }

    res.json({ message: 'Login successful' });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Server error: ' + err.message });
  }
});

export default router;