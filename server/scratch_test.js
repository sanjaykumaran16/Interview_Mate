import dotenv from 'dotenv';
dotenv.config();

import { evaluateAnswer } from './services/aiService.js';

async function testEvaluation() {
  try {
    console.log('Testing answer evaluation...');
    const result = await evaluateAnswer({
      question: 'What is database indexing and when to use it?',
      answer: 'Indexing makes database queries faster by creating an index file. You should use it on columns that are frequently used in WHERE clauses.',
      category: 'TECHNICAL',
      modelAnswer: '',
      role: 'Backend Engineer'
    });
    console.log('Evaluation result:', JSON.stringify(result, null, 2));
    process.exit(0);
  } catch (error) {
    console.error('Error in evaluation:', error);
    process.exit(1);
  }
}

testEvaluation();
