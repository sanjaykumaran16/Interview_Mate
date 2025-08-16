import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Question from './models/Question.js';
import User from './models/User.js';

// Load environment variables
dotenv.config();

// Sample questions data
const sampleQuestions = [
  {
    text: "Implement a function to find the first non-repeating character in a string. Return the character or null if no such character exists.",
    type: "coding",
    difficulty: "medium",
    category: "strings",
    constraints: [
      "String contains only lowercase letters",
      "Time complexity should be O(n)",
      "Space complexity should be O(1) or O(k) where k is the size of the character set"
    ],
    examples: [
      {
        input: "leetcode",
        output: "l",
        explanation: "The first non-repeating character is 'l'"
      },
      {
        input: "loveleetcode",
        output: "v",
        explanation: "The first non-repeating character is 'v'"
      },
      {
        input: "aabb",
        output: null,
        explanation: "No non-repeating characters exist"
      }
    ],
    tags: ["strings", "hashmap", "frequency"]
  },
  {
    text: "Given an array of integers, find the maximum sum of a contiguous subarray. The array can contain negative numbers.",
    type: "coding",
    difficulty: "medium",
    category: "arrays",
    constraints: [
      "Array length is at least 1",
      "Array can contain negative numbers",
      "Return the maximum sum, not the subarray itself"
    ],
    examples: [
      {
        input: "[-2, 1, -3, 4, -1, 2, 1, -5, 4]",
        output: "6",
        explanation: "The subarray [4, -1, 2, 1] has the maximum sum of 6"
      },
      {
        input: "[1]",
        output: "1",
        explanation: "Single element array, sum is 1"
      },
      {
        input: "[-1, -2, -3]",
        output: "-1",
        explanation: "Maximum sum is -1 (single element)"
      }
    ],
    tags: ["arrays", "dynamic-programming", "kadane-algorithm"]
  },
  {
    text: "Tell me about a time when you had to work with a difficult team member. How did you handle the situation and what was the outcome?",
    type: "hr",
    difficulty: "medium",
    context: "This is a common behavioral interview question that tests conflict resolution and teamwork skills.",
    followUpQuestions: [
      "What specific actions did you take to improve the relationship?",
      "How did you measure the success of your approach?",
      "What would you do differently if you faced a similar situation?"
    ],
    tags: ["behavioral", "teamwork", "conflict-resolution"]
  },
  {
    text: "Describe a situation where you had to learn a new technology or skill quickly to complete a project. What was your approach and how did it turn out?",
    type: "hr",
    difficulty: "easy",
    context: "This question assesses adaptability and learning ability, which are crucial in fast-paced tech environments.",
    followUpQuestions: [
      "How did you prioritize what to learn first?",
      "What resources did you use to accelerate your learning?",
      "How did you apply your new knowledge to the project?"
    ],
    tags: ["behavioral", "learning", "adaptability"]
  },
  {
    text: "Implement a stack data structure with push, pop, and getMin operations. All operations should have O(1) time complexity.",
    type: "coding",
    difficulty: "hard",
    category: "data-structures",
    constraints: [
      "All operations must be O(1) time complexity",
      "The stack can store any comparable data type",
      "getMin should return the minimum element currently in the stack"
    ],
    examples: [
      {
        input: "push(3), push(5), push(2), push(1), getMin(), pop(), getMin()",
        output: "1, 2",
        explanation: "After pushing 3,5,2,1: min=1. After pop: min=2"
      },
      {
        input: "push(10), push(20), getMin(), pop(), getMin()",
        output: "10, 10",
        explanation: "After pushing 10,20: min=10. After pop: min=10"
      }
    ],
    tags: ["data-structures", "stack", "optimization", "two-stacks"]
  }
];

// Sample admin user
const adminUser = {
  name: "Admin User",
  email: "admin@interviewmate.com",
  password: "admin123",
  isActive: true
};

// Connect to MongoDB
const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error('❌ MongoDB connection error:', error.message);
    process.exit(1);
  }
};

// Clear existing data
const clearData = async () => {
  try {
    await Question.deleteMany({});
    console.log('🗑️  Cleared existing questions');
    
    // Don't clear users in production
    if (process.env.NODE_ENV === 'development') {
      await User.deleteMany({});
      console.log('🗑️  Cleared existing users');
    }
  } catch (error) {
    console.error('Error clearing data:', error);
  }
};

// Seed questions
const seedQuestions = async () => {
  try {
    const questions = await Question.insertMany(sampleQuestions);
    console.log(`✅ Seeded ${questions.length} questions`);
    
    questions.forEach(q => {
      console.log(`  - ${q.type.toUpperCase()}: ${q.text.substring(0, 50)}...`);
    });
  } catch (error) {
    console.error('Error seeding questions:', error);
  }
};

// Seed admin user
const seedAdminUser = async () => {
  try {
    // Check if admin already exists
    const existingAdmin = await User.findOne({ email: adminUser.email });
    if (existingAdmin) {
      console.log('👤 Admin user already exists');
      return;
    }

    const admin = new User(adminUser);
    await admin.save();
    console.log('✅ Admin user created');
    console.log(`  Name: ${admin.name}`);
    console.log(`  Email: ${admin.email}`);
    console.log(`  Password: ${adminUser.password}`);
  } catch (error) {
    console.error('Error seeding admin user:', error);
  }
};

// Main seeding function
const seedDatabase = async () => {
  try {
    console.log('🌱 Starting database seeding...');
    
    await connectDB();
    await clearData();
    await seedQuestions();
    await seedAdminUser();
    
    console.log('🎉 Database seeding completed successfully!');
    console.log('\n📊 Sample data includes:');
    console.log('  - 3 coding questions (easy, medium, hard)');
    console.log('  - 2 HR behavioral questions');
    console.log('  - 1 admin user account');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  }
};

// Run seeding
seedDatabase(); 