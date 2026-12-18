import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import multer from 'multer';
import { z } from 'zod';
import { createServer as createViteServer } from 'vite';
import {
  hashPassword,
  verifyPassword,
  signToken,
  requireAuth,
  requireAdmin,
  rateLimitMiddleware,
  type AuthenticatedRequest,
} from './server/auth';
import { getDb, saveDb, createId } from './server/db';
import { parseUploadedDocument } from './server/parser';
import {
  AiNotConfiguredError,
  isAiConfigured,
  embedTexts,
  extractProfileWithGemini,
  analyzeResumeWithGemini,
  analyzeJobDescriptionWithGemini,
  generateMatchRecommendationsWithGemini,
  generateSkillGapPlanWithGemini,
  generateLearningRoadmapWithGemini,
  answerRagQueryWithGemini,
  generateInterviewQuestionsWithGemini,
  startMockInterviewWithGemini,
  evaluateMockAnswerWithGemini,
  finalizeMockReportWithGemini,
} from './server/ai';
import {
  chunkText,
  classifySkills,
  computePlacementReadiness,
  cosineSimilarity,
  extractDeterministicProfile,
  lexicalRelevanceScore,
} from './src/lib/placementEngine';

const PORT = 3000;
const app = express();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

app.set('trust proxy', 1);
app.use(express.json({ limit: '4mb' }));
app.use('/api', rateLimitMiddleware(180, 60_000));

// Optional Python FastAPI Proxy Layer when PYTHON_BACKEND_URL is explicitly configured
const pythonBackendUrl = process.env.PYTHON_BACKEND_URL?.trim();
if (pythonBackendUrl) {
  app.use('/api', async (req, res, next) => {
    if (req.path === '/health') return next();
    try {
      const targetUrl = `${pythonBackendUrl.replace(/\/$/, '')}/api${req.url}`;
      const headers: Record<string, string> = {};
      if (req.headers.authorization) headers['authorization'] = req.headers.authorization;
      if (req.headers['content-type']) headers['content-type'] = req.headers['content-type'];
      const upstream = await fetch(targetUrl, {
        method: req.method,
        headers,
        body: ['GET', 'HEAD'].includes(req.method) ? undefined : JSON.stringify(req.body),
      });
      const text = await upstream.text();
      res.status(upstream.status);
      const ct = upstream.headers.get('content-type');
      if (ct) res.setHeader('content-type', ct);
      res.send(text);
    } catch {
      next(); // Fall back to local Express handler if external FastAPI isn't reachable
    }
  });
}

function handleError(res: express.Response, err: unknown) {
  if (err instanceof AiNotConfiguredError) {
    res.status(err.statusCode).json({ error: err.message, code: err.code });
    return;
  }
  if (err instanceof z.ZodError) {
    res.status(400).json({ error: err.issues.map((i) => i.message).join('; ') });
    return;
  }
  const message = err instanceof Error ? err.message : 'Unexpected server error.';
  console.error('[API Error]', message);
  res.status(500).json({ error: message });
}

// ---------------------------------------------------------------------------
// Health & Status
// ---------------------------------------------------------------------------
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    aiConfigured: isAiConfigured(),
    pythonBackendConfigured: Boolean(pythonBackendUrl),
    mode: isAiConfigured() ? 'live_ai' : 'demo_and_deterministic',
  });
});

// ---------------------------------------------------------------------------
// Authentication Routes
// ---------------------------------------------------------------------------
const registerSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(8).max(128),
  college: z.string().trim().min(2).max(140).optional(),
  department: z.string().trim().min(2).max(100).optional(),
  graduationYear: z.number().int().min(2024).max(2032).optional(),
});

app.post('/api/auth/register', (req, res) => {
  try {
    const body = registerSchema.parse(req.body);
    const db = getDb();
    if (db.users.some((u) => u.email.toLowerCase() === body.email)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const now = new Date().toISOString();
    const userId = createId('user');
    const user = {
      id: userId,
      email: body.email,
      passwordHash: hashPassword(body.password),
      fullName: body.fullName,
      role: 'student' as const,
      isDemo: false,
      createdAt: now,
      updatedAt: now,
    };

    db.users.push(user);
    db.studentProfiles.push({
      userId,
      fullName: body.fullName,
      email: body.email,
      college: body.college || 'University Campus',
      department: body.department || 'Computer Science & Engineering',
      graduationYear: body.graduationYear || 2026,
      cgpa: 8.0,
      technicalSkills: [],
      programmingLanguages: [],
      frameworks: [],
      certifications: [],
      projects: [],
      internships: [],
      achievements: [],
      preferredRoles: ['Software Engineer'],
      targetCompanies: ['Google', 'Microsoft'],
      dsaScore: 50,
      coreCsScore: 55,
      updatedAt: now,
    });
    saveDb(db);

    const token = signToken({
      sub: user.id,
      email: user.email,
      role: user.role,
      fullName: user.fullName,
    });

    res.status(201).json({
      token,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        isDemo: user.isDemo,
      },
    });
  } catch (err) {
    handleError(res, err);
  }
});

const loginSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(1),
});

app.post('/api/auth/login', (req, res) => {
  try {
    const body = loginSchema.parse(req.body);
    const db = getDb();
    const user = db.users.find((u) => u.email.toLowerCase() === body.email);
    if (!user || !verifyPassword(body.password, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = signToken({
      sub: user.id,
      email: user.email,
      role: user.role,
      fullName: user.fullName,
    });

    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        isDemo: user.isDemo,
      },
    });
  } catch (err) {
    handleError(res, err);
  }
});

app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const user = db.users.find((u) => u.id === req.user?.sub);
  if (!user) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }
  const profile = db.studentProfiles.find((p) => p.userId === user.id) || null;
  res.json({
    user: {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      isDemo: user.isDemo,
    },
    profile,
  });
});

// ---------------------------------------------------------------------------
// Student Profile Update
// ---------------------------------------------------------------------------
const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(2).max(100).optional(),
  college: z.string().trim().max(160).optional(),
  department: z.string().trim().max(120).optional(),
  graduationYear: z.number().int().min(2020).max(2035).optional(),
  cgpa: z.number().min(0).max(10).optional(),
  technicalSkills: z.array(z.string().trim()).optional(),
  programmingLanguages: z.array(z.string().trim()).optional(),
  frameworks: z.array(z.string().trim()).optional(),
  certifications: z.array(z.string().trim()).optional(),
  achievements: z.array(z.string().trim()).optional(),
  preferredRoles: z.array(z.string().trim()).optional(),
  targetCompanies: z.array(z.string().trim()).optional(),
  projects: z
    .array(
      z.object({
        title: z.string(),
        summary: z.string(),
        techStack: z.array(z.string()),
      })
    )
    .optional(),
  internships: z
    .array(
      z.object({
        role: z.string(),
        company: z.string(),
        duration: z.string(),
        highlights: z.string(),
      })
    )
    .optional(),
  dsaScore: z.number().min(0).max(100).optional(),
  coreCsScore: z.number().min(0).max(100).optional(),
});

