import 'dotenv/config';
import { GoogleGenerativeAI } from '@google/generative-ai';

const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
const GROQ_MODEL = process.env.GROQ_MODEL || 'llama-3.3-70b-versatile';
const GEMINI_MODEL = 'gemini-2.0-flash';

// Initialize Gemini (optional fallback)
const gemini = process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'YOUR_GEMINI_API_KEY_HERE'
  ? new GoogleGenerativeAI(process.env.GEMINI_API_KEY)
  : null;

const getGeminiModel = () => {
  if (!gemini) throw new Error('GEMINI_API_KEY not configured');
  return gemini.getGenerativeModel({ model: GEMINI_MODEL });
};

/**
 * Safe JSON parse from AI response
 */
function safeParseJSON(text) {
  try {
    // Strip markdown code fences if present
    const cleaned = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    return JSON.parse(cleaned);
  } catch {
    return null;
  }
}

/**
 * Call Groq (primary) — OpenAI-compatible chat completions API
 */
async function callGroq(prompt) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error('GROQ_API_KEY not configured');

  const response = await fetch(GROQ_API_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: GROQ_MODEL,
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.3,
    }),
  });

  if (!response.ok) {
    const errBody = await response.json().catch(() => ({}));
    throw new Error(errBody.error?.message || `Groq API error: ${response.status}`);
  }

  const data = await response.json();
  return data.choices?.[0]?.message?.content || '';
}

/**
 * Call Gemini with a prompt and return text (fallback)
 */
async function callGemini(prompt) {
  const model = getGeminiModel();
  const result = await model.generateContent(prompt);
  return result.response.text();
}

/**
 * Call AI provider — Groq first, Gemini fallback
 */
async function callAI(prompt) {
  if (process.env.GROQ_API_KEY) {
    try {
      return await callGroq(prompt);
    } catch (error) {
      console.error('Groq API error:', error.message);
      if (!gemini) throw error;
      console.log('Falling back to Gemini...');
    }
  }

  if (gemini) {
    return await callGemini(prompt);
  }

  throw new Error('No AI provider configured. Set GROQ_API_KEY or GEMINI_API_KEY in .env');
}

// ─────────────────────────────────────────
// RESUME PARSING
// ─────────────────────────────────────────

/**
 * Parse resume text and extract structured data
 */
export async function parseResume(resumeText) {
  const prompt = `You are an expert resume parser. Analyze this resume and extract structured data.

RESUME TEXT:
${resumeText}

Return ONLY valid JSON in this exact format:
{
  "skills": ["JavaScript", "React", "Node.js"],
  "technologies": ["MongoDB", "Docker", "AWS"],
  "experience": [
    {
      "company": "Tech Corp",
      "role": "Software Engineer",
      "duration": "2022-2024",
      "description": "Built scalable web applications"
    }
  ],
  "education": [
    {
      "institution": "MIT",
      "degree": "B.Tech Computer Science",
      "year": "2022"
    }
  ],
  "projects": [
    {
      "name": "E-Commerce Platform",
      "description": "Full-stack app with React and Node.js",
      "technologies": ["React", "Node.js", "MongoDB"]
    }
  ],
  "summary": "Brief 2-sentence professional summary"
}`;

  try {
    const text = await callAI(prompt);
    const parsed = safeParseJSON(text);
    if (!parsed) throw new Error('Failed to parse resume JSON');
    return parsed;
  } catch (error) {
    console.error('Resume parse error:', error);
    return {
      skills: [], technologies: [], experience: [],
      education: [], projects: [], summary: ''
    };
  }
}

/**
 * Generate interview roadmap from resume data
 */
