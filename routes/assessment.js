const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const Assessment = require('../models/Assessment');
const { protect } = require('../middleware/auth');
const logger = require('../utils/logger');

// PHQ-9 questions
const PHQ9_QUESTIONS = [
  'Little interest or pleasure in doing things',
  'Feeling down, depressed, or hopeless',
  'Trouble falling or staying asleep, or sleeping too much',
  'Feeling tired or having little energy',
  'Poor appetite or overeating',
  'Feeling bad about yourself — or that you are a failure or have let yourself or your family down',
  'Trouble concentrating on things, such as reading the newspaper or watching television',
  'Moving or speaking so slowly that other people could have noticed? Or the opposite — being so fidgety or restless that you have been moving around a lot more than usual',
  'Thoughts that you would be better off dead, or of hurting yourself in some way'
];

// GAD-7 questions
const GAD7_QUESTIONS = [
  'Feeling nervous, anxious, or on edge',
  'Not being able to stop or control worrying',
  'Worrying too much about different things',
  'Trouble relaxing',
  'Being so restless that it is hard to sit still',
  'Becoming easily annoyed or irritable',
  'Feeling afraid, as if something awful might happen'
];

const ANSWER_LABELS = ['Not at all', 'Several days', 'More than half the days', 'Nearly every day'];

// Get assessment questions
router.get('/questions/:type', protect, (req, res) => {
  const { type } = req.params;

  if (type === 'PHQ-9') {
    return res.json({
      type: 'PHQ-9',
      title: 'Depression Screening (PHQ-9)',
      description: 'Over the last 2 weeks, how often have you been bothered by any of the following problems?',
      questions: PHQ9_QUESTIONS.map((q, i) => ({ index: i, question: q })),
      answerOptions: ANSWER_LABELS.map((label, i) => ({ value: i, label })),
      note: 'This is a screening tool, not a diagnosis. Results should be discussed with a healthcare provider.'
    });
  }

  if (type === 'GAD-7') {
    return res.json({
      type: 'GAD-7',
      title: 'Anxiety Screening (GAD-7)',
      description: 'Over the last 2 weeks, how often have you been bothered by the following problems?',
      questions: GAD7_QUESTIONS.map((q, i) => ({ index: i, question: q })),
      answerOptions: ANSWER_LABELS.map((label, i) => ({ value: i, label })),
      note: 'This is a screening tool, not a diagnosis. Results should be discussed with a healthcare provider.'
    });
  }

  res.status(400).json({ error: 'Invalid assessment type. Use PHQ-9 or GAD-7' });
});

// Submit assessment responses
router.post('/submit', protect, [
  body('type').isIn(['PHQ-9', 'GAD-7']).withMessage('Invalid assessment type'),
  body('responses').isArray({ min: 7, max: 9 }).withMessage('Invalid number of responses'),
  body('responses.*.questionIndex').isInt({ min: 0, max: 8 }).withMessage('Invalid question index'),
  body('responses.*.answer').isInt({ min: 0, max: 3 }).withMessage('Answer must be 0-3')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ error: 'Validation failed', details: errors.array() });
    }

    const { type, responses } = req.body;

    const expectedCount = type === 'PHQ-9' ? 9 : 7;
    if (responses.length !== expectedCount) {
      return res.status(400).json({ error: `${type} requires exactly ${expectedCount} responses` });
    }

    const totalScore = responses.reduce((sum, r) => sum + r.answer, 0);

    let severityData;
    if (type === 'PHQ-9') {
      severityData = Assessment.calculatePHQ9Severity(totalScore);
    } else {
      severityData = Assessment.calculateGAD7Severity(totalScore);
    }

    const questions = type === 'PHQ-9' ? PHQ9_QUESTIONS : GAD7_QUESTIONS;
    const fullResponses = responses.map(r => ({
      questionIndex: r.questionIndex,
      question: questions[r.questionIndex],
      answer: r.answer,
      answerLabel: ANSWER_LABELS[r.answer]
    }));

    const professionalHelpSuggested =
      (type === 'PHQ-9' && totalScore >= 10) ||
      (type === 'GAD-7' && totalScore >= 10);

    const suicidalIdeationResponse = type === 'PHQ-9' ? responses.find(r => r.questionIndex === 8) : null;
    const suicidalIdeationScore = suicidalIdeationResponse ? suicidalIdeationResponse.answer : 0;

    const assessment = new Assessment({
      userId: req.userId,
      type,
      responses: fullResponses,
      totalScore,
      severity: severityData.severity,
      interpretation: severityData.interpretation,
      recommendation: severityData.recommendation,
      professionalHelpSuggested
    });

    await assessment.save();

    logger.info(`Assessment completed: user=${req.userId}, type=${type}, score=${totalScore}, severity=${severityData.severity}`);

    const responseData = {
      message: 'Assessment completed',
      result: {
        type,
        totalScore,
        maxScore: type === 'PHQ-9' ? 27 : 21,
        severity: severityData.severity,
        interpretation: severityData.interpretation,
        recommendation: severityData.recommendation,
        professionalHelpSuggested
      }
    };

// Add crisis warning for self-harm signal
    if (suicidalIdeationScore > 0) {
      responseData.urgentWarning = {
        message: 'Your response to question 9 indicates you may be having thoughts of self-harm. Please reach out for immediate support.',
        resources: {
          crisis: '988 Suicide & Crisis Lifeline: Call or Text 988',
          text: 'Crisis Text Line: Text HOME to 741741',
          emergency: 'Emergency: 911'
        }
      };
    }

    res.status(201).json(responseData);

  } catch (error) {
    logger.error('Assessment submission error:', error);
    res.status(500).json({ error: 'Failed to submit assessment' });
  }
});

// Get assessment history
router.get('/history', protect, async (req, res) => {
  try {
    const { type } = req.query;
    const history = await Assessment.getHistory(req.userId, type || null, 10);

    res.json({ history });
  } catch (error) {
    res.status(500).json({ error: 'Failed to retrieve assessment history' });
  }
});

// Get latest assessment by type
router.get('/latest/:type', protect, async (req, res) => {
  try {
    const { type } = req.params;
    if (!['PHQ-9', 'GAD-7'].includes(type)) {
      return res.status(400).json({ error: 'Invalid assessment type' });
    }

    const latest = await Assessment.findOne({ userId: req.userId, type })
      .sort({ completedAt: -1 })
      .lean();

    res.json({ assessment: latest || null });
  } catch (error) {
    res.status(500).json({ error: 'Failed to retrieve assessment' });
  }
});

module.exports = router;