app.put('/api/profile', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const body = profileUpdateSchema.parse(req.body);
    const db = getDb();
    const userId = req.user!.sub;
    let profile = db.studentProfiles.find((p) => p.userId === userId);
    if (!profile) {
      profile = {
        userId,
        fullName: req.user!.fullName,
        email: req.user!.email,
        college: '',
        department: '',
        graduationYear: 2026,
        cgpa: 0,
        technicalSkills: [],
        programmingLanguages: [],
        frameworks: [],
        certifications: [],
        projects: [],
        internships: [],
        achievements: [],
        preferredRoles: [],
        targetCompanies: [],
        dsaScore: 50,
        coreCsScore: 50,
        updatedAt: new Date().toISOString(),
      };
      db.studentProfiles.push(profile);
    }
    Object.assign(profile, body, { updatedAt: new Date().toISOString() });
    if (body.fullName) {
      const user = db.users.find((u) => u.id === userId);
      if (user) {
        user.fullName = body.fullName;
        user.updatedAt = profile.updatedAt;
      }
    }
    saveDb(db);
    res.json({ profile });
  } catch (err) {
    handleError(res, err);
  }
});

// ---------------------------------------------------------------------------
// Resume Upload, History, Extraction, Analysis & Privacy Deletion
// ---------------------------------------------------------------------------
app.post(
  '/api/resume/upload',
  requireAuth,
  upload.single('file'),
  async (req: AuthenticatedRequest, res) => {
    try {
      const userId = req.user!.sub;
      let rawText = '';
      let fileName = 'Pasted_Resume.txt';
      let fileType: 'pdf' | 'docx' | 'text' = 'text';
      let fileSizeBytes = 0;

      if (req.file) {
        const parsed = await parseUploadedDocument(
          req.file.buffer,
          req.file.originalname,
          req.file.mimetype,
          ['.pdf', '.docx']
        );
        rawText = parsed.text;
        fileName = req.file.originalname;
        fileType = parsed.fileType;
        fileSizeBytes = req.file.size;
      } else if (typeof req.body?.rawText === 'string' && req.body.rawText.trim().length >= 30) {
        rawText = req.body.rawText.trim();
        fileName = typeof req.body.fileName === 'string' && req.body.fileName.trim() ? req.body.fileName.trim() : 'Pasted_Resume.txt';
        fileType = 'text';
        fileSizeBytes = Buffer.byteLength(rawText, 'utf8');
      } else {
        res.status(400).json({ error: 'Please upload a PDF/DOCX file or paste at least 30 characters of resume text.' });
        return;
      }

      const deterministic = extractDeterministicProfile(rawText);
      let aiExtracted: Awaited<ReturnType<typeof extractProfileWithGemini>> | null = null;
      let usedAiExtraction = false;

      if (isAiConfigured()) {
        try {
          aiExtracted = await extractProfileWithGemini(rawText);
          usedAiExtraction = true;
        } catch (aiErr) {
          console.warn('[Resume Extraction] Gemini fallback to deterministic parser:', aiErr);
        }
      }

      const db = getDb();
      const userResumes = db.resumes.filter((r) => r.userId === userId);
      userResumes.forEach((r) => {
        r.isActive = false;
      });

      const mergedSummary = {
        email: aiExtracted?.email || deterministic.email,
        phone: aiExtracted?.phone || deterministic.phone,
        education: deterministic.education.length
          ? deterministic.education
          : [aiExtracted?.college, aiExtracted?.department].filter(Boolean).join(' — ')
            ? [[aiExtracted?.college, aiExtracted?.department].filter(Boolean).join(' — ')]
            : [],
        technicalSkills: Array.from(
          new Set([...(aiExtracted?.technicalSkills || []), ...deterministic.technicalSkills])
        ),
        programmingLanguages: Array.from(
          new Set([...(aiExtracted?.programmingLanguages || []), ...deterministic.programmingLanguages])
        ),
        frameworks: Array.from(
          new Set([...(aiExtracted?.frameworks || []), ...deterministic.frameworks])
        ),
        projects: aiExtracted?.projects?.length
          ? aiExtracted.projects.map((p) => `${p.title}: ${p.summary}`)
          : deterministic.projects,
        internships: aiExtracted?.internships?.length
          ? aiExtracted.internships.map((i) => `${i.role} at ${i.company} (${i.duration})`)
          : deterministic.internships,
        certifications: aiExtracted?.certifications?.length
          ? aiExtracted.certifications
          : deterministic.certifications,
        achievements: aiExtracted?.achievements?.length
          ? aiExtracted.achievements
          : deterministic.achievements,
      };

      const record = {
        id: createId('res'),
        userId,
        version: userResumes.length + 1,
        fileName,
        fileType,
        fileSizeBytes,
        rawText,
        extractedSummary: mergedSummary,
        isActive: true,
        createdAt: new Date().toISOString(),
      };
      db.resumes.unshift(record);

      // Update student profile non-destructively from extracted factual fields
      const profile = db.studentProfiles.find((p) => p.userId === userId);
      if (profile) {
        if (mergedSummary.technicalSkills.length) {
          profile.technicalSkills = Array.from(
            new Set([...profile.technicalSkills, ...mergedSummary.technicalSkills])
          );
        }
        if (mergedSummary.programmingLanguages.length) {
          profile.programmingLanguages = Array.from(
            new Set([...profile.programmingLanguages, ...mergedSummary.programmingLanguages])
          );
        }
        if (mergedSummary.frameworks.length) {
          profile.frameworks = Array.from(
            new Set([...profile.frameworks, ...mergedSummary.frameworks])
          );
        }
        if (aiExtracted?.college) profile.college = aiExtracted.college;
        if (aiExtracted?.department) profile.department = aiExtracted.department;
        if (aiExtracted?.cgpa && aiExtracted.cgpa > 0 && aiExtracted.cgpa <= 10) {
          profile.cgpa = aiExtracted.cgpa;
        }
        if (aiExtracted?.projects?.length) profile.projects = aiExtracted.projects;
        if (aiExtracted?.internships?.length) profile.internships = aiExtracted.internships;
        if (mergedSummary.certifications.length) profile.certifications = mergedSummary.certifications;
        if (mergedSummary.achievements.length) profile.achievements = mergedSummary.achievements;
        profile.updatedAt = new Date().toISOString();
      }

      saveDb(db);
      res.status(201).json({
        resume: record,
        usedAiExtraction,
      });
    } catch (err) {
      handleError(res, err);
    }
  }
);