export async function generateRoadmap(resumeData, targetRole = null) {
  const prompt = `You are a senior technical career coach. Based on this candidate's resume data, generate a personalized interview preparation roadmap.

RESUME DATA:
${JSON.stringify(resumeData, null, 2)}
${targetRole ? `TARGET ROLE: ${targetRole}` : ''}

Return ONLY valid JSON:
{
  "tracks": [
    {
      "name": "Frontend Development",
      "match": 85,
      "description": "Strong match based on React and JavaScript skills"
    }
  ],
  "strengths": ["React", "JavaScript", "REST APIs"],
  "gaps": ["System Design", "GraphQL", "Testing"],
  "recommendations": [
    "Practice DSA problems daily on LeetCode",
    "Build a System Design portfolio"
  ],
  "skillAssessment": {
    "JavaScript": 85,
    "React": 80,
    "Node.js": 70,
    "System Design": 40,
    "DSA": 55
  },
  "weeklyPlan": {
    "week1": "Focus on DSA fundamentals",
    "week2": "System design basics",
    "week3": "Mock interviews",
    "week4": "Company-specific prep"
  }
}`;

  try {
    const text = await callAI(prompt);
    return safeParseJSON(text) || {};
  } catch (error) {
    console.error('Roadmap generation error:', error);
    return {};
  }
}

// ─────────────────────────────────────────
// INTERVIEW QUESTION GENERATION
// ─────────────────────────────────────────

/**
 * Generate interview questions based on role, level, company, and resume
 */
export async function generateInterviewQuestions({
  role,
  difficulty = 'INTERMEDIATE',
  company = null,
  resumeData = null,
  count = 10,
  categories = ['TECHNICAL', 'HR', 'BEHAVIORAL']
}) {
  const companyStyle = company ? getCompanyStyle(company) : '';
  const resumeContext = resumeData ? `
CANDIDATE SKILLS: ${resumeData.skills?.join(', ') || 'Not provided'}
CANDIDATE PROJECTS: ${resumeData.projects?.map(p => p.name).join(', ') || 'Not provided'}
CANDIDATE EXPERIENCE: ${resumeData.experience?.map(e => `${e.role} at ${e.company}`).join(', ') || 'Not provided'}` : '';

  const prompt = `You are a senior technical interviewer at a top tech company. Generate ${count} interview questions for a ${role} position.

DETAILS:
- Role: ${role}
- Difficulty: ${difficulty}
- Company: ${company || 'General'}
${companyStyle ? `- Interview Style: ${companyStyle}` : ''}
- Categories needed: ${categories.join(', ')}
${resumeContext}

Generate a mix of question types from these categories: ${categories.join(', ')}
For BEGINNER: conceptual and basic implementation questions
For INTERMEDIATE: design decisions, trade-offs, moderate DSA
For ADVANCED: system design, complex algorithms, architectural decisions

Return ONLY valid JSON array:
[
  {
    "text": "Explain the Virtual DOM in React and how reconciliation works.",
    "category": "TECHNICAL",
    "difficulty": "INTERMEDIATE",
    "expectedKeywords": ["diffing", "fiber", "reconciliation", "batching"],
    "modelAnswer": "The Virtual DOM is a lightweight JavaScript representation...",
    "orderIndex": 1
  },
  {
    "text": "Tell me about a time you faced a technical challenge. How did you solve it?",
    "category": "HR",
    "difficulty": "INTERMEDIATE",
    "expectedKeywords": ["situation", "action", "result", "impact"],
    "modelAnswer": "Use the STAR method: Situation, Task, Action, Result...",
    "orderIndex": 2
  }
]

Generate exactly ${count} questions. Mix categories appropriately. Make questions realistic and specific to ${role}.`;

  try {
    const text = await callAI(prompt);
    const questions = safeParseJSON(text);
    if (!Array.isArray(questions)) throw new Error('Invalid questions format');
    return questions.slice(0, count).map((q, i) => ({
      ...q,
      orderIndex: i + 1,
      isFollowUp: false
    }));
  } catch (error) {
    console.error('Question generation error:', error);
    return getFallbackQuestions(role, count);
  }
}

/**
 * Generate adaptive follow-up question
 */
