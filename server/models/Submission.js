import mongoose from 'mongoose';

const submissionSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User ID is required']
  },
  questionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Question',
    required: [true, 'Question ID is required']
  },
  // For coding submissions
  code: {
    type: String,
    required: function() {
      return this.questionType === 'coding';
    },
    trim: true
  },
  // For HR submissions
  answer: {
    type: String,
    required: function() {
      // For HR submissions, either answer text or audio file is required
      if (this.questionType === 'hr') {
        return this.answer || this.audioFile;
      }
      return false;
    },
    trim: true
  },
  // Audio file for HR submissions
  audioFile: {
    data: {
      type: Buffer,
      default: null
    },
    contentType: {
      type: String,
      default: null
    },
    filename: {
      type: String,
      default: null
    }
  },
  // Question type for easier querying
  questionType: {
    type: String,
    required: [true, 'Question type is required'],
    enum: ['coding', 'hr']
  },
  // AI-generated feedback
  feedback: {
    score: {
      type: Number,
      min: 0,
      max: 100,
      default: 0
    },
    comments: {
      type: String,
      default: ''
    },
    strengths: {
      type: [String],
      default: []
    },
    improvements: {
      type: [String],
      default: []
    },
    generatedAt: {
      type: Date,
      default: null
    }
  },
  // User's self-assessment
  selfRating: {
    type: Number,
    min: 1,
    max: 5,
    default: null
  },
  // Time tracking
  timeSpent: {
    type: Number, // in seconds
    default: 0
  },
  // Submission status
  status: {
    type: String,
    enum: ['draft', 'submitted', 'evaluated', 'archived'],
    default: 'submitted'
  },
  // Tags for organization
  tags: {
    type: [String],
    default: []
  }
}, {
  timestamps: true
});

// Indexes for faster queries
submissionSchema.index({ userId: 1, createdAt: -1 });
submissionSchema.index({ questionId: 1 });
submissionSchema.index({ questionType: 1 });
submissionSchema.index({ status: 1 });

// Virtual for question reference
submissionSchema.virtual('question', {
  ref: 'Question',
  localField: 'questionId',
  foreignField: '_id',
  justOne: true
});

// Virtual for user reference
submissionSchema.virtual('user', {
  ref: 'User',
  localField: 'userId',
  foreignField: '_id',
  justOne: true
});

// Ensure virtuals are serialized
submissionSchema.set('toJSON', { virtuals: true });
submissionSchema.set('toObject', { virtuals: true });

// Instance method to update feedback
submissionSchema.methods.updateFeedback = function(feedbackData) {
  this.feedback = {
    ...this.feedback,
    ...feedbackData,
    generatedAt: new Date()
  };
  this.status = 'evaluated';
  return this.save();
};

// Instance method to archive submission
submissionSchema.methods.archive = function() {
  this.status = 'archived';
  return this.save();
};

// Static method to get user submissions
submissionSchema.statics.getUserSubmissions = async function(userId, options = {}) {
  const {
    questionType = null,
    status = null,
    limit = 20,
    skip = 0,
    sortBy = 'createdAt',
    sortOrder = 'desc'
  } = options;
  
  const filter = { userId };
  if (questionType) filter.questionType = questionType;
  if (status) filter.status = status;
  
  const sort = {};
  sort[sortBy] = sortOrder === 'desc' ? -1 : 1;
  
  return await this.find(filter)
    .populate('questionId', 'text type difficulty')
    .sort(sort)
    .skip(skip)
    .limit(limit);
};

// Static method to get submission statistics
submissionSchema.statics.getUserStats = async function(userId) {
  const stats = await this.aggregate([
    { $match: { userId: new mongoose.Types.ObjectId(userId) } },
    {
      $group: {
        _id: '$questionType',
        count: { $sum: 1 },
        averageScore: { $avg: '$feedback.score' },
        totalTime: { $sum: '$timeSpent' }
      }
    }
  ]);
  
  const result = {
    coding: { count: 0, averageScore: 0, totalTime: 0 },
    hr: { count: 0, averageScore: 0, totalTime: 0 }
  };
  
  stats.forEach(stat => {
    if (stat._id === 'coding') {
      result.coding = {
        count: stat.count,
        averageScore: Math.round(stat.averageScore || 0),
        totalTime: stat.totalTime
      };
    } else if (stat._id === 'hr') {
      result.hr = {
        count: stat.count,
        averageScore: Math.round(stat.averageScore || 0),
        totalTime: stat.totalTime
      };
    }
  });
  
  return result;
};

// Pre-save middleware to validate content based on question type
submissionSchema.pre('save', function(next) {
  if (this.questionType === 'coding' && !this.code) {
    return next(new Error('Code is required for coding submissions'));
  }
  
  if (this.questionType === 'hr' && !this.answer && !this.audioFile) {
    return next(new Error('Answer (text or voice recording) is required for HR submissions'));
  }
  
  next();
});

const Submission = mongoose.model('Submission', submissionSchema);

export default Submission; 