app.get('/api/resume/history', requireAuth, (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const userId = req.user!.sub;
  const resumes = db.resumes.filter((r) => r.userId === userId);
  const analyses = db.resumeAnalyses.filter((a) => a.userId === userId);
  res.json({ resumes, analyses });
});

app.get('/api/resume/:resumeId', requireAuth, (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const resume = db.resumes.find((r) => r.id === req.params.resumeId);
  if (!resume) {
    res.status(404).json({ error: 'Resume not found.' });
    return;
  }
  if (resume.userId !== req.user!.sub && req.user!.role !== 'admin') {
    res.status(403).json({ error: 'You do not have permission to view this resume.' });
    return;
  }
  res.json({ resume });
});

app.delete('/api/resume/:resumeId', requireAuth, (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const idx = db.resumes.findIndex((r) => r.id === req.params.resumeId);
  if (idx === -1) {
    res.status(404).json({ error: 'Resume not found.' });
    return;
  }
  const target = db.resumes[idx];
  if (target.userId !== req.user!.sub && req.user!.role !== 'admin') {
    res.status(403).json({ error: 'You can only delete your own resumes.' });
    return;
  }
  db.resumes.splice(idx, 1);
  db.resumeAnalyses = db.resumeAnalyses.filter((a) => a.resumeId !== target.id);
  const remaining = db.resumes.filter((r) => r.userId === target.userId);
  if (remaining.length > 0 && !remaining.some((r) => r.isActive)) {
    remaining[0].isActive = true;
  }
  saveDb(db);
  res.json({ deleted: true });
});

const analyzeResumeSchema = z.object({
  resumeId: z.string().optional(),
  targetRole: z.string().trim().min(2).max(120).default('Software Engineer'),
});

app.post('/api/resume/analyze', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const body = analyzeResumeSchema.parse(req.body);
    const db = getDb();
    const userId = req.user!.sub;
    const resume = body.resumeId
      ? db.resumes.find((r) => r.id === body.resumeId && r.userId === userId)
      : db.resumes.find((r) => r.userId === userId && r.isActive) ||
        db.resumes.find((r) => r.userId === userId);

    if (!resume) {
      res.status(404).json({ error: 'Upload a resume first before running AI analysis.' });
      return;
    }

    const aiResult = await analyzeResumeWithGemini(resume.rawText, body.targetRole);
    const analysis = {
      id: createId('ra'),
      resumeId: resume.id,
      userId,
      targetRole: body.targetRole,
      estimatedAtsScore: Math.max(0, Math.min(100, aiResult.estimatedAtsScore)),
      overallAssessment: aiResult.overallAssessment,
      isDemoSeed: false,
      sectionScores: aiResult.sectionScores,
      missingKeywords: aiResult.missingKeywords,
      weakBullets: aiResult.weakBullets,
      actionVerbSuggestions: aiResult.actionVerbSuggestions,
      projectImprovements: aiResult.projectImprovements,
      recommendations: aiResult.recommendations,
      methodologyDisclaimer:
        'Estimated ATS compatibility assessment generated by Gemini AI based on structure, keyword relevance, and measurable impact. It does not reproduce proprietary commercial ATS scoring.',
      createdAt: new Date().toISOString(),
    };
    db.resumeAnalyses.unshift(analysis);
    saveDb(db);
    res.json({ analysis });
  } catch (err) {
    handleError(res, err);
  }
});

// ---------------------------------------------------------------------------
// Job Descriptions & Semantic Matching Engine
// ---------------------------------------------------------------------------
app.get('/api/jobs', requireAuth, (_req, res) => {
  const db = getDb();
  res.json({ jobs: db.jobDescriptions });
});

app.get('/api/jobs/matches', requireAuth, (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const matches = db.jobMatches.filter((m) => m.userId === req.user!.sub);
  res.json({ matches });
});

app.post(
  '/api/jobs/analyze',
  requireAuth,
  upload.single('file'),
  async (req: AuthenticatedRequest, res) => {
    try {
      const companyName = String(req.body?.companyName || '').trim();
      const roleTitle = String(req.body?.roleTitle || '').trim();
      const experienceRequired = String(req.body?.experienceRequired || '0–1 years').trim();
      let rawText = typeof req.body?.rawText === 'string' ? req.body.rawText.trim() : '';

      if (req.file) {
        const parsed = await parseUploadedDocument(
          req.file.buffer,
          req.file.originalname,
          req.file.mimetype,
          ['.pdf', '.docx', '.txt', '.md']
        );
        rawText = parsed.text;
      }

      if (!companyName || !roleTitle || rawText.length < 30) {
        res.status(400).json({
          error: 'Company name, role title, and at least 30 characters of job description text are required.',
        });
        return;
      }

      const structured = await analyzeJobDescriptionWithGemini(rawText, companyName, roleTitle);
      const [embedding] = await embedTexts([rawText]);
      const db = getDb();
      const jd = {
        id: createId('job'),
        createdByUserId: req.user!.sub,
        companyName,
        roleTitle,
        experienceRequired,
        rawText,
        structured,
        embedding,
        isDemoSeed: false,
        createdAt: new Date().toISOString(),
      };
      db.jobDescriptions.unshift(jd);
      saveDb(db);
      res.status(201).json({ job: jd });
    } catch (err) {
      handleError(res, err);
    }
  }
);

const matchJobSchema = z.object({
  jobId: z.string().min(1),
  resumeId: z.string().optional(),
});

