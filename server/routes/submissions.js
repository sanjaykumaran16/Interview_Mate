import express from 'express';
import Submission from '../models/Submission.js';
import Question from '../models/Question.js';
import User from '../models/User.js';
import { authenticateToken } from '../middleware/auth.js';
import { generateCodingFeedback, generateHRFeedback } from '../services/aiService.js';

const router = express.Router();

/**
 * @route   POST /api/submissions
 * @desc    Submit an interview answer (coding or HR)
 * @access  Private
 */
router.post('/', authenticateToken, async (req, res) => {
  try {
    // Handle multipart form data for audio files
    const upload = req.app.locals.upload;
    
    upload.single('audio')(req, res, async (err) => {
      if (err) {
        return res.status(400).json({
          error: 'File Upload Error',
          message: err.message
        });
      }

      try {
        const { questionId, answer, questionType, timeSpent = 0 } = req.body;
        const audioFile = req.file;

        // Debug logging
        console.log('Received submission data:', {
          questionId,
          answer,
          questionType,
          timeSpent,
          hasAudioFile: !!audioFile,
          audioFileDetails: audioFile ? {
            mimetype: audioFile.mimetype,
            size: audioFile.size,
            originalname: audioFile.originalname
          } : null
        });

        // Validation
        if (!questionId || !questionType) {
          return res.status(400).json({
            error: 'Missing Required Fields',
            message: 'Question ID and question type are required'
          });
        }

        if (!['coding', 'hr'].includes(questionType)) {
          return res.status(400).json({
            error: 'Invalid Question Type',
            message: 'Question type must be either "coding" or "hr"'
          });
        }

        // Verify question exists
        const question = await Question.findById(questionId);
        if (!question) {
          return res.status(404).json({
            error: 'Question Not Found',
            message: 'Question with this ID does not exist'
          });
        }

        if (!question.isActive) {
          return res.status(400).json({
            error: 'Question Not Available',
            message: 'This question is no longer available'
          });
        }

        // Validate content based on question type
        if (questionType === 'coding') {
          const { code, language, difficulty, category } = req.body;
          if (!code) {
            return res.status(400).json({
              error: 'Missing Code',
              message: 'Code is required for coding submissions'
            });
          }
        }

        // Debug validation
        console.log('HR validation check:', {
          questionType,
          answer: answer || 'undefined',
          answerLength: answer ? answer.length : 0,
          hasAudioFile: !!audioFile,
          validationResult: questionType === 'hr' && !answer && !audioFile
        });

        if (questionType === 'hr' && !answer && !audioFile) {
          return res.status(400).json({
            error: 'Missing Answer',
            message: 'Answer (text or voice recording) is required for HR submissions'
          });
        }

        // Create submission
        const submissionData = {
          userId: req.user._id,
          questionId,
          questionType,
          timeSpent
        };

        if (questionType === 'coding') {
          submissionData.code = req.body.code;
          submissionData.language = req.body.language;
          submissionData.difficulty = req.body.difficulty;
          submissionData.category = req.body.category;
        } else {
          submissionData.answer = answer || '';
          if (audioFile) {
            submissionData.audioFile = {
              data: audioFile.buffer,
              contentType: audioFile.mimetype,
              filename: audioFile.originalname
            };
          }
        }

        const submission = new Submission(submissionData);
        await submission.save();

        // Generate AI feedback
        let feedback;
        try {
          if (questionType === 'coding') {
            feedback = await generateCodingFeedback(question.text, req.body.code);
          } else {
            feedback = await generateHRFeedback(question.text, answer || 'Voice recording provided');
          }

          // Update submission with feedback
          await submission.updateFeedback(feedback);
          
          console.log(`✅ AI feedback generated for submission: ${submission._id}`);
        } catch (feedbackError) {
          console.error('AI feedback generation failed:', feedbackError);
          // Continue without AI feedback
        }

        // Update user practice stats
        await User.findByIdAndUpdate(req.user._id, {
          $inc: {
            'practiceStats.totalSubmissions': 1,
            [`practiceStats.${questionType === 'coding' ? 'codingQuestions' : 'hrQuestions'}`]: 1
          }
        });

        // Get updated submission with feedback
        const updatedSubmission = await Submission.findById(submission._id)
          .populate('questionId', 'text type difficulty');

        res.status(201).json({
          message: 'Submission created successfully',
          submission: {
            id: updatedSubmission._id,
            questionId: updatedSubmission.questionId,
            questionType: updatedSubmission.questionType,
            code: updatedSubmission.code,
            answer: updatedSubmission.answer,
            feedback: updatedSubmission.feedback,
            timeSpent: updatedSubmission.timeSpent,
            status: updatedSubmission.status,
            createdAt: updatedSubmission.createdAt,
            hasAudio: !!updatedSubmission.audioFile
          }
        });

      } catch (error) {
        console.error('Submission creation error:', error);
        
        if (error.name === 'ValidationError') {
          return res.status(400).json({
            error: 'Validation Error',
            message: error.message
          });
        }
        
        if (error.name === 'CastError') {
          return res.status(400).json({
            error: 'Invalid ID',
            message: 'Invalid question ID format'
          });
        }
        
        res.status(500).json({
          error: 'Server Error',
          message: 'Failed to create submission'
        });
      }
    });

  } catch (error) {
    console.error('Route error:', error);
    res.status(500).json({
      error: 'Server Error',
      message: 'Failed to process submission'
    });
  }
});

