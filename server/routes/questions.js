import express from 'express';
import Question from '../models/Question.js';
import { authenticateToken, optionalAuth } from '../middleware/auth.js';
import { generateQuestion } from '../services/aiService.js';

const router = express.Router();

/**
 * @route   GET /api/questions
 * @desc    Get interview questions (AI-generated or from database)
 * @access  Private
 */
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { type, difficulty, category, ai = 'true' } = req.query;

    // Validate question type
    if (type && !['coding', 'hr'].includes(type)) {
      return res.status(400).json({
        error: 'Invalid Question Type',
        message: 'Question type must be either "coding" or "hr"'
      });
    }

    // Validate difficulty
    if (difficulty && !['easy', 'medium', 'hard'].includes(difficulty)) {
      return res.status(400).json({
        error: 'Invalid Difficulty',
        message: 'Difficulty must be either "easy", "medium", or "hard"'
      });
    }

    let question;

    if (ai === 'true') {
      // Generate AI question
      try {
        const aiQuestion = await generateQuestion(type || 'coding', difficulty || 'medium', category);
        
        // Save AI-generated question to database
        question = new Question(aiQuestion);
        await question.save();
        
        console.log(`✅ AI question generated and saved: ${question._id}`);
      } catch (aiError) {
        console.error('AI question generation failed:', aiError);
        
        // Fallback to database question
        question = await Question.getRandomQuestion(type || 'coding', difficulty);
        
        if (!question) {
          return res.status(404).json({
            error: 'No Questions Available',
            message: `No ${type || 'coding'} questions found${difficulty ? ` with difficulty ${difficulty}` : ''}`
          });
        }
      }
    } else {
      // Get question from database only
      question = await Question.getRandomQuestion(type || 'coding', difficulty);
      
      if (!question) {
        return res.status(404).json({
          error: 'No Questions Available',
          message: `No ${type || 'coding'} questions found${difficulty ? ` with difficulty ${difficulty}` : ''}`
        });
      }
    }

    res.json({
      message: 'Question retrieved successfully',
      question: {
        id: question._id,
        text: question.text,
        type: question.type,
        difficulty: question.difficulty,
        category: question.category,
        constraints: question.constraints,
        examples: question.examples,
        context: question.context,
        followUpQuestions: question.followUpQuestions,
        tags: question.tags
      }
    });

  } catch (error) {
    console.error('Question retrieval error:', error);
    res.status(500).json({
      error: 'Server Error',
      message: 'Failed to retrieve question'
    });
  }
});

/**
 * @route   GET /api/questions/list
 * @desc    Get list of questions by type and difficulty
 * @access  Private
 */
router.get('/list', authenticateToken, async (req, res) => {
  try {
    const { type, difficulty, limit = 10, page = 1 } = req.query;
    
    // Validate parameters
    if (type && !['coding', 'hr'].includes(type)) {
      return res.status(400).json({
        error: 'Invalid Question Type',
        message: 'Question type must be either "coding" or "hr"'
      });
    }

    if (difficulty && !['easy', 'medium', 'hard'].includes(difficulty)) {
      return res.status(400).json({
        error: 'Invalid Difficulty',
        message: 'Difficulty must be either "easy", "medium", or "hard"'
      });
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    // Get questions from database
    const questions = await Question.getQuestionsByType(type, parseInt(limit), difficulty);
    const total = await Question.countDocuments({ 
      type: type || { $in: ['coding', 'hr'] }, 
      isActive: true 
    });

    res.json({
      message: 'Questions retrieved successfully',
      questions: questions.map(q => ({
        id: q._id,
        text: q.text,
        type: q.type,
        difficulty: q.difficulty,
        category: q.category,
        usageCount: q.usageCount,
        averageRating: q.averageRating,
        tags: q.tags
      })),
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / parseInt(limit)),
        totalQuestions: total,
        hasNext: skip + questions.length < total,
        hasPrev: parseInt(page) > 1
      }
    });

  } catch (error) {
    console.error('Question list error:', error);
    res.status(500).json({
      error: 'Server Error',
      message: 'Failed to retrieve questions list'
    });
  }
});