app.post('/api/jobs/match', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const body = matchJobSchema.parse(req.body);
    const db = getDb();
    const userId = req.user!.sub;
    const job = db.jobDescriptions.find((j) => j.id === body.jobId);
    if (!job) {
      res.status(404).json({ error: 'Job description not found.' });
      return;
    }

    const resume = body.resumeId
      ? db.resumes.find((r) => r.id === body.resumeId && r.userId === userId)
      : db.resumes.find((r) => r.userId === userId && r.isActive) ||
        db.resumes.find((r) => r.userId === userId);
    if (!resume) {
      res.status(404).json({ error: 'Upload a resume first to match against this job description.' });
      return;
    }

    const profile = db.studentProfiles.find((p) => p.userId === userId);
    const studentSkills = Array.from(
      new Set([
        ...(profile?.technicalSkills || []),
        ...(profile?.programmingLanguages || []),
        ...(profile?.frameworks || []),
        ...resume.extractedSummary.technicalSkills,
        ...resume.extractedSummary.programmingLanguages,
        ...resume.extractedSummary.frameworks,
      ])
    );

    const skillClass = classifySkills(
      studentSkills,
      [...job.structured.requiredTechnicalSkills, ...job.structured.programmingLanguages, ...job.structured.frameworks],
      [...job.structured.preferredTechnicalSkills, ...job.structured.toolsAndTech]
    );

    // Semantic Embedding Vector Comparison (Gemini Embedding 2)
    const [resumeVec, jdVec] = await embedTexts([resume.rawText, job.rawText]);
    const simRaw = cosineSimilarity(resumeVec, jdVec);
    const semanticSimilarityPct = Math.max(0, Math.min(100, Math.round(simRaw * 100)));

    const aiInsights = await generateMatchRecommendationsWithGemini({
      resumeText: resume.rawText,
      jdText: job.rawText,
      roleTitle: job.roleTitle,
      matchedSkills: [...skillClass.stronglyMatched, ...skillClass.partiallyMatched],
      missingSkills: skillClass.missingSkills,
      semanticSimilarityPct,
    });

    const overallMatchScore = Math.round(
      semanticSimilarityPct * 0.25 +
        skillClass.overallSkillMatchPct * 0.35 +
        aiInsights.experienceMatchPct * 0.15 +
        aiInsights.educationMatchPct * 0.10 +
        aiInsights.projectRelevancePct * 0.15
    );

    const match = {
      id: createId('match'),
      userId,
      resumeId: resume.id,
      jobId: job.id,
      companyName: job.companyName,
      roleTitle: job.roleTitle,
      overallMatchScore,
      semanticSimilarityPct,
      technicalSkillMatchPct: skillClass.overallSkillMatchPct,
      experienceMatchPct: aiInsights.experienceMatchPct,
      educationMatchPct: aiInsights.educationMatchPct,
      projectRelevancePct: aiInsights.projectRelevancePct,
      requiredSkillCoveragePct: skillClass.requiredCoveragePct,
      matchedSkills: skillClass.stronglyMatched,
      partiallyMatchedSkills: skillClass.partiallyMatched,
      missingSkills: skillClass.missingSkills,
      additionalSkills: skillClass.additionalSkills,
      recommendations: aiInsights.recommendations,
      methodologyNote:
        'Uses Gemini semantic embeddings (cosine similarity) paired with explicit required/preferred skill coverage and Gemini structured review. Semantic similarity reflects textual alignment, not a hiring probability.',
      isDemoSeed: false,
      createdAt: new Date().toISOString(),
    };
    db.jobMatches.unshift(match);
    saveDb(db);
    res.json({ match });
  } catch (err) {
    handleError(res, err);
  }
});

// ---------------------------------------------------------------------------
// Skill Gap Analysis & Recommendations
// ---------------------------------------------------------------------------
app.get('/api/skills/recommendations', requireAuth, (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const plans = db.skillGapPlans.filter((p) => p.userId === req.user!.sub);
  res.json({ plans });
});

const gapAnalysisSchema = z.object({
  jobId: z.string().min(1),
  prepDays: z.number().int().min(3).max(180).default(28),
});

app.post('/api/skills/gap-analysis', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const body = gapAnalysisSchema.parse(req.body);
    const db = getDb();
    const userId = req.user!.sub;
    const job = db.jobDescriptions.find((j) => j.id === body.jobId);
    if (!job) {
      res.status(404).json({ error: 'Selected job description not found.' });
      return;
    }

    const profile = db.studentProfiles.find((p) => p.userId === userId);
    const resume = db.resumes.find((r) => r.userId === userId && r.isActive);
    const studentSkills = Array.from(
      new Set([
        ...(profile?.technicalSkills || []),
        ...(profile?.programmingLanguages || []),
        ...(profile?.frameworks || []),
        ...(resume?.extractedSummary.technicalSkills || []),
      ])
    );

    const classified = classifySkills(
      studentSkills,
      [...job.structured.requiredTechnicalSkills, ...job.structured.programmingLanguages, ...job.structured.frameworks],
      [...job.structured.preferredTechnicalSkills, ...job.structured.toolsAndTech]
    );

    let gapItems: Awaited<ReturnType<typeof generateSkillGapPlanWithGemini>>['gapItems'] = [];
    if (classified.missingSkills.length > 0 || classified.partiallyMatched.length > 0) {
      const aiPlan = await generateSkillGapPlanWithGemini({
        roleTitle: job.roleTitle,
        missingSkills: classified.missingSkills,
        partiallyMatched: classified.partiallyMatched,
        prepDays: body.prepDays,
      });
      gapItems = aiPlan.gapItems;
    }

    const plan = {
      id: createId('sgap'),
      userId,
      jobId: job.id,
      roleTitle: `${job.companyName} — ${job.roleTitle}`,
      stronglyMatched: classified.stronglyMatched,
      partiallyMatched: classified.partiallyMatched,
      missingSkills: classified.missingSkills,
      additionalSkills: classified.additionalSkills,
      gapItems,
      isDemoSeed: false,
      createdAt: new Date().toISOString(),
    };
    db.skillGapPlans.unshift(plan);
    saveDb(db);
    res.json({ plan });
  } catch (err) {
    handleError(res, err);
  }
});

// ---------------------------------------------------------------------------
// Personalized AI Learning Roadmap
// ---------------------------------------------------------------------------
app.get('/api/roadmap', requireAuth, (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const roadmaps = db.learningRoadmaps.filter((r) => r.userId === req.user!.sub);
  res.json({ roadmaps });
});

const roadmapGenerateSchema = z.object({
  targetCompany: z.string().trim().min(1).max(100),
  targetRole: z.string().trim().min(2).max(120),
  prepDays: z.number().int().min(7).max(90).default(28),
  hoursPerDay: z.number().min(0.5).max(12).default(2.5),
  prepLevel: z.enum(['Beginner', 'Intermediate', 'Advanced']).default('Intermediate'),
  missingSkills: z.array(z.string()).optional(),
});

