import express from 'express';
import prisma from '../lib/prisma.js';
import { authenticateToken } from '../middleware/auth.js';
import { resumeUpload } from '../middleware/upload.js';
import { parseResume, generateRoadmap } from '../services/aiService.js';
import { syncUserGamification } from '../lib/gamification.js';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const pdfParseModule = require('pdf-parse');
const PDFParse = pdfParseModule.PDFParse;

const router = express.Router();

// ─── UPLOAD & PARSE RESUME ────────────────────────────────────────────────────

router.post('/upload', authenticateToken, resumeUpload.single('resume'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded', message: 'Please upload a PDF file' });
    }

    // Parse PDF using pdf-parse v2 class-based API (getText returns TextResult with .text)
    let rawText = '';
    let parser;
    try {
      parser = new PDFParse({ data: new Uint8Array(req.file.buffer) });
      const textResult = await parser.getText();
      rawText = textResult?.text || '';
    } catch (pdfError) {
      console.error('PDF parse error:', pdfError);
      return res.status(400).json({ error: 'PDF Parse Error', message: 'Could not read PDF. Please ensure it is a valid, text-based PDF.' });
    } finally {
      if (parser) await parser.destroy().catch(() => {});
    }

    if (rawText.trim().length < 50) {
      return res.status(400).json({ error: 'Invalid PDF', message: 'PDF appears to be empty or image-based. Please use a text-based PDF.' });
    }

    // Extract structured data with Gemini
    const parsed = await parseResume(rawText);

    // Generate roadmap
    const roadmap = await generateRoadmap(parsed);

    // Save to DB
    const resume = await prisma.resume.create({
      data: {
        userId: req.user.id,
        filename: req.file.originalname,
        rawText,
        skills: parsed.skills || [],
        technologies: parsed.technologies || [],
        experience: parsed.experience || [],
        education: parsed.education || [],
        projects: parsed.projects || [],
        roadmap,
        skillAssessment: roadmap.skillAssessment || {}
      }
    });

    // Award XP for first resume upload
    const resumeCount = await prisma.resume.count({ where: { userId: req.user.id } });
    if (resumeCount === 1) {
      await prisma.user.update({ where: { id: req.user.id }, data: { xp: { increment: 200 } } });
      await prisma.achievement.create({
        data: {
          userId: req.user.id, type: 'badge', name: 'Resume Ready',
          description: 'Uploaded and analyzed your first resume',
          icon: '📄', xpAwarded: 200
        }
      });
      await syncUserGamification(prisma, req.user.id);
    }

    res.status(201).json({
      message: 'Resume uploaded and analyzed successfully',
      resume: {
        id: resume.id,
        filename: resume.filename,
        skills: resume.skills,
        technologies: resume.technologies,
        experience: resume.experience,
        education: resume.education,
        projects: resume.projects,
        roadmap: resume.roadmap,
        skillAssessment: resume.skillAssessment,
        parsedAt: resume.parsedAt
      }
    });

  } catch (error) {
    console.error('Resume upload error:', error);
    res.status(500).json({ error: 'Server Error', message: 'Failed to process resume' });
  }
});

// ─── GET LATEST RESUME ────────────────────────────────────────────────────────

router.get('/', authenticateToken, async (req, res) => {
  try {
    const resume = await prisma.resume.findFirst({
      where: { userId: req.user.id },
      orderBy: { parsedAt: 'desc' },
      select: {
        id: true, filename: true, skills: true, technologies: true,
        experience: true, education: true, projects: true,
        roadmap: true, skillAssessment: true, parsedAt: true
      }
    });

    if (!resume) {
      return res.status(404).json({ error: 'Not Found', message: 'No resume found. Please upload your resume.' });
    }

    res.json({ resume });
  } catch (error) {
    res.status(500).json({ error: 'Server Error', message: 'Failed to get resume' });
  }
});

// ─── GET ALL RESUMES ──────────────────────────────────────────────────────────

router.get('/all', authenticateToken, async (req, res) => {
  try {
    const resumes = await prisma.resume.findMany({
      where: { userId: req.user.id },
      orderBy: { parsedAt: 'desc' },
      select: { id: true, filename: true, parsedAt: true, skills: true }
    });
    res.json({ resumes });
  } catch (error) {
    res.status(500).json({ error: 'Server Error', message: 'Failed to get resumes' });
  }
});

// ─── GET ROADMAP ──────────────────────────────────────────────────────────────

router.get('/roadmap', authenticateToken, async (req, res) => {
  try {
    const resume = await prisma.resume.findFirst({
      where: { userId: req.user.id },
      orderBy: { parsedAt: 'desc' },
      select: { roadmap: true, skillAssessment: true, skills: true }
    });

    if (!resume) {
      return res.status(404).json({ error: 'Not Found', message: 'Upload a resume first to get your roadmap' });
    }

    res.json({
      roadmap: resume.roadmap,
      skillAssessment: resume.skillAssessment,
      skills: resume.skills
    });
  } catch (error) {
    res.status(500).json({ error: 'Server Error', message: 'Failed to get roadmap' });
  }
});

// ─── REGENERATE ROADMAP ───────────────────────────────────────────────────────

router.post('/roadmap/regenerate', authenticateToken, async (req, res) => {
  try {
    const { targetRole } = req.body;

    const resume = await prisma.resume.findFirst({
      where: { userId: req.user.id },
      orderBy: { parsedAt: 'desc' }
    });

    if (!resume) {
      return res.status(404).json({ error: 'Not Found', message: 'No resume found' });
    }

    const roadmap = await generateRoadmap({
      skills: resume.skills,
      experience: resume.experience,
      projects: resume.projects,
      education: resume.education
    }, targetRole);

    await prisma.resume.update({
      where: { id: resume.id },
      data: { roadmap, skillAssessment: roadmap.skillAssessment || {} }
    });

    res.json({ message: 'Roadmap regenerated', roadmap });
  } catch (error) {
    res.status(500).json({ error: 'Server Error', message: 'Failed to regenerate roadmap' });
  }
});

export default router;