/**
 * @route   GET /api/submissions
 * @desc    Get user's submissions with filtering and pagination
 * @access  Private
 */
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { 
      questionType, 
      status, 
      limit = 20, 
      page = 1,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    const options = {
      questionType: questionType || null,
      status: status || null,
      limit: parseInt(limit),
      skip: (parseInt(page) - 1) * parseInt(limit),
      sortBy,
      sortOrder
    };

    const submissions = await Submission.getUserSubmissions(req.user._id, options);
    const total = await Submission.countDocuments({ userId: req.user._id });

    res.json({
      message: 'Submissions retrieved successfully',
      submissions: submissions.map(sub => ({
        id: sub._id,
        questionId: sub.questionId,
        questionType: sub.questionType,
        code: sub.code,
        answer: sub.answer,
        feedback: sub.feedback,
        timeSpent: sub.timeSpent,
        status: sub.status,
        createdAt: sub.createdAt,
        question: sub.questionId ? {
          id: sub.questionId._id,
          text: sub.questionId.text,
          type: sub.questionId.type,
          difficulty: sub.questionId.difficulty
        } : null
      })),
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / parseInt(limit)),
        totalSubmissions: total,
        hasNext: options.skip + submissions.length < total,
        hasPrev: parseInt(page) > 1
      }
    });

  } catch (error) {
    console.error('Submissions retrieval error:', error);
    res.status(500).json({
      error: 'Server Error',
      message: 'Failed to retrieve submissions'
    });
  }
});

/**
 * @route   GET /api/submissions/:id
 * @desc    Get specific submission by ID
 * @access  Private
 */
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    
    const submission = await Submission.findById(id)
      .populate('questionId', 'text type difficulty category constraints examples context followUpQuestions')
      .populate('userId', 'name email');
    
    if (!submission) {
      return res.status(404).json({
        error: 'Submission Not Found',
        message: 'Submission with this ID does not exist'
      });
    }

    // Check if user owns this submission or is admin
    if (submission.userId._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        error: 'Access Denied',
        message: 'You can only view your own submissions'
      });
    }

    res.json({
      message: 'Submission retrieved successfully',
      submission: {
        id: submission._id,
        questionId: submission.questionId,
        questionType: submission.questionType,
        code: submission.code,
        answer: submission.answer,
        feedback: submission.feedback,
        timeSpent: submission.timeSpent,
        status: submission.status,
        createdAt: submission.createdAt,
        question: submission.questionId,
        user: {
          id: submission.userId._id,
          name: submission.userId.name,
          email: submission.userId.email
        }
      }
    });

  } catch (error) {
    console.error('Submission fetch error:', error);
    
    if (error.name === 'CastError') {
      return res.status(400).json({
        error: 'Invalid ID',
        message: 'Invalid submission ID format'
      });
    }
    
    res.status(500).json({
      error: 'Server Error',
      message: 'Failed to retrieve submission'
    });
  }
});

/**
 * @route   PUT /api/submissions/:id
 * @desc    Update submission (e.g., add self-rating, tags)
 * @access  Private
 */
