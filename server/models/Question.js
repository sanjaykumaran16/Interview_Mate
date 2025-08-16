import mongoose from 'mongoose';

const questionSchema = new mongoose.Schema({
  text: {
    type: String,
    required: [true, 'Question text is required'],
    trim: true,
    minlength: [10, 'Question must be at least 10 characters long']
  },
  type: {
    type: String,
    required: [true, 'Question type is required'],
    enum: ['coding', 'hr'],
    default: 'coding'
  },
  difficulty: {
    type: String,
    required: [true, 'Question difficulty is required'],
    enum: ['easy', 'medium', 'hard'],
    default: 'medium'
  },
  category: {
    type: String,
    required: false,
    trim: true
  },
  // For coding questions
  constraints: {
    type: [String],
    default: []
  },
  examples: {
    type: [{
      input: String,
      output: String,
      explanation: String
    }],
    default: []
  },
  // For HR questions
  context: {
    type: String,
    default: ''
  },
  followUpQuestions: {
    type: [String],
    default: []
  },
  // Metadata
  tags: {
    type: [String],
    default: []
  },
  isActive: {
    type: Boolean,
    default: true
  },
  usageCount: {
    type: Number,
    default: 0
  },
  averageRating: {
    type: Number,
    default: 0,
    min: 0,
    max: 5
  },
  totalRatings: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

// Indexes for faster queries
questionSchema.index({ type: 1, difficulty: 1 });
questionSchema.index({ type: 1, isActive: 1 });
questionSchema.index({ tags: 1 });

// Instance method to increment usage count
questionSchema.methods.incrementUsage = function() {
  this.usageCount += 1;
  return this.save();
};

// Instance method to add rating
questionSchema.methods.addRating = function(rating) {
  if (rating < 1 || rating > 5) {
    throw new Error('Rating must be between 1 and 5');
  }
  
  const totalRating = this.averageRating * this.totalRatings + rating;
  this.totalRatings += 1;
  this.averageRating = totalRating / this.totalRatings;
  
  return this.save();
};

// Static method to get random question by type and difficulty
questionSchema.statics.getRandomQuestion = async function(type, difficulty = null) {
  const filter = { type, isActive: true };
  if (difficulty) {
    filter.difficulty = difficulty;
  }
  
  const count = await this.countDocuments(filter);
  if (count === 0) {
    throw new Error(`No ${type} questions found${difficulty ? ` with difficulty ${difficulty}` : ''}`);
  }
  
  const random = Math.floor(Math.random() * count);
  const question = await this.findOne(filter).skip(random);
  
  if (question) {
    await question.incrementUsage();
  }
  
  return question;
};

// Static method to get questions by type
questionSchema.statics.getQuestionsByType = async function(type, limit = 10, difficulty = null) {
  const filter = { type, isActive: true };
  if (difficulty) {
    filter.difficulty = difficulty;
  }
  
  return await this.find(filter)
    .sort({ usageCount: -1, averageRating: -1 })
    .limit(limit);
};

// Pre-save middleware to validate examples for coding questions
questionSchema.pre('save', function(next) {
  if (this.type === 'coding' && this.examples.length > 0) {
    for (const example of this.examples) {
      if (!example.input || !example.output) {
        return next(new Error('Coding question examples must have both input and output'));
      }
    }
  }
  next();
});

const Question = mongoose.model('Question', questionSchema);

export default Question; 