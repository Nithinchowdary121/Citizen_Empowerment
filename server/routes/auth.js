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
    console.log('Login attempt:', { email, role, password: '[redacted]' }); // log attempt

    if (role === 'admin') {
      console.log('Admin login attempt');
      if (password !== process.env.ADMIN_PASSWORD) {
        console.log('Invalid admin credentials');
        return res.status(401).json({ error: 'Invalid admin credentials' });
      }
      // Ensure admin user exists
      let adminUser = await User.findOne({ email, role: 'admin' });
      if (!adminUser) {
        console.log('Admin user not found, creating new one');
        const hashed = await bcrypt.hash(password, 10);
        adminUser = new User({ email, password: hashed, role: 'admin' });
        await adminUser.save();
        console.log('Admin user created');
      }
      // After creating or finding the admin user, proceed with login
      console.log('Admin login successful');
      return res.json({ message: 'Admin login successful' });
    }

    console.log('Citizen login attempt');
    const user = await User.findOne({ email });
    console.log('User found:', user ? 'yes' : 'no'); // log user found status
    
    if (!user) {
      console.log('User not found');
      return res.status(400).json({ error: 'User not found - please signup first' });
    }

    console.log('Comparing passwords');
    const isMatch = await bcrypt.compare(password, user.password);
    console.log('Password match:', isMatch ? 'yes' : 'no'); // log password match
    
    if (!isMatch) {
      console.log('Incorrect password');
      return res.status(401).json({ error: 'Incorrect password' });
    }

    console.log('Citizen login successful');
    res.json({ message: 'Login successful' });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Server error: ' + err.message });
  }
});

export default router;