/**
 * @route   GET /api/questions/:id
 * @desc    Get specific question by ID
 * @access  Private
 */
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    
    const question = await Question.findById(id);
    
    if (!question) {
      return res.status(404).json({
        error: 'Question Not Found',
        message: 'Question with this ID does not exist'
      });
    }

    if (!question.isActive) {
      return res.status(404).json({
        error: 'Question Not Available',
        message: 'This question is no longer available'
      });
    }

    res.json({
      message: 'Question retrieved successfully',
      question: {
        id: question._id,
        text: question.text,
        type: question.type,
        difficulty: question.difficulty,
        category: question.category,
        constraints: question.constraints,
        examples: question.examples,
        context: question.context,
        followUpQuestions: question.followUpQuestions,
        tags: question.tags,
        usageCount: question.usageCount,
        averageRating: question.averageRating
      }
    });

  } catch (error) {
    console.error('Question fetch error:', error);
    
    if (error.name === 'CastError') {
      return res.status(400).json({
        error: 'Invalid ID',
        message: 'Invalid question ID format'
      });
    }
    
    res.status(500).json({
      error: 'Server Error',
      message: 'Failed to retrieve question'
    });
  }
});

/**
 * @route   POST /api/questions/:id/rate
 * @desc    Rate a question
 * @access  Private
 */
router.post('/:id/rate', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { rating } = req.body;

    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({
        error: 'Invalid Rating',
        message: 'Rating must be between 1 and 5'
      });
    }

    const question = await Question.findById(id);
    
    if (!question) {
      return res.status(404).json({
        error: 'Question Not Found',
        message: 'Question with this ID does not exist'
      });
    }

    await question.addRating(rating);

    res.json({
      message: 'Rating submitted successfully',
      question: {
        id: question._id,
        averageRating: question.averageRating,
        totalRatings: question.totalRatings
      }
    });

  } catch (error) {
    console.error('Question rating error:', error);
    
    if (error.name === 'CastError') {
      return res.status(400).json({
        error: 'Invalid ID',
        message: 'Invalid question ID format'
      });
    }
    
    res.status(500).json({
      error: 'Server Error',
      message: 'Failed to submit rating'
    });
  }
});

/**
 * @route   GET /api/questions/stats/overview
 * @desc    Get question statistics overview
 * @access  Private
 */
router.get('/stats/overview', authenticateToken, async (req, res) => {
  try {
    const [codingCount, hrCount] = await Promise.all([
      Question.countDocuments({ type: 'coding', isActive: true }),
      Question.countDocuments({ type: 'hr', isActive: true })
    ]);

    const [codingAvgRating, hrAvgRating] = await Promise.all([
      Question.aggregate([
        { $match: { type: 'coding', isActive: true } },
        { $group: { _id: null, avgRating: { $avg: '$averageRating' } } }
      ]),
      Question.aggregate([
        { $match: { type: 'hr', isActive: true } },
        { $group: { _id: null, avgRating: { $avg: '$averageRating' } } }
      ])
    ]);

    res.json({
      message: 'Statistics retrieved successfully',
      stats: {
        totalQuestions: codingCount + hrCount,
        coding: {
          count: codingCount,
          averageRating: Math.round((codingAvgRating[0]?.avgRating || 0) * 10) / 10
        },
        hr: {
          count: hrCount,
          averageRating: Math.round((hrAvgRating[0]?.avgRating || 0) * 10) / 10
        }
      }
    });

  } catch (error) {
    console.error('Statistics error:', error);
    res.status(500).json({
      error: 'Server Error',
      message: 'Failed to retrieve statistics'
    });
  }
});

export default router; 