export async function generateFollowUp({ question, answer, conversationHistory = [], depth = 0 }) {
  if (depth >= 3) return { needsFollowUp: false, followUpQuestion: null };

  const historyText = conversationHistory.length > 0
    ? `\nPREVIOUS CONVERSATION:\n${conversationHistory.map(h => `Q: ${h.question}\nA: ${h.answer}`).join('\n\n')}`
    : '';

  const prompt = `You are a senior technical interviewer conducting a rigorous technical interview. Analyze this answer and decide if a follow-up is needed.

ORIGINAL QUESTION: ${question}

CANDIDATE'S ANSWER: ${answer}
${historyText}

CURRENT FOLLOW-UP DEPTH: ${depth}/3

Evaluate if the answer:
1. Is too shallow or incomplete
2. Misses key technical concepts
3. Shows misunderstanding
4. Deserves deeper exploration

If the candidate answered well, do NOT ask a follow-up.
If a follow-up is needed, make it targeted and probe deeper into what's missing.

Return ONLY valid JSON:
{
  "needsFollowUp": true,
  "followUpQuestion": "Can you explain how React's reconciliation algorithm actually determines which nodes to update?",
  "reason": "Answer was too surface-level, didn't mention the diffing algorithm",
  "depth": "surface"
}

OR if no follow-up needed:
{
  "needsFollowUp": false,
  "followUpQuestion": null,
  "reason": "Answer was comprehensive and technically accurate",
  "depth": "deep"
}`;

  try {
    const text = await callAI(prompt);
    const result = safeParseJSON(text);
    if (!result) return { needsFollowUp: false, followUpQuestion: null };
    return result;
  } catch (error) {
    console.error('Follow-up generation error:', error);
    return { needsFollowUp: false, followUpQuestion: null };
  }
}

// ─────────────────────────────────────────
// ANSWER EVALUATION
// ─────────────────────────────────────────

/**
 * Evaluate a candidate's answer with comprehensive scoring
 */
export async function evaluateAnswer({ question, answer, category, modelAnswer = '', role = '' }) {
  const isHR = category === 'HR' || category === 'BEHAVIORAL';

  const prompt = isHR
    ? buildHREvaluationPrompt(question, answer, modelAnswer)
    : buildTechnicalEvaluationPrompt(question, answer, modelAnswer, role);

  try {
    const text = await callAI(prompt);
    const result = safeParseJSON(text);
    if (!result) return getDefaultEvaluation();
    return {
      score: Math.max(0, Math.min(100, result.score || 0)),
      accuracy: result.accuracy || 0,
      clarity: result.clarity || 0,
      technicalDepth: result.technicalDepth || 0,
      communication: result.communication || 0,
      confidence: result.confidence || 0,
      aiComments: result.aiComments || result.comments || '',
      strengths: result.strengths || [],
      improvements: result.improvements || [],
      modelAnswer: result.modelAnswer || modelAnswer,
      starAnalysis: result.starAnalysis || null
    };
  } catch (error) {
    console.error('Answer evaluation error:', error);
    return getDefaultEvaluation();
  }
}

function buildTechnicalEvaluationPrompt(question, answer, modelAnswer, role) {
  return `You are a senior ${role || 'software engineer'} interviewer. Evaluate this technical answer comprehensively.

QUESTION: ${question}

CANDIDATE'S ANSWER: ${answer}

${modelAnswer ? `EXPECTED ANSWER CONCEPTS: ${modelAnswer}` : ''}

Score across 5 dimensions (0-100 each):
- accuracy: Technical correctness
- clarity: How clearly explained
- technicalDepth: Depth of knowledge shown
- communication: How well communicated
- confidence: Certainty and conviction

Return ONLY valid JSON:
{
  "score": 78,
  "accuracy": 80,
  "clarity": 75,
  "technicalDepth": 72,
  "communication": 78,
  "confidence": 70,
  "aiComments": "Good understanding of the concept, but missed discussing trade-offs...",
  "strengths": ["Correctly explained the core concept", "Used good analogies"],
  "improvements": ["Discuss time complexity", "Mention edge cases", "Talk about trade-offs"],
  "modelAnswer": "A comprehensive answer would cover: Virtual DOM is a JS representation of the real DOM..."
}`;
}

