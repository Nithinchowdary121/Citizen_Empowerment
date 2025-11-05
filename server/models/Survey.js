import mongoose from 'mongoose';

const surveySchema = new mongoose.Schema({
  title: {
    type: String,
    required: true
  },
  description: String,
  questions: [{
    text: String,
    type: {
      type: String,
      enum: ['text', 'choice', 'rating'],
      default: 'text'
    },
    options: [String] // For choice questions
  }],
  createdAt: {
    type: Date,
    default: Date.now
  }
});

const responseSchema = new mongoose.Schema({
  surveyId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Survey',
    required: true
  },
  userEmail: {
    type: String,
    required: true
  },
  answers: [{
    questionIndex: Number,
    answer: String
  }],
  submittedAt: {
    type: Date,
    default: Date.now
  }
});

const Survey = mongoose.model('Survey', surveySchema);

export default Survey;