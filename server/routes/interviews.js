import express from 'express';
import prisma from '../lib/prisma.js';
import { authenticateToken } from '../middleware/auth.js';
import {
  generateInterviewQuestions,
  generateFollowUp,
  evaluateAnswer,
  analyzeSpeech
} from '../services/aiService.js';
import { syncUserGamification } from '../lib/gamification.js';

const router = express.Router();

const XP_INTERVIEW_COMPLETE = 100;
const XP_SCORE_BONUS = 50; // if avg score > 80

// ─── CREATE INTERVIEW ─────────────────────────────────────────────────────────

router.post('/', authenticateToken, async (req, res) => {
  try {
    const { role, difficulty = 'INTERMEDIATE', company, questionCount = 10, categories, useResume = true } = req.body;

    if (!role) {
      return res.status(400).json({ error: 'Validation Error', message: 'Role is required' });
    }

    const validDifficulties = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'];
    if (!validDifficulties.includes(difficulty)) {
      return res.status(400).json({ error: 'Validation Error', message: 'Invalid difficulty level' });
    }

    // Get resume data for personalization
    let resumeData = null;
    if (useResume) {
      const resume = await prisma.resume.findFirst({
        where: { userId: req.user.id },
        orderBy: { parsedAt: 'desc' },
        select: { skills: true, technologies: true, experience: true, projects: true }
      });
      resumeData = resume;
    }

    // Generate questions via Gemini
    const generatedQs = await generateInterviewQuestions({
      role, difficulty, company, resumeData,
      count: Math.min(Math.max(parseInt(questionCount), 5), 20),
      categories: categories || ['TECHNICAL', 'HR', 'BEHAVIORAL']
    });

    // Create interview in DB
    const interview = await prisma.interview.create({
      data: {
        userId: req.user.id,
        title: `${role} Interview${company ? ` — ${company}` : ''}`,
        role, company, difficulty,
        status: 'PENDING',
        questions: {
          create: generatedQs.map(q => ({
            text: q.text,
            category: q.category || 'TECHNICAL',
            orderIndex: q.orderIndex,
            expectedKeywords: q.expectedKeywords || [],
            modelAnswer: q.modelAnswer || '',
            difficulty: q.difficulty || difficulty,
            isFollowUp: false
          }))
        }
      },
      include: {
        questions: { orderBy: { orderIndex: 'asc' } }
      }
    });

    res.status(201).json({
      message: 'Interview created successfully',
      interview: {
        id: interview.id,
        title: interview.title,
        role: interview.role,
        company: interview.company,
        difficulty: interview.difficulty,
        status: interview.status,
        questionCount: interview.questions.length,
        questions: interview.questions.map(q => ({
          id: q.id,
          text: q.text,
          category: q.category,
          orderIndex: q.orderIndex,
          isFollowUp: q.isFollowUp
        })),
        createdAt: interview.createdAt
      }
    });

  } catch (error) {
    console.error('Create interview error:', error);
    res.status(500).json({ error: 'Server Error', message: 'Failed to create interview' });
  }
});

// ─── START INTERVIEW ──────────────────────────────────────────────────────────