function buildHREvaluationPrompt(question, answer, modelAnswer) {
  return `You are an expert HR interviewer. Evaluate this behavioral answer using the STAR method.

QUESTION: ${question}

CANDIDATE'S ANSWER: ${answer}

Analyze:
1. Does it follow STAR (Situation, Task, Action, Result)?
2. Is it specific with concrete examples?
3. Does it show leadership/growth/impact?
4. Is it quantified? (numbers, percentages, metrics)

Return ONLY valid JSON:
{
  "score": 72,
  "accuracy": 70,
  "clarity": 75,
  "technicalDepth": 60,
  "communication": 80,
  "confidence": 72,
  "aiComments": "Good use of STAR method but the result lacked quantifiable impact...",
  "strengths": ["Clear situation description", "Showed initiative"],
  "improvements": ["Add measurable results", "Be more specific about your role"],
  "modelAnswer": "A strong answer would use STAR: Situation: I was working at...",
  "starAnalysis": {
    "situation": {
      "present": true,
      "quality": "good",
      "feedback": "Clearly described the context"
    },
    "task": {
      "present": true,
      "quality": "moderate",
      "feedback": "Could be more specific about responsibilities"
    },
    "action": {
      "present": true,
      "quality": "good",
      "feedback": "Described specific steps taken"
    },
    "result": {
      "present": false,
      "quality": "missing",
      "feedback": "No measurable outcome mentioned — add impact metrics"
    },
    "overallSTAR": 65,
    "missing": ["Quantifiable results", "Business impact"],
    "suggestion": "Add something like: As a result, we reduced deployment time by 40%"
  }
}`;
}

// ─────────────────────────────────────────
// SPEECH ANALYTICS
// ─────────────────────────────────────────

const FILLER_WORDS = ['um', 'uh', 'like', 'actually', 'basically', 'you know', 'sort of', 'kind of', 'literally', 'right'];

/**
 * Analyze speech transcript for analytics
 */
export function analyzeSpeech(transcript, durationSeconds) {
  if (!transcript || !durationSeconds) {
    return { wpm: 0, fillerWords: [], fillerCount: 0, pauseCount: 0, confidenceScore: 50, speedRating: 'normal' };
  }

  const words = transcript.trim().split(/\s+/).filter(w => w.length > 0);
  const wordCount = words.length;
  const minutes = durationSeconds / 60;
  const wpm = minutes > 0 ? Math.round(wordCount / minutes) : 0;

  // Detect filler words
  const foundFillers = [];
  const lowerTranscript = transcript.toLowerCase();
  FILLER_WORDS.forEach(filler => {
    const regex = new RegExp(`\\b${filler}\\b`, 'gi');
    const matches = lowerTranscript.match(regex);
    if (matches) {
      foundFillers.push(...matches.map(() => filler));
    }
  });

  const fillerCount = foundFillers.length;
  const fillerRate = wordCount > 0 ? (fillerCount / wordCount) * 100 : 0;

  // Estimate pauses from punctuation
  const pauseCount = (transcript.match(/[.,!?;]/g) || []).length;

  // Confidence score calculation
  let confidenceScore = 100;
  if (fillerRate > 10) confidenceScore -= 20;
  else if (fillerRate > 5) confidenceScore -= 10;

  if (wpm < 100) confidenceScore -= 15; // too slow
  if (wpm > 200) confidenceScore -= 10; // too fast
  if (pauseCount > 10) confidenceScore -= 10;

  confidenceScore = Math.max(20, Math.min(100, confidenceScore));

  let speedRating = 'normal';
  if (wpm < 100) speedRating = 'slow';
  else if (wpm > 180) speedRating = 'fast';

  return {
    wpm,
    wordCount,
    fillerWords: [...new Set(foundFillers)],
    fillerCount,
    fillerRate: Math.round(fillerRate),
    pauseCount,
    confidenceScore,
    speedRating,
    durationSeconds
  };
}

// ─────────────────────────────────────────
// LEARNING PATH
// ─────────────────────────────────────────

/**
 * Generate personalized learning path based on weak topics
 */