app.post('/api/roadmap/generate', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const body = roadmapGenerateSchema.parse(req.body);
    const db = getDb();
    const userId = req.user!.sub;
    const profile = db.studentProfiles.find((p) => p.userId === userId);
    const latestGap = db.skillGapPlans.find((g) => g.userId === userId);

    const currentSkills = Array.from(
      new Set([
        ...(profile?.technicalSkills || []),
        ...(profile?.programmingLanguages || []),
        ...(profile?.frameworks || []),
      ])
    );
    const missingSkills = body.missingSkills?.length
      ? body.missingSkills
      : latestGap?.missingSkills || ['Docker', 'System Design', 'CI/CD'];

    const generated = await generateLearningRoadmapWithGemini({
      targetCompany: body.targetCompany,
      targetRole: body.targetRole,
      currentSkills,
      missingSkills,
      prepDays: body.prepDays,
      hoursPerDay: body.hoursPerDay,
      prepLevel: body.prepLevel,
    });

    const now = new Date().toISOString();
    const roadmap = {
      id: createId('road'),
      userId,
      targetCompany: body.targetCompany,
      targetRole: body.targetRole,
      prepDays: body.prepDays,
      hoursPerDay: body.hoursPerDay,
      prepLevel: body.prepLevel,
      weeklyMilestones: generated.weeklyMilestones,
      tasks: generated.tasks.map((t) => ({
        ...t,
        id: createId('rtask'),
        completed: false,
      })),
      isDemoSeed: false,
      createdAt: now,
      updatedAt: now,
    };

    db.learningRoadmaps.unshift(roadmap);
    saveDb(db);
    res.status(201).json({ roadmap });
  } catch (err) {
    handleError(res, err);
  }
});

app.put('/api/roadmap/tasks/:taskId', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const { completed } = z.object({ completed: z.boolean() }).parse(req.body);
    const db = getDb();
    const userId = req.user!.sub;
    for (const roadmap of db.learningRoadmaps) {
      if (roadmap.userId !== userId) continue;
      const task = roadmap.tasks.find((t) => t.id === req.params.taskId);
      if (task) {
        task.completed = completed;
        roadmap.updatedAt = new Date().toISOString();
        saveDb(db);
        res.json({ task, roadmapId: roadmap.id });
        return;
      }
    }
    res.status(404).json({ error: 'Roadmap task not found.' });
  } catch (err) {
    handleError(res, err);
  }
});

// ---------------------------------------------------------------------------
// Company Preparation Hub
// ---------------------------------------------------------------------------
app.get('/api/companies', requireAuth, (_req, res) => {
  const db = getDb();
  res.json({ companies: db.companies });
});

const companyCreateSchema = z.object({
  name: z.string().trim().min(2).max(80),
  sector: z.string().trim().min(2).max(120),
  overview: z.string().trim().min(10).max(600),
  commonRoles: z.array(z.string().trim()).min(1),
  requiredTechnicalSkills: z.array(z.string().trim()).min(1),
  csFundamentals: z.array(z.string().trim()).optional(),
  dsaTopics: z.array(z.string().trim()).optional(),
  aptitudeTopics: z.array(z.string().trim()).optional(),
  behavioralFocus: z.array(z.string().trim()).optional(),
});

app.post('/api/companies', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const body = companyCreateSchema.parse(req.body);
    const db = getDb();
    const now = new Date().toISOString();
    const company = {
      id: createId('comp'),
      name: body.name,
      sector: body.sector,
      overview: body.overview,
      commonRoles: body.commonRoles,
      requiredTechnicalSkills: body.requiredTechnicalSkills,
      csFundamentals: body.csFundamentals || ['DBMS', 'Operating Systems', 'Computer Networks', 'OOP'],
      dsaTopics: body.dsaTopics || ['Arrays & Strings', 'Trees', 'Graphs', 'Dynamic Programming'],
      aptitudeTopics: body.aptitudeTopics || ['Quantitative Reasoning', 'Logical Analysis'],
      behavioralFocus: body.behavioralFocus || ['Ownership', 'Team Collaboration', 'Problem Solving'],
      practiceQuestions: [],
      preparationRoadmap: ['Review target role stack', 'Practice core DSA patterns', 'Run a company-focused mock interview'],
      criteriaNote: 'Practice guidance only — not official hiring criteria or confidential historical questions.',
      updatedAt: now,
    };
    db.companies.push(company);
    saveDb(db);
    res.status(201).json({ company });
  } catch (err) {
    handleError(res, err);
  }
});

app.put('/api/companies/:companyId', requireAuth, requireAdmin, (req: AuthenticatedRequest, res) => {
  try {
    const body = companyCreateSchema.partial().parse(req.body);
    const db = getDb();
    const company = db.companies.find((c) => c.id === req.params.companyId);
    if (!company) {
      res.status(404).json({ error: 'Company not found.' });
      return;
    }
    Object.assign(company, body, { updatedAt: new Date().toISOString() });
    saveDb(db);
    res.json({ company });
  } catch (err) {
    handleError(res, err);
  }
});

// ---------------------------------------------------------------------------
// RAG Interview Knowledge Base
// ---------------------------------------------------------------------------
app.get('/api/rag/documents', requireAuth, (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const userId = req.user!.sub;
  const docs = db.knowledgeDocuments
    .filter((d) => d.isShared || d.userId === userId || req.user!.role === 'admin')
    .map((d) => ({
      id: d.id,
      title: d.title,
      category: d.category,
      fileName: d.fileName,
      isShared: d.isShared,
      chunkCount: db.knowledgeChunks.filter((c) => c.documentId === d.id).length,
      createdAt: d.createdAt,
      owner: d.userId === userId,
    }));
  res.json({ documents: docs });
});

