import express from 'express';
import bcrypt from 'bcryptjs';
import prisma from '../lib/prisma.js';
import { authenticateToken, generateAccessToken, generateRefreshToken } from '../middleware/auth.js';
import { syncUserGamification } from '../lib/gamification.js';
import jwt from 'jsonwebtoken';

const router = express.Router();

// ─── SIGNUP ──────────────────────────────────────────────────────────────────

router.post('/signup', async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Validation Error', message: 'Name, email, and password are required' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'Validation Error', message: 'Password must be at least 6 characters' });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ error: 'Validation Error', message: 'Please enter a valid email address' });
    }

    const existingUser = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
    if (existingUser) {
      return res.status(409).json({ error: 'Conflict', message: 'An account with this email already exists' });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const user = await prisma.user.create({
      data: {
        name: name.trim(),
        email: email.toLowerCase().trim(),
        passwordHash,
        profile: { create: {} } // Create empty profile
      },
      select: {
        id: true, name: true, email: true, xp: true, level: true, streak: true,
        totalInterviews: true, avgScore: true, createdAt: true
      }
    });

    // Award signup achievement
    await prisma.achievement.create({
      data: {
        userId: user.id,
        type: 'badge',
        name: 'Welcome Aboard!',
        description: 'Created your InterviewMate account',
        icon: '🎉',
        xpAwarded: 100
      }
    });

    await prisma.user.update({ where: { id: user.id }, data: { xp: 100 } });
    const gamification = await syncUserGamification(prisma, user.id);

    const accessToken = generateAccessToken(user.id);
    const refreshToken = generateRefreshToken(user.id);

    // Store refresh token
    await prisma.refreshToken.create({
      data: {
        token: refreshToken,
        userId: user.id,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
      }
    });

    res.status(201).json({
      message: 'Account created successfully',
      accessToken,
      refreshToken,
      user: { ...user, xp: gamification.xp, level: gamification.level }
    });

  } catch (error) {
    console.error('Signup error:', error);
    res.status(500).json({ error: 'Server Error', message: 'Failed to create account' });
  }
});

// ─── LOGIN ────────────────────────────────────────────────────────────────────

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Validation Error', message: 'Email and password are required' });
    }

    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      select: {
        id: true, name: true, email: true, passwordHash: true, isActive: true,
        xp: true, level: true, streak: true, lastStreakDate: true,
        totalInterviews: true, avgScore: true, bestScore: true, createdAt: true
      }
    });

    if (!user || !user.isActive) {
      return res.status(401).json({ error: 'Invalid Credentials', message: 'Invalid email or password' });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid Credentials', message: 'Invalid email or password' });
    }

    // Update streak
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const lastStreak = user.lastStreakDate ? new Date(user.lastStreakDate) : null;
    let newStreak = user.streak;
    let streakBonus = 0;

    if (lastStreak) {
      const dayDiff = Math.floor((today - lastStreak) / (1000 * 60 * 60 * 24));
      if (dayDiff === 1) {
        newStreak += 1;
        streakBonus = 25;
      } else if (dayDiff > 1) {
        newStreak = 1; // Reset streak
      }
    } else {
      newStreak = 1;
    }

    await prisma.user.update({
      where: { id: user.id },
      data: {
        lastLogin: new Date(),
        streak: newStreak,
        lastStreakDate: today,
        xp: { increment: streakBonus }
      }
    });

    const accessToken = generateAccessToken(user.id);
    const refreshToken = generateRefreshToken(user.id);

    await prisma.refreshToken.create({
      data: {
        token: refreshToken,
        userId: user.id,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
      }
    });

    const gamification = await syncUserGamification(prisma, user.id);
    const { passwordHash, ...safeUser } = user;

    res.json({
      message: 'Login successful',
      accessToken,
      refreshToken,
      user: {
        ...safeUser,
        xp: gamification.xp,
        level: gamification.level,
        streak: gamification.streak,
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Server Error', message: 'Failed to login' });
  }
});

// ─── REFRESH TOKEN ────────────────────────────────────────────────────────────

router.post('/refresh', async (req, res) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return res.status(401).json({ error: 'No refresh token' });
    }

    const stored = await prisma.refreshToken.findUnique({ where: { token: refreshToken } });
    if (!stored || stored.expiresAt < new Date()) {
      return res.status(401).json({ error: 'Invalid or expired refresh token' });
    }

    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    const newAccessToken = generateAccessToken(decoded.userId);

    res.json({ accessToken: newAccessToken });
  } catch (error) {
    res.status(401).json({ error: 'Invalid refresh token' });
  }
});

// ─── LOGOUT ───────────────────────────────────────────────────────────────────

router.post('/logout', authenticateToken, async (req, res) => {
  try {
    const { refreshToken } = req.body;
    if (refreshToken) {
      await prisma.refreshToken.deleteMany({ where: { token: refreshToken } });
    }
    res.json({ message: 'Logged out successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Logout failed' });
  }
});

// ─── GET ME ───────────────────────────────────────────────────────────────────

router.get('/me', authenticateToken, async (req, res) => {
  try {
    const gamification = await syncUserGamification(prisma, req.user.id);
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true, name: true, email: true, xp: true, level: true, streak: true,
        totalInterviews: true, avgScore: true, bestScore: true, createdAt: true,
        profile: true,
        achievements: { orderBy: { earnedAt: 'desc' }, take: 10 },
        _count: { select: { interviews: true } }
      }
    });
    res.json({
      user: {
        ...user,
        xp: gamification.xp,
        level: gamification.level,
        streak: gamification.streak,
      }
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to get user' });
  }
});

// ─── UPDATE PROFILE ───────────────────────────────────────────────────────────

router.put('/profile', authenticateToken, async (req, res) => {
  try {
    const { name, bio, targetRole, experience, linkedIn, github, phone } = req.body;

    if (name) {
      await prisma.user.update({ where: { id: req.user.id }, data: { name: name.trim() } });
    }

    const profile = await prisma.profile.upsert({
      where: { userId: req.user.id },
      update: { bio, targetRole, experience, linkedIn, github, phone },
      create: { userId: req.user.id, bio, targetRole, experience, linkedIn, github, phone }
    });

    res.json({ message: 'Profile updated', profile });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

// ─── CHANGE PASSWORD ──────────────────────────────────────────────────────────

router.put('/change-password', authenticateToken, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);

    if (!isMatch) {
      return res.status(401).json({ error: 'Current password is incorrect' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters' });
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);
    await prisma.user.update({ where: { id: req.user.id }, data: { passwordHash } });

    res.json({ message: 'Password changed successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to change password' });
  }
});

export default router;