router.put('/:id/start', authenticateToken, async (req, res) => {
  try {
    const interview = await prisma.interview.findFirst({
      where: { id: req.params.id, userId: req.user.id }
    });

    if (!interview) return res.status(404).json({ error: 'Interview not found' });
    if (interview.status === 'COMPLETED') return res.status(400).json({ error: 'Interview already completed' });

    await prisma.interview.update({
      where: { id: req.params.id },
      data: { status: 'IN_PROGRESS', startedAt: new Date() }
    });

    res.json({ message: 'Interview started' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to start interview' });
  }
});

// ─── SUBMIT ANSWER & GET FOLLOW-UP ───────────────────────────────────────────

router.post('/:id/answer', authenticateToken, async (req, res) => {
  try {
    const { questionId, answerText, transcript, timeSpent = 0, speechDuration } = req.body;

    if (!questionId) {
      return res.status(400).json({ error: 'questionId is required' });
    }

    const interview = await prisma.interview.findFirst({
      where: { id: req.params.id, userId: req.user.id },
      include: {
        questions: { orderBy: { orderIndex: 'asc' } },
        responses: true
      }
    });

    if (!interview) return res.status(404).json({ error: 'Interview not found' });

    const question = interview.questions.find(q => q.id === questionId);
    if (!question) return res.status(404).json({ error: 'Question not found' });

    const answerContent = answerText || transcript || '';

    // Speech analytics
    const speechStats = transcript && speechDuration
      ? analyzeSpeech(transcript, speechDuration)
      : null;

    // Evaluate answer with Gemini
    const evaluation = await evaluateAnswer({
      question: question.text,
      answer: answerContent,
      category: question.category,
      modelAnswer: question.modelAnswer,
      role: interview.role
    });

    // Save response
    const response = await prisma.response.upsert({
      where: { questionId },
      update: {
        answerText: answerContent,
        transcript,
        timeSpent,
        score: evaluation.score,
        accuracy: evaluation.accuracy,
        clarity: evaluation.clarity,
        technicalDepth: evaluation.technicalDepth,
        communication: evaluation.communication,
        confidence: evaluation.confidence,
        aiComments: evaluation.aiComments,
        strengths: evaluation.strengths,
        improvements: evaluation.improvements,
        modelAnswer: evaluation.modelAnswer,
        starAnalysis: evaluation.starAnalysis,
        wpm: speechStats?.wpm || null,
        fillerWords: speechStats?.fillerWords || [],
        pauseCount: speechStats?.pauseCount || null,
        speechScore: speechStats?.confidenceScore || null
      },
      create: {
        interviewId: req.params.id,
        questionId,
        userId: req.user.id,
        answerText: answerContent,
        transcript,
        timeSpent,
        score: evaluation.score,
        accuracy: evaluation.accuracy,
        clarity: evaluation.clarity,
        technicalDepth: evaluation.technicalDepth,
        communication: evaluation.communication,
        confidence: evaluation.confidence,
        aiComments: evaluation.aiComments,
        strengths: evaluation.strengths,
        improvements: evaluation.improvements,
        modelAnswer: evaluation.modelAnswer,
        starAnalysis: evaluation.starAnalysis,
        wpm: speechStats?.wpm || null,
        fillerWords: speechStats?.fillerWords || [],
        pauseCount: speechStats?.pauseCount || null,
        speechScore: speechStats?.confidenceScore || null
      }
    });

    // Check if we need an adaptive follow-up
    let followUp = null;
    const existingFollowUps = interview.questions.filter(
      q => q.isFollowUp && q.parentId === questionId
    ).length;

    if (existingFollowUps < 3 && answerContent.length > 10) {
      // Get conversation history for this question chain
      const conversationHistory = interview.responses
        .filter(r => {
          const relatedQ = interview.questions.find(q => q.id === r.questionId);
          return relatedQ && (relatedQ.id === questionId || relatedQ.parentId === questionId);
        })
        .map(r => ({
          question: interview.questions.find(q => q.id === r.questionId)?.text || '',
          answer: r.answerText || ''
        }));

      const followUpResult = await generateFollowUp({
        question: question.text,
        answer: answerContent,
        conversationHistory,
        depth: existingFollowUps
      });

      if (followUpResult.needsFollowUp && followUpResult.followUpQuestion) {
        // Create follow-up question in DB
        const followUpQ = await prisma.question.create({
          data: {
            interviewId: req.params.id,
            text: followUpResult.followUpQuestion,
            category: question.category,
            orderIndex: interview.questions.length + 1,
            isFollowUp: true,
            parentId: questionId,
            expectedKeywords: [],
            difficulty: question.difficulty
          }
        });
        followUp = { id: followUpQ.id, text: followUpQ.text, isFollowUp: true };
      }
    }

    res.json({
      message: 'Answer submitted',
      evaluation: {
        score: evaluation.score,
        accuracy: evaluation.accuracy,
        clarity: evaluation.clarity,
        technicalDepth: evaluation.technicalDepth,
        communication: evaluation.communication,
        confidence: evaluation.confidence,
        aiComments: evaluation.aiComments,
        strengths: evaluation.strengths,
        improvements: evaluation.improvements,
        modelAnswer: evaluation.modelAnswer,
        starAnalysis: evaluation.starAnalysis
      },
      speechAnalytics: speechStats,
      followUp
    });

  } catch (error) {
    console.error('Submit answer error:', error);
    res.status(500).json({ error: 'Server Error', message: 'Failed to process answer' });
  }
});

// ─── COMPLETE INTERVIEW ───────────────────────────────────────────────────────

router.put('/:id/complete', authenticateToken, async (req, res) => {
  try {
    const interview = await prisma.interview.findFirst({
      where: { id: req.params.id, userId: req.user.id },
      include: { responses: true, questions: true }
    });

    if (!interview) return res.status(404).json({ error: 'Interview not found' });

    const responses = interview.responses;
    if (responses.length === 0) {
      return res.status(400).json({ error: 'No responses yet' });
    }

    // Calculate aggregate scores
    const scores = responses.map(r => r.score).filter(Boolean);
    const avgScore = scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;

    const categoryScores = {};
    interview.questions.forEach(q => {
      const resp = responses.find(r => r.questionId === q.id);
      if (resp?.score) {
        if (!categoryScores[q.category]) categoryScores[q.category] = [];
        categoryScores[q.category].push(resp.score);
      }
    });

    const finalCategoryScores = {};
    Object.entries(categoryScores).forEach(([cat, scores]) => {
      finalCategoryScores[cat] = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
    });

    // Speech analytics aggregate
    const speechResponses = responses.filter(r => r.wpm);
    const avgWpm = speechResponses.length > 0
      ? Math.round(speechResponses.reduce((a, b) => a + (b.wpm || 0), 0) / speechResponses.length)
      : 0;
    const allFillers = responses.flatMap(r => r.fillerWords || []);
    const avgSpeechScore = speechResponses.length > 0
      ? Math.round(speechResponses.reduce((a, b) => a + (b.speechScore || 0), 0) / speechResponses.length)
      : 0;

    const duration = interview.startedAt
      ? Math.round((new Date() - new Date(interview.startedAt)) / 1000)
      : 0;

    // Update interview
    await prisma.interview.update({
      where: { id: req.params.id },
      data: {
        status: 'COMPLETED',
        completedAt: new Date(),
        duration,
        totalScore: Math.round(avgScore),
        categoryScores: finalCategoryScores,
        speechAnalytics: {
          avgWpm, avgSpeechScore,
          totalFillerWords: allFillers.length,
          fillerWordList: [...new Set(allFillers)]
        }
      }
    });

    // Update user stats
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    const newTotalInterviews = user.totalInterviews + 1;
    const newAvgScore = ((user.avgScore * user.totalInterviews) + avgScore) / newTotalInterviews;
    const newBestScore = Math.max(user.bestScore, avgScore);

    let xpGained = XP_INTERVIEW_COMPLETE;
    if (avgScore >= 80) xpGained += XP_SCORE_BONUS;

    const newXp = user.xp + xpGained;

    await prisma.user.update({
      where: { id: req.user.id },
      data: {
        totalInterviews: newTotalInterviews,
        avgScore: newAvgScore,
        bestScore: newBestScore,
        xp: newXp,
      }
    });

    // Save score records for analytics
    for (const [cat, score] of Object.entries(finalCategoryScores)) {
      await prisma.score.create({
        data: {
          userId: req.user.id,
          interviewId: req.params.id,
          topic: cat,
          score,
          category: cat
        }
      });
    }

    // Check achievements
    const achievements = await checkAchievements(req.user.id, {
      totalInterviews: newTotalInterviews,
      avgScore, bestScore: newBestScore,
      streak: user.streak
    });

    const gamification = await syncUserGamification(prisma, req.user.id);

    res.json({
      message: 'Interview completed!',
      summary: {
        totalScore: Math.round(avgScore),
        categoryScores: finalCategoryScores,
        questionsAnswered: responses.length,
        totalQuestions: interview.questions.length,
        duration,
        speechAnalytics: { avgWpm, avgSpeechScore, fillerCount: allFillers.length }
      },
      xpGained,
      newLevel: gamification.level,
      newTotalXp: gamification.xp,
      achievements
    });

  } catch (error) {
    console.error('Complete interview error:', error);
    res.status(500).json({ error: 'Server Error', message: 'Failed to complete interview' });
  }
});

// ─── GET INTERVIEW DETAIL ─────────────────────────────────────────────────────

router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const interview = await prisma.interview.findFirst({
      where: { id: req.params.id, userId: req.user.id },
      include: {
        questions: { orderBy: { orderIndex: 'asc' } },
        responses: true
      }
    });

    if (!interview) return res.status(404).json({ error: 'Interview not found' });

    // Merge questions with their responses
    const questionsWithResponses = interview.questions.map(q => ({
      ...q,
      response: interview.responses.find(r => r.questionId === q.id) || null
    }));

    res.json({ interview: { ...interview, questions: questionsWithResponses } });
  } catch (error) {
    res.status(500).json({ error: 'Failed to get interview' });
  }
});