app.post(
  '/api/rag/upload',
  requireAuth,
  upload.single('file'),
  async (req: AuthenticatedRequest, res) => {
    try {
      const title = String(req.body?.title || '').trim();
      const category = String(req.body?.category || 'Technical Notes').trim();
      const isShared = req.user!.role === 'admin' && req.body?.isShared !== 'false';
      let rawText = typeof req.body?.rawText === 'string' ? req.body.rawText.trim() : '';
      let fileName = 'notes.md';

      if (req.file) {
        const parsed = await parseUploadedDocument(
          req.file.buffer,
          req.file.originalname,
          req.file.mimetype,
          ['.pdf', '.docx', '.txt', '.md']
        );
        rawText = parsed.text;
        fileName = req.file.originalname;
      }

      if (!title || rawText.length < 30) {
        res.status(400).json({ error: 'Document title and at least 30 characters of content are required.' });
        return;
      }

      const chunksText = chunkText(rawText, 600, 100);
      let vectors: number[][] = [];
      let embeddedWithGemini = false;
      if (isAiConfigured()) {
        vectors = await embedTexts(chunksText);
        embeddedWithGemini = true;
      }

      const db = getDb();
      const docId = createId('kdoc');
      const now = new Date().toISOString();
      const doc = {
        id: docId,
        userId: req.user!.sub,
        title,
        category,
        fileName,
        isShared,
        rawText,
        createdAt: now,
      };
      db.knowledgeDocuments.unshift(doc);

      chunksText.forEach((text, idx) => {
        db.knowledgeChunks.push({
          id: createId('kchunk'),
          documentId: docId,
          documentTitle: title,
          category,
          chunkIndex: idx,
          text,
          embedding: vectors[idx],
        });
      });

      saveDb(db);
      res.status(201).json({
        document: {
          id: doc.id,
          title: doc.title,
          category: doc.category,
          fileName: doc.fileName,
          isShared: doc.isShared,
          chunkCount: chunksText.length,
          createdAt: doc.createdAt,
        },
        embeddedWithGemini,
      });
    } catch (err) {
      handleError(res, err);
    }
  }
);

app.delete('/api/rag/documents/:docId', requireAuth, (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const idx = db.knowledgeDocuments.findIndex((d) => d.id === req.params.docId);
  if (idx === -1) {
    res.status(404).json({ error: 'Knowledge document not found.' });
    return;
  }
  const doc = db.knowledgeDocuments[idx];
  if (doc.userId !== req.user!.sub && req.user!.role !== 'admin') {
    res.status(403).json({ error: 'Cannot delete another user’s private knowledge document.' });
    return;
  }
  db.knowledgeDocuments.splice(idx, 1);
  db.knowledgeChunks = db.knowledgeChunks.filter((c) => c.documentId !== doc.id);
  saveDb(db);
  res.json({ deleted: true });
});

app.post('/api/rag/query', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { question, category } = z
      .object({
        question: z.string().trim().min(3).max(600),
        category: z.string().optional(),
      })
      .parse(req.body);

    const db = getDb();
    const userId = req.user!.sub;
    const accessibleDocIds = new Set(
      db.knowledgeDocuments
        .filter((d) => d.isShared || d.userId === userId || req.user!.role === 'admin')
        .map((d) => d.id)
    );

    const candidateChunks = db.knowledgeChunks.filter(
      (c) =>
        accessibleDocIds.has(c.documentId) &&
        (!category || category === 'All' || c.category === category)
    );

    // Ensure Gemini AI is configured for embeddings + grounded generation
    const [queryVec] = await embedTexts([question]);

    // Backfill embeddings on unembedded seed chunks on demand
    const unembedded = candidateChunks.filter((c) => !c.embedding || c.embedding.length === 0);
    if (unembedded.length > 0) {
      const batch = unembedded.slice(0, 12);
      const vecs = await embedTexts(batch.map((b) => b.text));
      batch.forEach((chunk, i) => {
        chunk.embedding = vecs[i];
      });
      saveDb(db);
    }

    const scored = candidateChunks
      .map((c) => {
        const semantic = c.embedding?.length ? cosineSimilarity(queryVec, c.embedding) : 0;
        const lexical = lexicalRelevanceScore(question, c.text);
        const combined = semantic > 0 ? semantic * 0.75 + lexical * 0.25 : lexical;
        return { chunk: c, score: combined };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 4);

    const retrieved = scored
      .filter((s) => s.score > 0.12)
      .map((s) => ({
        chunkId: s.chunk.id,
        documentTitle: s.chunk.documentTitle,
        category: s.chunk.category,
        text: s.chunk.text,
        score: Number(s.score.toFixed(3)),
      }));

    const answer = await answerRagQueryWithGemini(question, retrieved);
    res.json({
      answer,
      sources: retrieved,
    });
  } catch (err) {
    handleError(res, err);
  }
});

// ---------------------------------------------------------------------------
// AI Question Generator & Interactive Mock Interview
// ---------------------------------------------------------------------------
const genQuestionsSchema = z.object({
  company: z.string().trim().min(1).max(80),
  role: z.string().trim().min(2).max(120),
  category: z.string().trim().min(2).max(60),
  difficulty: z.enum(['Beginner', 'Intermediate', 'Advanced']),
  count: z.number().int().min(1).max(8).default(4),
});

app.post('/api/interview/generate-questions', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const body = genQuestionsSchema.parse(req.body);
    const db = getDb();
    const userId = req.user!.sub;
    const resume = db.resumes.find((r) => r.userId === userId && r.isActive);
    const latestGap = db.skillGapPlans.find((g) => g.userId === userId);
    const profile = db.studentProfiles.find((p) => p.userId === userId);

    const resumeSummary = resume
      ? resume.rawText.slice(0, 1500)
      : `Skills: ${profile?.technicalSkills.join(', ') || 'General CS'}`;

    const result = await generateInterviewQuestionsWithGemini({
      company: body.company,
      role: body.role,
      category: body.category,
      difficulty: body.difficulty,
      resumeSummary,
      skillGaps: latestGap?.missingSkills || [],
      count: body.count,
    });

    res.json({
      questions: result.questions.map((q) => ({
        id: createId('iq'),
        ...q,
      })),
      disclaimer: 'AI-generated practice questions tailored to your profile — not confidential company questions.',
    });
  } catch (err) {
    handleError(res, err);
  }
});

const startInterviewSchema = z.object({
  company: z.string().trim().min(1).max(80),
  role: z.string().trim().min(2).max(120),
  interviewType: z.enum(['Technical', 'HR', 'DSA', 'Project Discussion', 'Mixed']),
  difficulty: z.enum(['Beginner', 'Intermediate', 'Advanced']),
  durationMinutes: z.number().int().min(10).max(60).default(30),
});

