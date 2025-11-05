// index.js
import express from 'express';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import cors from 'cors';

import authRoutes from './routes/auth.js';
import feedbackRoutes from './routes/feedback.js';
import surveyRoutes from './routes/surveys.js';

import Survey from './models/Survey.js';
import Feedback from './models/Feedback.js';
import Response from './models/Response.js';  // assume you created a models/Response.js

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

// --- Seed initial data function ---
async function seedInitialData() {
  try {
    // Clear existing surveys to ensure a clean slate
    await Survey.deleteMany({});
    await Response.deleteMany({});
    await Feedback.deleteMany({});
    console.log('Cleared existing surveys, responses, and feedback.');

    const surveys = [
      {
        title: 'Community Services Satisfaction',
        description: 'Tell us how satisfied you are with local community services.',
        questions: [
          { text: 'How satisfied are you with waste collection?', type: 'rating' },
          { text: 'How satisfied are you with public transport?', type: 'rating' },
          { text: 'Any suggestions to improve services?', type: 'text' }
        ],
        createdAt: new Date()
      },
      {
        title: 'Local Infrastructure Needs',
        description: 'Help us prioritise infrastructure projects.',
        questions: [
          { text: 'Which area needs the most attention?', type: 'choice', options: ['Roads','Parks','Lighting','Drainage'] },
          { text: 'Rate urgency (1 low-5 high)', type: 'rating' },
          { text: 'Comments', type: 'text' }
        ],
        createdAt: new Date()
      }
    ];
    const savedSurveys = await Survey.insertMany(surveys);
    console.log(`Created ${savedSurveys.length} initial surveys.`);

    const feedbacks = [
      {
        title: 'Street Light Issue',
        description: 'Street lights not working on Main St',
        category: 'infrastructure',
        userEmail: 'test@citizen.com',
        createdAt: new Date()
      },
      {
        title: 'Park Maintenance',
        description: 'Central park needs cleaning',
        category: 'services',
        userEmail: 'test@citizen.com',
        createdAt: new Date()
      }
    ];
    await Feedback.insertMany(feedbacks);
    console.log('Created test feedback items');

    if (savedSurveys.length > 0) {
      const responses = [
        {
          surveyId: savedSurveys[0]._id,
          userEmail: 'test@citizen.com',
          answers: [
            { questionIndex: 0, answer: '4' },
            { questionIndex: 1, answer: 'Service is good but can improve frequency' }
          ],
          submittedAt: new Date()
        },
        {
          surveyId: savedSurveys[0]._id,
          userEmail: 'citizen2@test.com',
          answers: [
            { questionIndex: 0, answer: '5' },
            { questionIndex: 1, answer: 'Very satisfied with the service' }
          ],
          submittedAt: new Date()
        }
      ];
      await Response.insertMany(responses);
      console.log('Created test survey responses');
    }
  } catch (err) {
    console.error('Error in seedInitialData:', err);
  }
}

// --- Connect to MongoDB ---
const MONGO_URI = process.env.MONGO_URI;
if (!MONGO_URI) {
  console.error('Missing MONGO_URI in environment');
  process.exit(1);
}

mongoose.connect(MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true
})
.then(async () => {
  console.log('MongoDB connected successfully');
  
  const collections = await mongoose.connection.db.listCollections().toArray();
  console.log('Existing collections:', collections.map(c => c.name));
  
  await seedInitialData();
})
.catch(err => {
  console.error('MongoDB connection error:', err);
  process.exit(1);
});

// --- Routes ---
app.use('/api/auth', authRoutes);
app.use('/api/feedback', feedbackRoutes);
app.use('/api/surveys', surveyRoutes);

// Response endpoints
app.get('/api/responses', async (req, res) => {
  try {
    const responses = await Response.find()
      .populate('surveyId', 'title')
      .sort({ submittedAt: -1 });
    return res.json(responses);
  } catch (err) {
    console.error('Error fetching responses:', err);
    return res.status(500).json({ error: 'Error fetching responses' });
  }
});

app.delete('/api/responses/:id', async (req, res) => {
  try {
    const deleted = await Response.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Response not found' });
    }
    return res.json({ message: 'Response deleted successfully' });
  } catch (err) {
    console.error('Error deleting response:', err);
    return res.status(500).json({ error: 'Error deleting response' });
  }
});

// Reports endpoint
app.get('/api/reports/summary', async (req, res) => {
  try {
    const now = new Date();
    const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);

    const totalFeedback = await Feedback.countDocuments();
    const lastMonthFeedback = await Feedback.countDocuments({
      createdAt: { $gte: lastMonth, $lt: now }
    });

    const totalSurveys = await Survey.countDocuments();
    const newSurveys = await Survey.countDocuments({
      createdAt: { $gte: lastMonth }
    });

    const totalResponses = await Response.countDocuments();
    const lastMonthResponses = await Response.countDocuments({
      submittedAt: { $gte: lastMonth, $lt: now }
    });

    // For example purposes
    const feedbackChangePercent = totalFeedback === 0 ? 0 : (lastMonthFeedback / totalFeedback * 100).toFixed(2);
    const responseChangePercent = totalResponses === 0 ? 0 : (lastMonthResponses / totalResponses * 100).toFixed(2);

    return res.json({
      totalFeedback,
      lastMonthFeedback,
      totalSurveys,
      newSurveys,
      totalResponses,
      lastMonthResponses,
      feedbackChangePercent,
      responseChangePercent
    });
  } catch (err) {
    console.error('Error generating reports:', err);
    return res.status(500).json({ error: 'Error generating reports' });
  }
});

app.get('/', (req, res) => {
  res.send('Citizen Voice API running');
});

// --- Start server ---
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
