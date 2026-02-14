import express from 'express';
import Survey from '../models/Survey.js';
import Response from '../models/Response.js';
import Feedback from '../models/Feedback.js';
import adminOnly from '../middleware/adminAuth.js';

const router = express.Router();

// Create new survey (admin only)
router.post('/', adminOnly, async (req, res) => {
  console.log('Survey creation attempt:', req.body);
  try {
    const { title, description, questions } = req.body;
    const survey = new Survey({
      title,
      description,
      questions
    });
    await survey.save();
    console.log('Survey created successfully:', survey);
    res.status(201).json(survey);
  } catch (err) {
    console.error('Error creating survey:', err);
    res.status(500).json({ error: 'Error creating survey' });
  }
});

// Get all surveys
router.get('/', async (req, res) => {
  try {
    const surveys = await Survey.find().sort({ createdAt: -1 });
    res.json(surveys);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get a single survey
router.get('/:id', async (req, res) => {
  try {
    const survey = await Survey.findById(req.params.id);
    if (!survey) return res.status(404).json({ message: 'Survey not found' });
    res.json(survey);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Submit a response to a survey
router.post('/:id/responses', async (req, res) => {
  const { userEmail, answers } = req.body;

  if (!userEmail || !answers) {
    return res.status(400).json({ message: 'Email and answers are required' });
  }

  try {
    const survey = await Survey.findById(req.params.id);
    if (!survey) return res.status(404).json({ message: 'Survey not found' });

    const response = new Response({
      surveyId: req.params.id,
      userEmail,
      answers
    });

    const newResponse = await response.save();
    res.status(201).json(newResponse);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Get responses for a survey
router.get('/:id/responses', async (req, res) => {
  try {
    const responses = await Response.find({ surveyId: req.params.id }).sort({ submittedAt: -1 });
    res.json(responses);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;