app.post('/api/interview/start', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const body = startInterviewSchema.parse(req.body);
    const db = getDb();
    const userId = req.user!.sub;
    const resume = db.resumes.find((r) => r.userId === userId && r.isActive);
    const profile = db.studentProfiles.find((p) => p.userId === userId);

    const resumeSummary = resume
      ? resume.rawText.slice(0, 1200)
      : `Skills: ${profile?.technicalSkills.join(', ') || 'Python, SQL, DSA'}`;

    const started = await startMockInterviewWithGemini({
      company: body.company,
      role: body.role,
      interviewType: body.interviewType,
      difficulty: body.difficulty,
      resumeSummary,
    });

    const session = {
      id: createId('isess'),
      userId,
      company: body.company,
      role: body.role,
      interviewType: body.interviewType,
      difficulty: body.difficulty,
      durationMinutes: body.durationMinutes,
      status: 'in_progress' as const,
      currentQuestion: {
        questionNumber: 1,
        question: started.question,
        topic: started.topic,
        difficulty: body.difficulty,
      },
      turns: [],
      finalReport: null,
      isDemoSeed: false,
      createdAt: new Date().toISOString(),
      completedAt: null,
    };

    db.interviewSessions.unshift(session);
    saveDb(db);
    res.status(201).json({ session, greeting: started.greeting });
  } catch (err) {
    handleError(res, err);
  }
});

const answerInterviewSchema = z.object({
  sessionId: z.string().min(1),
  answer: z.string().trim().min(5).max(6000),
});

app.post('/api/interview/answer', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const body = answerInterviewSchema.parse(req.body);
    const db = getDb();
    const session = db.interviewSessions.find(
      (s) => s.id === body.sessionId && s.userId === req.user!.sub
    );
    if (!session) {
      res.status(404).json({ error: 'Interview session not found.' });
      return;
    }
    if (session.status !== 'in_progress' || !session.currentQuestion) {
      res.status(400).json({ error: 'This interview session is already completed.' });
      return;
    }

    const maxQuestions = session.durationMinutes >= 45 ? 5 : session.durationMinutes >= 25 ? 4 : 3;
    const evaluation = await evaluateMockAnswerWithGemini({
      company: session.company,
      role: session.role,
      interviewType: session.interviewType,
      difficulty: session.currentQuestion.difficulty,
      currentQuestion: session.currentQuestion.question,
      studentAnswer: body.answer,
      questionNumber: session.currentQuestion.questionNumber,
      maxQuestions,
    });

    const turn = {
      questionNumber: session.currentQuestion.questionNumber,
      question: session.currentQuestion.question,
      topic: session.currentQuestion.topic,
      difficulty: session.currentQuestion.difficulty,
      studentAnswer: body.answer,
      score: Math.max(0, Math.min(100, evaluation.score)),
      strengths: evaluation.strengths,
      weakAreas: evaluation.weakAreas,
      missingConcepts: evaluation.missingConcepts,
      suggestedImprovements: evaluation.suggestedImprovements,
      strongerAnswerExample: evaluation.strongerAnswerExample,
      revisionTopics: evaluation.revisionTopics,
    };

    session.turns.push(turn);

    if (
      session.currentQuestion.questionNumber < maxQuestions &&
      evaluation.nextQuestion
    ) {
      session.currentQuestion = {
        questionNumber: session.currentQuestion.questionNumber + 1,
        question: evaluation.nextQuestion,
        topic: evaluation.nextTopic || session.interviewType,
        difficulty: evaluation.nextDifficulty,
      };
    } else {
      session.currentQuestion = null;
    }

    saveDb(db);
    res.json({ turn, session });
  } catch (err) {
    handleError(res, err);
  }
});

app.post('/api/interview/complete', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { sessionId } = z.object({ sessionId: z.string().min(1) }).parse(req.body);
    const db = getDb();
    const session = db.interviewSessions.find(
      (s) => s.id === sessionId && s.userId === req.user!.sub
    );
    if (!session) {
      res.status(404).json({ error: 'Interview session not found.' });
      return;
    }
    if (session.turns.length === 0) {
      res.status(400).json({ error: 'Answer at least one question before completing the interview.' });
      return;
    }

    const report = await finalizeMockReportWithGemini({
      company: session.company,
      role: session.role,
      turns: session.turns.map((t) => ({
        question: t.question,
        studentAnswer: t.studentAnswer,
        score: t.score,
      })),
    });

    session.status = 'completed';
    session.currentQuestion = null;
    session.finalReport = report;
    session.completedAt = new Date().toISOString();
    saveDb(db);
    res.json({ session });
  } catch (err) {
    handleError(res, err);
  }
});

app.get('/api/interview/history', requireAuth, (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const sessions = db.interviewSessions.filter((s) => s.userId === req.user!.sub);
  res.json({ sessions });
});

// ---------------------------------------------------------------------------
// Student Dashboard & Readiness Score
// ---------------------------------------------------------------------------
app.get('/api/student/dashboard', requireAuth, (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const userId = req.user!.sub;
  const profile = db.studentProfiles.find((p) => p.userId === userId) || null;
  const resumes = db.resumes.filter((r) => r.userId === userId);
  const analyses = db.resumeAnalyses.filter((a) => a.userId === userId);
  const matches = db.jobMatches.filter((m) => m.userId === userId);
  const skillGapPlans = db.skillGapPlans.filter((s) => s.userId === userId);
  const roadmaps = db.learningRoadmaps.filter((r) => r.userId === userId);
  const interviews = db.interviewSessions.filter((i) => i.userId === userId);

  const latestAnalysis = analyses[0] || null;
  const latestMatch = matches[0] || null;
  const latestGap = skillGapPlans[0] || null;
  const activeRoadmap = roadmaps[0] || null;
  const completedInterviews = interviews.filter((i) => i.status === 'completed');

  const totalTasks = activeRoadmap?.tasks.length || 0;
  const completedTasks = activeRoadmap?.tasks.filter((t) => t.completed).length || 0;
  const roadmapProgress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const avgInterviewScore =
    completedInterviews.length > 0
      ? Math.round(
          completedInterviews.reduce((acc, s) => acc + (s.finalReport?.overallScore || 0), 0) /
            completedInterviews.length
        )
      : 0;

  const skillCount = new Set([
    ...(profile?.technicalSkills || []),
    ...(profile?.programmingLanguages || []),
    ...(profile?.frameworks || []),
  ]).size;

  const readiness = computePlacementReadiness({
    resumeQuality: latestAnalysis?.estimatedAtsScore ?? (resumes.length ? 62 : 25),
    jobMatch: latestMatch?.overallMatchScore ?? 45,
    technicalSkills: Math.min(100, skillCount * 7),
    dsaPreparation: profile?.dsaScore ?? 55,
    coreCs: profile?.coreCsScore ?? 60,
    projectReadiness: Math.min(100, (profile?.projects.length || 0) * 35 + 25),
    interviewPerformance: avgInterviewScore || 45,
    roadmapProgress,
  });

  res.json({
    profile,
    metrics: {
      resumeScore: latestAnalysis?.estimatedAtsScore ?? null,
      jobMatchScore: latestMatch?.overallMatchScore ?? null,
      skillsIdentified: skillCount,
      skillsToImprove: latestGap?.missingSkills.length ?? 0,
      mockInterviewsCompleted: completedInterviews.length,
      learningProgressPct: roadmapProgress,
    },
    readiness,
    latestAnalysis,
    latestMatch,
    latestGap,
    activeRoadmap,
    recentInterviews: interviews.slice(0, 5),
    recommendedJobs: db.jobDescriptions.slice(0, 4),
    announcements: db.announcements,
  });
});

