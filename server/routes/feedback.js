import express from 'express';
import Feedback from '../models/Feedback.js';

const router = express.Router();

// Create new feedback
router.post('/', async (req, res) => {
  try {
    const { title, description, category, userEmail } = req.body;
    const feedback = new Feedback({
      title,
      description,
      category,
      userEmail
    });
    await feedback.save();
    res.status(201).json(feedback);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error creating feedback' });
  }
});

// Get all feedback with enhanced filtering
router.get('/', async (req, res) => {
  try {
    const { category, status, search, dateFrom, dateTo } = req.query;
    const query = {};
    
    // Basic filters
    if (category) query.category = category;
    if (status) query.status = status;
    
    // Search functionality
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { userEmail: { $regex: search, $options: 'i' } }
      ];
    }
    
    // Date range filter
    if (dateFrom || dateTo) {
      query.createdAt = {};
      if (dateFrom) query.createdAt.$gte = new Date(dateFrom);
      if (dateTo) query.createdAt.$lte = new Date(dateTo);
    }
    
    const feedback = await Feedback.find(query).sort({ createdAt: -1 });
    res.json(feedback);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error fetching feedback' });
  }
});

// Get feedback by IDs
router.get('/byIds', async (req, res) => {
  try {
    const ids = req.query.ids ? req.query.ids.split(',') : [];
    const feedback = await Feedback.find({
      '_id': { $in: ids }
    }).sort({ createdAt: -1 });
    res.json(feedback);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error fetching feedback' });
  }
});

// Update feedback status
router.patch('/:id/status', async (req, res) => {
  try {
    const { status } = req.body;
    const feedback = await Feedback.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );
    res.json(feedback);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error updating feedback status' });
  }
});

// Delete feedback
router.delete('/:id', async (req, res) => {
  try {
    await Feedback.findByIdAndDelete(req.params.id);
    res.json({ message: 'Feedback deleted successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error deleting feedback' });
  }
});

export default router;