export async function generateLearningPath(userId, topicScores) {
  const weakTopics = Object.entries(topicScores)
    .filter(([_, score]) => score < 70)
    .sort(([_, a], [__, b]) => a - b)
    .map(([topic, score]) => ({ topic, score }));

  if (weakTopics.length === 0) {
    return { weakTopics: [], dailyGoals: [], practiceQuestions: [] };
  }

  const prompt = `You are an expert technical interview coach. Create a personalized learning path.

WEAK TOPICS (scores out of 100):
${weakTopics.map(t => `- ${t.topic}: ${t.score}/100`).join('\n')}

Generate a focused 4-week learning plan to improve these areas.

Return ONLY valid JSON:
{
  "weakTopics": [
    {
      "topic": "DBMS",
      "score": 45,
      "priority": "high",
      "recommendations": ["Practice SQL Joins", "Learn Indexing", "Study Transactions", "Practice normalization"],
      "resources": ["LeetCode SQL", "SQLZoo", "Database System Concepts book"]
    }
  ],
  "dailyGoals": [
    { "day": 1, "tasks": ["Revise SQL Joins", "Solve 3 LeetCode SQL problems"] },
    { "day": 2, "tasks": ["Study B-tree indexing", "Practice query optimization"] }
  ],
  "weeklyPlan": {
    "week1": "Focus on DBMS fundamentals - joins, indexing, normalization",
    "week2": "OS concepts - process management, memory, deadlock",
    "week3": "DSA - arrays, trees, graphs with LeetCode",
    "week4": "Mock interviews and system design practice"
  },
  "practiceQuestions": [
    {
      "topic": "DBMS",
      "questions": [
        "What is the difference between INNER JOIN and LEFT JOIN?",
        "Explain database indexing and when to use it",
        "What is ACID in databases?"
      ]
    }
  ]
}`;

  try {
    const text = await callAI(prompt);
    return safeParseJSON(text) || { weakTopics, dailyGoals: [], practiceQuestions: [] };
  } catch (error) {
    console.error('Learning path error:', error);
    return { weakTopics, dailyGoals: [], practiceQuestions: [] };
  }
}

// ─────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────

function getCompanyStyle(company) {
  const styles = {
    Google: 'Focus on DSA (LeetCode hard), system design at scale, Googleyness behavioral questions',
    Amazon: 'Leadership Principles heavily, DSA medium-hard, scalable system design, customer obsession',
    Microsoft: 'Problem-solving, OOP design, Azure cloud, growth mindset behavioral questions',
    Meta: 'DSA focused, product sense, scale-critical systems, fast execution culture',
    Netflix: 'Culture fit, technical excellence, streaming systems, A/B testing mindset',
    Flipkart: 'DSA, e-commerce systems, payment systems, supply chain design',
    TCS: 'Technical fundamentals, Java/Python, aptitude, HR behavioral',
    Infosys: 'Verbal/aptitude, Java basics, SQL, situational HR questions',
    Wipro: 'Technical MCQ, coding basics, HR situational, project discussion'
  };
  return styles[company] || '';
}

function getFallbackQuestions(role, count) {
  const defaults = [
    { text: `Explain your experience with ${role} development.`, category: 'HR', orderIndex: 1, expectedKeywords: [], isFollowUp: false },
    { text: 'Describe your most challenging project.', category: 'BEHAVIORAL', orderIndex: 2, expectedKeywords: [], isFollowUp: false },
    { text: 'What is your approach to debugging a complex issue?', category: 'TECHNICAL', orderIndex: 3, expectedKeywords: [], isFollowUp: false },
    { text: 'How do you stay updated with new technologies?', category: 'HR', orderIndex: 4, expectedKeywords: [], isFollowUp: false },
    { text: 'Explain RESTful API design principles.', category: 'TECHNICAL', orderIndex: 5, expectedKeywords: ['REST', 'HTTP', 'stateless'], isFollowUp: false }
  ];
  return defaults.slice(0, count);
}

function getDefaultEvaluation() {
  return {
    score: 65, accuracy: 65, clarity: 65, technicalDepth: 60,
    communication: 70, confidence: 65,
    aiComments: 'Answer received. AI evaluation temporarily unavailable.',
    strengths: ['Attempted the question'],
    improvements: ['Provide more detail', 'Use specific examples'],
    modelAnswer: '', starAnalysis: null
  };
}

// ─────────────────────────────────────────
// LEGACY PRACTICE MODULE (coding/HR routes)
// ─────────────────────────────────────────

/**
 * Generate a coding or HR practice question
 */