// ─── LIST INTERVIEWS ──────────────────────────────────────────────────────────

router.get('/', authenticateToken, async (req, res) => {
  try {
    const { page = 1, limit = 10, status, role } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const where = { userId: req.user.id };
    if (status) where.status = status;
    if (role) where.role = { contains: role, mode: 'insensitive' };

    const [interviews, total] = await Promise.all([
      prisma.interview.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: parseInt(limit),
        select: {
          id: true, title: true, role: true, company: true, difficulty: true,
          status: true, totalScore: true, duration: true, createdAt: true, completedAt: true,
          _count: { select: { questions: true, responses: true } }
        }
      }),
      prisma.interview.count({ where })
    ]);

    res.json({
      interviews,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / parseInt(limit)),
        total
      }
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to get interviews' });
  }
});

// ─── GET TRANSCRIPT ───────────────────────────────────────────────────────────

router.get('/:id/transcript', authenticateToken, async (req, res) => {
  try {
    const interview = await prisma.interview.findFirst({
      where: { id: req.params.id, userId: req.user.id },
      include: {
        questions: { orderBy: { orderIndex: 'asc' } },
        responses: true
      }
    });

    if (!interview) return res.status(404).json({ error: 'Interview not found' });

    let transcript = `INTERVIEW TRANSCRIPT\n`;
    transcript += `${'='.repeat(50)}\n`;
    transcript += `Role: ${interview.role}\n`;
    if (interview.company) transcript += `Company: ${interview.company}\n`;
    transcript += `Date: ${new Date(interview.createdAt).toLocaleDateString()}\n`;
    transcript += `Overall Score: ${interview.totalScore || 'N/A'}/100\n`;
    transcript += `${'='.repeat(50)}\n\n`;

    interview.questions.forEach((q, i) => {
      const resp = interview.responses.find(r => r.questionId === q.id);
      transcript += `Q${i + 1}${q.isFollowUp ? ' (Follow-up)' : ''}: ${q.text}\n`;
      transcript += `Category: ${q.category}\n`;
      if (resp) {
        transcript += `Answer: ${resp.answerText || resp.transcript || 'No answer recorded'}\n`;
        transcript += `Score: ${resp.score || 'N/A'}/100\n`;
        if (resp.aiComments) transcript += `Feedback: ${resp.aiComments}\n`;
      }
      transcript += `\n${'-'.repeat(40)}\n\n`;
    });

    res.setHeader('Content-Type', 'text/plain');
    res.setHeader('Content-Disposition', `attachment; filename="interview-${req.params.id}.txt"`);
    res.send(transcript);
  } catch (error) {
    res.status(500).json({ error: 'Failed to generate transcript' });
  }
});

