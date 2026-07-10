import express from 'express';
import prisma from '../lib/prisma.js';
import { authenticateToken } from '../middleware/auth.js';
import { generateLearningPath } from '../services/aiService.js';
import { syncUserGamification } from '../lib/gamification.js';

const router = express.Router();

// ─── DASHBOARD ANALYTICS ──────────────────────────────────────────────────────

router.get('/dashboard', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;

    const [user, interviews, scores] = await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        select: {
          xp: true, level: true, streak: true, totalInterviews: true,
          avgScore: true, bestScore: true, createdAt: true
        }
      }),
      prisma.interview.findMany({
        where: { userId, status: 'COMPLETED' },
        orderBy: { completedAt: 'asc' },
        select: {
          id: true, role: true, company: true, totalScore: true,
          categoryScores: true, speechAnalytics: true,
          completedAt: true, duration: true, createdAt: true
        }
      }),
      prisma.score.findMany({
        where: { userId },
        orderBy: { recordedAt: 'desc' }
      })
    ]);

    // Score trend (last 10 interviews)
    const scoreTrend = interviews.slice(-10).map((iv, i) => ({
      interview: i + 1,
      score: iv.totalScore || 0,
      date: iv.completedAt ? new Date(iv.completedAt).toLocaleDateString() : '',
      role: iv.role
    }));

    // Category distribution
    const categoryTotals = {};
    const categoryCounts = {};
    scores.forEach(s => {
      if (!categoryTotals[s.topic]) { categoryTotals[s.topic] = 0; categoryCounts[s.topic] = 0; }
      categoryTotals[s.topic] += s.score;
      categoryCounts[s.topic]++;
    });

    const skillHeatmap = Object.entries(categoryTotals).map(([topic, total]) => ({
      topic,
      score: Math.round(total / categoryCounts[topic]),
      count: categoryCounts[topic]
    })).sort((a, b) => b.score - a.score);

    // Category pie chart data
    const categoryDistribution = skillHeatmap.map(s => ({
      name: s.topic,
      value: s.count
    }));

    // Bar chart — top topics by score
    const topicBarData = skillHeatmap.slice(0, 8).map(s => ({
      topic: s.topic.replace('_', ' '),
      score: s.score,
      count: s.count
    }));

    // Speech analytics aggregate
    const speechData = interviews
      .filter(iv => iv.speechAnalytics)
      .map(iv => ({
        date: new Date(iv.completedAt).toLocaleDateString(),
        wpm: iv.speechAnalytics?.avgWpm || 0,
        confidenceScore: iv.speechAnalytics?.avgSpeechScore || 0,
        fillerWords: iv.speechAnalytics?.totalFillerWords || 0
      }));

    // Weak/strong topics
    const weakTopics = skillHeatmap.filter(s => s.score < 70).map(s => s.topic);
    const strongTopics = skillHeatmap.filter(s => s.score >= 80).map(s => s.topic);

    // Recent interviews
    const recentInterviews = await prisma.interview.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 5,
      select: {
        id: true, title: true, role: true, company: true, difficulty: true,
        status: true, totalScore: true, createdAt: true, completedAt: true
      }
    });

    const gamification = await syncUserGamification(prisma, userId);

    res.json({
      stats: {
        totalInterviews: user.totalInterviews,
        avgScore: Math.round(user.avgScore),
        bestScore: Math.round(user.bestScore),
        xp: gamification.xp,
        level: gamification.level,
        levelName: gamification.levelName,
        streak: gamification.streak,
        nextLevelXP: gamification.nextLevelXP,
        currentLevelXP: gamification.currentLevelXP,
        progress: gamification.progress,
        isMaxLevel: gamification.isMaxLevel,
        memberSince: user.createdAt
      },
      charts: {
        scoreTrend,
        categoryDistribution,
        topicBarData,
        speechData
      },
      skillHeatmap,
      weakTopics,
      strongTopics,
      recentInterviews
    });

  } catch (error) {
    console.error('Dashboard analytics error:', error);
    res.status(500).json({ error: 'Server Error', message: 'Failed to get analytics' });
  }
});

// ─── SKILL HEATMAP ────────────────────────────────────────────────────────────

router.get('/skills', authenticateToken, async (req, res) => {
  try {
    const scores = await prisma.score.findMany({
      where: { userId: req.user.id },
      orderBy: { recordedAt: 'desc' }
    });

    const topicGroups = {};
    scores.forEach(s => {
      if (!topicGroups[s.topic]) topicGroups[s.topic] = [];
      topicGroups[s.topic].push(s.score);
    });

    const skillData = Object.entries(topicGroups).map(([topic, scores]) => ({
      topic,
      avgScore: Math.round(scores.reduce((a, b) => a + b, 0) / scores.length),
      attempts: scores.length,
      trend: scores.length > 1 ? scores[0] - scores[scores.length - 1] : 0
    })).sort((a, b) => b.avgScore - a.avgScore);

    res.json({ skills: skillData });
  } catch (error) {
    res.status(500).json({ error: 'Failed to get skill data' });
  }
});

// ─── LEARNING PATH ────────────────────────────────────────────────────────────

router.get('/learning-path', authenticateToken, async (req, res) => {
  try {
    // Get or generate learning path
    let lp = await prisma.learningPath.findUnique({ where: { userId: req.user.id } });

    if (!lp || (new Date() - new Date(lp.updatedAt)) > 7 * 24 * 60 * 60 * 1000) {
      // Generate fresh learning path
      const scores = await prisma.score.findMany({ where: { userId: req.user.id } });

      const topicScores = {};
      scores.forEach(s => {
        if (!topicScores[s.topic]) topicScores[s.topic] = [];
        topicScores[s.topic].push(s.score);
      });

      const avgTopicScores = {};
      Object.entries(topicScores).forEach(([topic, sc]) => {
        avgTopicScores[topic] = Math.round(sc.reduce((a, b) => a + b, 0) / sc.length);
      });

      const learningData = await generateLearningPath(req.user.id, avgTopicScores);

      lp = await prisma.learningPath.upsert({
        where: { userId: req.user.id },
        update: {
          weakTopics: learningData.weakTopics || [],
          strongTopics: Object.entries(avgTopicScores).filter(([, v]) => v >= 80).map(([t, s]) => ({ topic: t, score: s })),
          dailyGoals: learningData.dailyGoals || [],
          practiceQuestions: learningData.practiceQuestions || []
        },
        create: {
          userId: req.user.id,
          weakTopics: learningData.weakTopics || [],
          strongTopics: Object.entries(avgTopicScores).filter(([, v]) => v >= 80).map(([t, s]) => ({ topic: t, score: s })),
          dailyGoals: learningData.dailyGoals || [],
          practiceQuestions: learningData.practiceQuestions || []
        }
      });
    }

    res.json({ learningPath: lp });
  } catch (error) {
    res.status(500).json({ error: 'Failed to get learning path' });
  }
});

// ─── ACHIEVEMENTS ──────────────────────────────────────────────────────────────

router.get('/achievements', authenticateToken, async (req, res) => {
  try {
    const achievements = await prisma.achievement.findMany({
      where: { userId: req.user.id },
      orderBy: { earnedAt: 'desc' }
    });

    const gamification = await syncUserGamification(prisma, req.user.id);

    res.json({
      achievements,
      gamification
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to get achievements' });
  }
});

export default router;