// ---------------------------------------------------------------------------
// Placement Admin Analytics & Management (Role-Restricted)
// ---------------------------------------------------------------------------
app.get('/api/admin/analytics', requireAuth, requireAdmin, (_req: AuthenticatedRequest, res) => {
  const db = getDb();
  const students = db.users.filter((u) => u.role === 'student');

  // Privacy-safe aggregated student overview (does NOT leak raw resume texts)
  const studentSummaries = students.map((s) => {
    const profile = db.studentProfiles.find((p) => p.userId === s.id);
    const analyses = db.resumeAnalyses.filter((a) => a.userId === s.id);
    const roadmaps = db.learningRoadmaps.filter((r) => r.userId === s.id);
    const interviews = db.interviewSessions.filter((i) => i.userId === s.id && i.status === 'completed');
    const tasks = roadmaps[0]?.tasks || [];
    const progress = tasks.length
      ? Math.round((tasks.filter((t) => t.completed).length / tasks.length) * 100)
      : 0;
    return {
      id: s.id,
      fullName: s.fullName,
      email: s.email,
      isDemo: s.isDemo,
      department: profile?.department || 'Unassigned',
      cgpa: profile?.cgpa || 0,
      targetCompanies: profile?.targetCompanies || [],
      resumeAnalyzedCount: analyses.length,
      latestResumeScore: analyses[0]?.estimatedAtsScore ?? null,
      interviewsCompleted: interviews.length,
      roadmapProgressPct: progress,
    };
  });

  // Target companies frequency
  const companyCounts = new Map<string, number>();
  for (const p of db.studentProfiles) {
    for (const c of p.targetCompanies) {
      companyCounts.set(c, (companyCounts.get(c) || 0) + 1);
    }
  }
  const topTargetedCompanies = Array.from(companyCounts.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  // Common skill gaps
  const gapCounts = new Map<string, number>();
  for (const g of db.skillGapPlans) {
    for (const skill of g.missingSkills) {
      gapCounts.set(skill, (gapCounts.get(skill) || 0) + 1);
    }
  }
  const commonSkillGaps = Array.from(gapCounts.entries())
    .map(([skill, count]) => ({ skill, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  // Department-wise analytics
  const deptMap = new Map<string, { department: string; students: number; avgCgpa: number; avgDsa: number }>();
  for (const p of db.studentProfiles) {
    const dept = p.department || 'General';
    const curr = deptMap.get(dept) || { department: dept, students: 0, avgCgpa: 0, avgDsa: 0 };
    curr.students += 1;
    curr.avgCgpa += p.cgpa;
    curr.avgDsa += p.dsaScore;
    deptMap.set(dept, curr);
  }
  const departmentStats = Array.from(deptMap.values()).map((d) => ({
    department: d.department,
    students: d.students,
    avgCgpa: Number((d.avgCgpa / d.students).toFixed(2)),
    avgDsa: Math.round(d.avgDsa / d.students),
  }));

  const avgPrepProgress = studentSummaries.length
    ? Math.round(
        studentSummaries.reduce((acc, s) => acc + s.roadmapProgressPct, 0) / studentSummaries.length
      )
    : 0;

  res.json({
    totals: {
      totalStudents: students.length,
      activeStudents: studentSummaries.filter(
        (s) => s.resumeAnalyzedCount > 0 || s.interviewsCompleted > 0 || s.roadmapProgressPct > 0
      ).length,
      resumeAnalyses: db.resumeAnalyses.length,
      avgPreparationProgress: avgPrepProgress,
      mockInterviewsCompleted: db.interviewSessions.filter((i) => i.status === 'completed').length,
      jobDescriptionsManaged: db.jobDescriptions.length,
    },
    topTargetedCompanies,
    commonSkillGaps,
    departmentStats,
    students: studentSummaries,
    announcements: db.announcements,
  });
});

app.post('/api/admin/announcements', requireAuth, requireAdmin, (req: AuthenticatedRequest, res) => {
  try {
    const body = z
      .object({
        title: z.string().trim().min(3).max(120),
        company: z.string().trim().min(2).max(80),
        body: z.string().trim().min(5).max(600),
        deadline: z.string().trim().min(4).max(40),
      })
      .parse(req.body);
    const db = getDb();
    const announcement = {
      id: createId('ann'),
      ...body,
      createdBy: req.user!.fullName,
      createdAt: new Date().toISOString(),
    };
    db.announcements.unshift(announcement);
    saveDb(db);
    res.status(201).json({ announcement });
  } catch (err) {
    handleError(res, err);
  }
});

app.delete('/api/admin/announcements/:id', requireAuth, requireAdmin, (req, res) => {
  const db = getDb();
  const idx = db.announcements.findIndex((a) => a.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Announcement not found.' });
    return;
  }
  db.announcements.splice(idx, 1);
  saveDb(db);
  res.json({ deleted: true });
});

// ---------------------------------------------------------------------------
// Vite / Static SPA Hosting on Port 3000
// ---------------------------------------------------------------------------
async function startServer() {
  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) return next();
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
    app.use('*', async (req, res, next) => {
      if (req.originalUrl.startsWith('/api')) return next();
      try {
        const htmlPath = path.resolve(process.cwd(), 'index.html');
        const template = fs.readFileSync(htmlPath, 'utf8');
        const html = await vite.transformIndexHtml(req.originalUrl, template);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(html);
      } catch (e) {
        next(e);
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`PlacementIQ AI server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