// ─── DELETE INTERVIEW ─────────────────────────────────────────────────────────

router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const interview = await prisma.interview.findFirst({
      where: { id: req.params.id, userId: req.user.id }
    });
    if (!interview) return res.status(404).json({ error: 'Interview not found' });

    await prisma.interview.delete({ where: { id: req.params.id } });
    res.json({ message: 'Interview deleted' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete interview' });
  }
});

// ─── HELPERS ──────────────────────────────────────────────────────────────────

async function checkAchievements(userId, stats) {
  const earned = [];
  const existing = await prisma.achievement.findMany({ where: { userId }, select: { name: true } });
  const existingNames = new Set(existing.map(a => a.name));

  const badges = [
    { condition: stats.totalInterviews === 1, name: 'First Interview', desc: 'Completed your first interview!', icon: '🎯', xp: 150 },
    { condition: stats.totalInterviews === 5, name: 'Interview Streak 5', desc: 'Completed 5 interviews', icon: '🔥', xp: 200 },
    { condition: stats.totalInterviews === 10, name: 'Interview Pro', desc: 'Completed 10 interviews', icon: '⭐', xp: 500 },
    { condition: stats.avgScore >= 90, name: 'Top Scorer', desc: 'Achieved 90+ average score', icon: '🏆', xp: 300 },
    { condition: stats.bestScore === 100, name: 'Perfect Score', desc: 'Scored 100/100 on an interview', icon: '💎', xp: 1000 },
    { condition: stats.streak >= 7, name: 'Weekly Warrior', desc: '7-day login streak', icon: '⚡', xp: 250 },
  ];

  for (const badge of badges) {
    if (badge.condition && !existingNames.has(badge.name)) {
      await prisma.achievement.create({
        data: {
          userId, type: 'badge', name: badge.name,
          description: badge.desc, icon: badge.icon, xpAwarded: badge.xp
        }
      });
      await prisma.user.update({ where: { id: userId }, data: { xp: { increment: badge.xp } } });
      earned.push({ name: badge.name, icon: badge.icon, xp: badge.xp });
    }
  }

  if (earned.length > 0) {
    await syncUserGamification(prisma, userId);
  }

  return earned;
}

export default router;