router.put('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { selfRating, tags } = req.body;
    
    const submission = await Submission.findById(id);
    
    if (!submission) {
      return res.status(404).json({
        error: 'Submission Not Found',
        message: 'Submission with this ID does not exist'
      });
    }

    // Check if user owns this submission
    if (submission.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        error: 'Access Denied',
        message: 'You can only update your own submissions'
      });
    }

    // Update allowed fields
    const updates = {};
    if (selfRating !== undefined && selfRating >= 1 && selfRating <= 5) {
      updates.selfRating = selfRating;
    }
    
    if (tags && Array.isArray(tags)) {
      updates.tags = tags;
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        error: 'No Updates',
        message: 'No valid updates provided'
      });
    }

    const updatedSubmission = await Submission.findByIdAndUpdate(
      id,
      updates,
      { new: true, runValidators: true }
    ).populate('questionId', 'text type difficulty');

    res.json({
      message: 'Submission updated successfully',
      submission: {
        id: updatedSubmission._id,
        questionId: updatedSubmission.questionId,
        questionType: updatedSubmission.questionType,
        code: updatedSubmission.code,
        answer: updatedSubmission.answer,
        feedback: updatedSubmission.feedback,
        timeSpent: updatedSubmission.timeSpent,
        status: updatedSubmission.status,
        selfRating: updatedSubmission.selfRating,
        tags: updatedSubmission.tags,
        createdAt: updatedSubmission.createdAt
      }
    });

  } catch (error) {
    console.error('Submission update error:', error);
    
    if (error.name === 'CastError') {
      return res.status(400).json({
        error: 'Invalid ID',
        message: 'Invalid submission ID format'
      });
    }
    
    if (error.name === 'ValidationError') {
      return res.status(400).json({
        error: 'Validation Error',
        message: error.message
      });
    }
    
    res.status(500).json({
      error: 'Server Error',
      message: 'Failed to update submission'
    });
  }
});

/**
 * @route   DELETE /api/submissions/:id
 * @desc    Archive a submission (soft delete)
 * @access  Private
 */
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    
    const submission = await Submission.findById(id);
    
    if (!submission) {
      return res.status(404).json({
        error: 'Submission Not Found',
        message: 'Submission with this ID does not exist'
      });
    }

    // Check if user owns this submission
    if (submission.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        error: 'Access Denied',
        message: 'You can only archive your own submissions'
      });
    }

    await submission.archive();

    res.json({
      message: 'Submission archived successfully'
    });

  } catch (error) {
    console.error('Submission archive error:', error);
    
    if (error.name === 'CastError') {
      return res.status(400).json({
        error: 'Invalid ID',
        message: 'Invalid submission ID format'
      });
    }
    
    res.status(500).json({
      error: 'Server Error',
      message: 'Failed to archive submission'
    });
  }
});

/**
 * @route   GET /api/submissions/stats/overview
 * @desc    Get user's submission statistics
 * @access  Private
 */
router.get('/stats/overview', authenticateToken, async (req, res) => {
  try {
    const stats = await Submission.getUserStats(req.user._id);
    
    res.json({
      message: 'Statistics retrieved successfully',
      stats
    });

  } catch (error) {
    console.error('Statistics error:', error);
    res.status(500).json({
      error: 'Server Error',
      message: 'Failed to retrieve statistics'
    });
  }
});

/**
 * @route   GET /api/submissions/:id/audio
 * @desc    Get audio file for a submission
 * @access  Private
 */
router.get('/:id/audio', authenticateToken, async (req, res) => {
  try {
    const submission = await Submission.findById(req.params.id);
    
    if (!submission) {
      return res.status(404).json({
        error: 'Submission Not Found',
        message: 'Submission with this ID does not exist'
      });
    }
    
    // Check if user owns this submission
    if (submission.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        error: 'Access Denied',
        message: 'You can only access your own submissions'
      });
    }
    
    if (!submission.audioFile || !submission.audioFile.data) {
      return res.status(404).json({
        error: 'Audio Not Found',
        message: 'This submission does not have an audio file'
      });
    }
    
    // Set appropriate headers for audio file
    res.set({
      'Content-Type': submission.audioFile.contentType || 'audio/wav',
      'Content-Disposition': `inline; filename="${submission.audioFile.filename || 'recording.wav'}"`,
      'Content-Length': submission.audioFile.data.length
    });
    
    res.send(submission.audioFile.data);
    
  } catch (error) {
    console.error('Audio retrieval error:', error);
    
    if (error.name === 'CastError') {
      return res.status(400).json({
        error: 'Invalid ID',
        message: 'Invalid submission ID format'
      });
    }
    
    res.status(500).json({
      error: 'Server Error',
      message: 'Failed to retrieve audio file'
    });
  }
});

export default router; 