export async function generateQuestion(type = 'coding', difficulty = 'medium', category = '') {
  const prompt = type === 'coding'
    ? `Generate a ${difficulty} coding interview question${category ? ` in category "${category}"` : ''}.

Return ONLY valid JSON:
{
  "text": "Question description with clear requirements",
  "type": "coding",
  "difficulty": "${difficulty}",
  "category": "${category || 'algorithms'}",
  "constraints": ["constraint 1", "constraint 2"],
  "examples": [{ "input": "example input", "output": "example output", "explanation": "why" }],
  "tags": ["tag1", "tag2"]
}`
    : `Generate a ${difficulty} HR behavioral interview question${category ? ` about ${category}` : ''}.

Return ONLY valid JSON:
{
  "text": "The interview question",
  "type": "hr",
  "difficulty": "${difficulty}",
  "category": "${category || 'behavioral'}",
  "context": "Brief context for the candidate",
  "followUpQuestions": ["follow-up 1", "follow-up 2"],
  "tags": ["tag1", "tag2"]
}`;

  try {
    const text = await callAI(prompt);
    const parsed = safeParseJSON(text);
    if (!parsed?.text) throw new Error('Invalid question format');
    return { ...parsed, type, difficulty };
  } catch (error) {
    console.error('Question generation error:', error);
    return {
      text: type === 'coding'
        ? 'Implement a function to reverse a string. Return the reversed string.'
        : 'Tell me about a time you faced a significant challenge at work. How did you handle it?',
      type,
      difficulty,
      category: category || (type === 'coding' ? 'strings' : 'behavioral'),
      constraints: type === 'coding' ? ['Input is a non-empty string'] : undefined,
      examples: type === 'coding' ? [{ input: 'hello', output: 'olleh', explanation: 'Reverse the string' }] : undefined,
      tags: [category || type]
    };
  }
}

/**
 * Generate AI feedback for a coding submission
 */
export async function generateCodingFeedback(questionText, code) {
  const prompt = `You are a senior software engineer reviewing a coding interview answer.

QUESTION: ${questionText}

CANDIDATE CODE:
${code}

Evaluate correctness, efficiency, code quality, and edge case handling.

Return ONLY valid JSON:
{
  "score": 75,
  "comments": "Overall assessment...",
  "strengths": ["strength 1"],
  "improvements": ["improvement 1"],
  "technicalAnalysis": "Detailed technical review..."
}`;

  try {
    const text = await callAI(prompt);
    const result = safeParseJSON(text);
    return {
      score: Math.max(0, Math.min(100, result?.score || 65)),
      comments: result?.comments || result?.aiComments || '',
      strengths: result?.strengths || [],
      improvements: result?.improvements || [],
      technicalAnalysis: result?.technicalAnalysis || '',
      generatedAt: new Date()
    };
  } catch (error) {
    console.error('Coding feedback error:', error);
    return {
      score: 65,
      comments: 'Code received. AI feedback temporarily unavailable.',
      strengths: ['Attempted the problem'],
      improvements: ['Add more detail', 'Consider edge cases'],
      technicalAnalysis: '',
      generatedAt: new Date()
    };
  }
}

/**
 * Generate AI feedback for an HR submission
 */
export async function generateHRFeedback(questionText, answer) {
  const prompt = `You are an expert HR interviewer. Evaluate this behavioral answer using the STAR method.

QUESTION: ${questionText}

CANDIDATE ANSWER: ${answer}

Return ONLY valid JSON:
{
  "score": 72,
  "comments": "Overall assessment...",
  "strengths": ["strength 1"],
  "improvements": ["improvement 1"],
  "behavioralAnalysis": "STAR method analysis..."
}`;

  try {
    const text = await callAI(prompt);
    const result = safeParseJSON(text);
    return {
      score: Math.max(0, Math.min(100, result?.score || 65)),
      comments: result?.comments || result?.aiComments || '',
      strengths: result?.strengths || [],
      improvements: result?.improvements || [],
      behavioralAnalysis: result?.behavioralAnalysis || '',
      generatedAt: new Date()
    };
  } catch (error) {
    console.error('HR feedback error:', error);
    return {
      score: 65,
      comments: 'Answer received. AI feedback temporarily unavailable.',
      strengths: ['Attempted the question'],
      improvements: ['Use the STAR method', 'Add measurable results'],
      behavioralAnalysis: '',
      generatedAt: new Date()
    };
  }
}

export const isAIConfigured = () => !!process.env.GROQ_API_KEY || !!gemini;
export const isGeminiConfigured = () => !!gemini;