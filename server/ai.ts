import { GoogleGenAI } from '@google/genai';

export class AiNotConfiguredError extends Error {
  statusCode = 503;
  code = 'AI_NOT_CONFIGURED';
  constructor(message = 'Gemini AI is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets to enable live AI analysis.') {
    super(message);
    this.name = 'AiNotConfiguredError';
  }
}

export function isAiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(key && key !== 'MY_GEMINI_API_KEY' && key.length > 10);
}

let sharedClient: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI {
  if (!isAiConfigured()) {
    throw new AiNotConfiguredError();
  }
  if (!sharedClient) {
    sharedClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return sharedClient;
}

async function runStructuredJsonPrompt<T>(
  prompt: string,
  systemInstruction: string,
  schema: Record<string, unknown>
): Promise<T> {
  const ai = getAiClient();
  const interaction = await ai.interactions.create({
    model: 'gemini-4-hydrogen',
    input: prompt,
    system_instruction: systemInstruction,
    generation_config: { thinking_level: 'low' },
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema,
    },
    store: false,
  });

  const text = interaction.output_text?.trim();
  if (!text) {
    throw new Error('Gemini returned an empty response.');
  }
  return JSON.parse(text) as T;
}

export async function embedTexts(texts: string[]): Promise<number[][]> {
  if (!texts.length) return [];
  const ai = getAiClient();
  const vectors: number[][] = new Array(texts.length);
  const batchSize = 6;
  for (let i = 0; i < texts.length; i += batchSize) {
    const slice = texts.slice(i, i + batchSize);
    const results = await Promise.all(
      slice.map((content) =>
        ai.models.embedContent({
          model: 'gemini-embedding-2',
          contents: content.slice(0, 8000),
        })
      )
    );
    results.forEach((res, offset) => {
      vectors[i + offset] = res.embeddings?.[0]?.values ?? [];
    });
  }
  return vectors;
}

export async function extractProfileWithGemini(resumeText: string) {
  return runStructuredJsonPrompt<{
    fullName: string | null;
    email: string | null;
    phone: string | null;
    college: string | null;
    department: string | null;
    graduationYear: number | null;
    cgpa: number | null;
    technicalSkills: string[];
    programmingLanguages: string[];
    frameworks: string[];
    certifications: string[];
    projects: Array<{ title: string; summary: string; techStack: string[] }>;
    internships: Array<{ role: string; company: string; duration: string; highlights: string }>;
    achievements: string[];
  }>(
    `Extract structured career profile fields strictly from this resume text. NEVER invent or fabricate qualifications, companies, dates, or grades that are absent in the text.\n\nRESUME:\n${resumeText.slice(0, 12000)}`,
    'You are a precise resume parser. Extract only verifiable facts present in the text. Return null or empty arrays when fields are missing.',
    {
      type: 'object',
      properties: {
        fullName: { type: 'string' },
        email: { type: 'string' },
        phone: { type: 'string' },
        college: { type: 'string' },
        department: { type: 'string' },
        graduationYear: { type: 'integer' },
        cgpa: { type: 'number' },
        technicalSkills: { type: 'array', items: { type: 'string' } },
        programmingLanguages: { type: 'array', items: { type: 'string' } },
        frameworks: { type: 'array', items: { type: 'string' } },
        certifications: { type: 'array', items: { type: 'string' } },
        projects: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              summary: { type: 'string' },
              techStack: { type: 'array', items: { type: 'string' } },
            },
            required: ['title', 'summary', 'techStack'],
          },
        },
        internships: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              role: { type: 'string' },
              company: { type: 'string' },
              duration: { type: 'string' },
              highlights: { type: 'string' },
            },
            required: ['role', 'company', 'duration', 'highlights'],
          },
        },
        achievements: { type: 'array', items: { type: 'string' } },
      },
      required: ['technicalSkills', 'programmingLanguages', 'frameworks', 'certifications', 'projects', 'internships', 'achievements'],
    }
  );
}

export async function analyzeResumeWithGemini(resumeText: string, targetRole: string) {
  return runStructuredJsonPrompt<{
    estimatedAtsScore: number;
    overallAssessment: string;
    sectionScores: Array<{ section: string; score: number; feedback: string }>;
    missingKeywords: string[];
    weakBullets: Array<{ original: string; issue: string; improved: string }>;
    actionVerbSuggestions: string[];
    projectImprovements: string[];
    recommendations: string[];
  }>(
    `Analyze this student resume for the target role: "${targetRole}". Evaluate structure, technical skill coverage, project descriptions, work experience, action verbs, measurable achievements, missing keywords, grammar/clarity, and ATS-friendly formatting.\n\nRESUME:\n${resumeText.slice(0, 14000)}`,
    'You are a senior technical recruiter and campus placement advisor. Provide honest, concrete, non-fabricated resume critique. Note that ATS compatibility is an estimated assessment.',
    {
      type: 'object',
      properties: {
        estimatedAtsScore: { type: 'integer' },
        overallAssessment: { type: 'string' },
        sectionScores: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              section: { type: 'string' },
              score: { type: 'integer' },
              feedback: { type: 'string' },
            },
            required: ['section', 'score', 'feedback'],
          },
        },
        missingKeywords: { type: 'array', items: { type: 'string' } },
        weakBullets: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              original: { type: 'string' },
              issue: { type: 'string' },
              improved: { type: 'string' },
            },
            required: ['original', 'issue', 'improved'],
          },
        },
        actionVerbSuggestions: { type: 'array', items: { type: 'string' } },
        projectImprovements: { type: 'array', items: { type: 'string' } },
        recommendations: { type: 'array', items: { type: 'string' } },
      },
      required: [
        'estimatedAtsScore',
        'overallAssessment',
        'sectionScores',
        'missingKeywords',
        'weakBullets',
        'actionVerbSuggestions',
        'projectImprovements',
        'recommendations',
      ],
    }
  );
}

export async function analyzeJobDescriptionWithGemini(
  jdText: string,
  companyName: string,
  roleTitle: string
) {
  return runStructuredJsonPrompt<{
    requiredTechnicalSkills: string[];
    preferredTechnicalSkills: string[];
    programmingLanguages: string[];
    frameworks: string[];
    toolsAndTech: string[];
    educationQualifications: string[];
    responsibilities: string[];
    preferredCertifications: string[];
  }>(
    `Extract structured requirements from this job description for ${companyName} - ${roleTitle}.\n\nJOB DESCRIPTION:\n${jdText.slice(0, 12000)}`,
    'Extract only requirements explicitly stated or directly implied in the job description.',
    {
      type: 'object',
      properties: {
        requiredTechnicalSkills: { type: 'array', items: { type: 'string' } },
        preferredTechnicalSkills: { type: 'array', items: { type: 'string' } },
        programmingLanguages: { type: 'array', items: { type: 'string' } },
        frameworks: { type: 'array', items: { type: 'string' } },
        toolsAndTech: { type: 'array', items: { type: 'string' } },
        educationQualifications: { type: 'array', items: { type: 'string' } },
        responsibilities: { type: 'array', items: { type: 'string' } },
        preferredCertifications: { type: 'array', items: { type: 'string' } },
      },
      required: [
        'requiredTechnicalSkills',
        'preferredTechnicalSkills',
        'programmingLanguages',
        'frameworks',
        'toolsAndTech',
        'educationQualifications',
        'responsibilities',
        'preferredCertifications',
      ],
    }
  );
}

export async function generateMatchRecommendationsWithGemini(params: {
  resumeText: string;
  jdText: string;
  roleTitle: string;
  matchedSkills: string[];
  missingSkills: string[];
  semanticSimilarityPct: number;
}) {
  return runStructuredJsonPrompt<{
    experienceMatchPct: number;
    educationMatchPct: number;
    projectRelevancePct: number;
    recommendations: string[];
  }>(
    `Compare this resume against the ${params.roleTitle} JD. Matched skills: ${params.matchedSkills.join(', ')}. Missing skills: ${params.missingSkills.join(', ')}. Semantic similarity: ${params.semanticSimilarityPct}%.\n\nRESUME:\n${params.resumeText.slice(0, 6000)}\n\nJD:\n${params.jdText.slice(0, 4000)}`,
    'Evaluate experience match, education match, project relevance (0-100), and provide 3-5 concrete document-grounded recommendations.',
    {
      type: 'object',
      properties: {
        experienceMatchPct: { type: 'integer' },
        educationMatchPct: { type: 'integer' },
        projectRelevancePct: { type: 'integer' },
        recommendations: { type: 'array', items: { type: 'string' } },
      },
      required: ['experienceMatchPct', 'educationMatchPct', 'projectRelevancePct', 'recommendations'],
    }
  );
}

export async function generateSkillGapPlanWithGemini(params: {
  roleTitle: string;
  missingSkills: string[];
  partiallyMatched: string[];
  prepDays: number;
}) {
  const targets = [...params.missingSkills, ...params.partiallyMatched].slice(0, 8);
  return runStructuredJsonPrompt<{
    gapItems: Array<{
      skill: string;
      priority: 'High' | 'Medium' | 'Low';
      whyItMatters: string;
      requiredProficiency: string;
      learningTopics: string[];
      recommendedResources: string[];
      miniProject: string;
      estimatedHours: number;
    }>;
  }>(
    `Create a prioritized skill development plan for a student targeting "${params.roleTitle}" with ${params.prepDays} preparation days. Focus on these missing/partial skills: ${targets.join(', ')}.`,
    'Return actionable, realistic learning plans prioritized by role relevance and prerequisite dependencies.',
    {
      type: 'object',
      properties: {
        gapItems: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              skill: { type: 'string' },
              priority: { type: 'string' },
              whyItMatters: { type: 'string' },
              requiredProficiency: { type: 'string' },
              learningTopics: { type: 'array', items: { type: 'string' } },
              recommendedResources: { type: 'array', items: { type: 'string' } },
              miniProject: { type: 'string' },
              estimatedHours: { type: 'integer' },
            },
            required: [
              'skill',
              'priority',
              'whyItMatters',
              'requiredProficiency',
              'learningTopics',
              'recommendedResources',
              'miniProject',
              'estimatedHours',
            ],
          },
        },
      },
      required: ['gapItems'],
    }
  );
}

export async function generateLearningRoadmapWithGemini(params: {
  targetCompany: string;
  targetRole: string;
  currentSkills: string[];
  missingSkills: string[];
  prepDays: number;
  hoursPerDay: number;
  prepLevel: string;
}) {
  const weeks = Math.max(1, Math.min(8, Math.ceil(params.prepDays / 7)));
  return runStructuredJsonPrompt<{
    weeklyMilestones: Array<{ week: number; theme: string; outcome: string }>;
    tasks: Array<{
      week: number;
      dayLabel: string;
      category: 'DSA' | 'Core CS' | 'Tech Skill' | 'Project' | 'Interview Prep' | 'Revision';
      title: string;
      description: string;
      estimatedMinutes: number;
    }>;
  }>(
    `Generate a ${weeks}-week (${params.prepDays} days, ${params.hoursPerDay} hrs/day) placement roadmap for ${params.targetCompany} (${params.targetRole}) at ${params.prepLevel} level. Current skills: ${params.currentSkills.join(', ')}. Missing skills: ${params.missingSkills.join(', ')}. Include DSA, Core CS (DBMS/OS/CN/OOP), technical skills, mini-project work, interview prep, and revision.`,
    'Design realistic, structured daily/multi-day placement tasks aligned with the student time budget.',
    {
      type: 'object',
      properties: {
        weeklyMilestones: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              week: { type: 'integer' },
              theme: { type: 'string' },
              outcome: { type: 'string' },
            },
            required: ['week', 'theme', 'outcome'],
          },
        },
        tasks: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              week: { type: 'integer' },
              dayLabel: { type: 'string' },
              category: { type: 'string' },
              title: { type: 'string' },
              description: { type: 'string' },
              estimatedMinutes: { type: 'integer' },
            },
            required: ['week', 'dayLabel', 'category', 'title', 'description', 'estimatedMinutes'],
          },
        },
      },
      required: ['weeklyMilestones', 'tasks'],
    }
  );
}

export async function answerRagQueryWithGemini(
  question: string,
  retrievedChunks: Array<{ documentTitle: string; category: string; text: string; score: number }>
) {
  const ai = getAiClient();
  const contextText = retrievedChunks
    .map(
      (c, i) =>
        `[Source ${i + 1}: ${c.documentTitle} (${c.category}) | relevance ${(c.score * 100).toFixed(0)}%]\n${c.text}`
    )
    .join('\n\n---\n\n');

  const interaction = await ai.interactions.create({
    model: 'gemini-4-hydrogen',
    input: `RETRIEVED KNOWLEDGE BASE CONTEXT:\n${contextText || '(No matching passages found)'}\n\nSTUDENT QUESTION:\n${question}`,
    system_instruction:
      'You are PlacementIQ AI RAG Interview Assistant. Answer using ONLY the retrieved knowledge base passages above. Cite source titles inline like [Source 1]. If the retrieved passages do not contain enough information to answer accurately, explicitly state what is missing in the uploaded knowledge base rather than inventing facts.',
    generation_config: { thinking_level: 'low' },
    store: false,
  });

  return interaction.output_text?.trim() || 'Unable to generate a grounded response.';
}

export async function generateInterviewQuestionsWithGemini(params: {
  company: string;
  role: string;
  category: string;
  difficulty: string;
  resumeSummary: string;
  skillGaps: string[];
  count: number;
}) {
  return runStructuredJsonPrompt<{
    questions: Array<{
      question: string;
      category: string;
      topic: string;
      difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
      interviewerExpects: string;
      evaluationCriteria: string[];
      hint: string;
      referenceAnswer: string;
    }>;
  }>(
    `Generate ${params.count} personalized ${params.difficulty} ${params.category} interview questions for ${params.company} (${params.role}).\nStudent Resume Context: ${params.resumeSummary.slice(0, 2000)}\nSkill Gaps: ${params.skillGaps.join(', ') || 'None specified'}.\nLabel these as AI-generated practice questions tailored to the profile.`,
    'You are a technical interviewer. Generate realistic, fair, technically rigorous practice questions with clear expectations, evaluation criteria, hints, and strong reference answers.',
    {
      type: 'object',
      properties: {
        questions: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              question: { type: 'string' },
              category: { type: 'string' },
              topic: { type: 'string' },
              difficulty: { type: 'string' },
              interviewerExpects: { type: 'string' },
              evaluationCriteria: { type: 'array', items: { type: 'string' } },
              hint: { type: 'string' },
              referenceAnswer: { type: 'string' },
            },
            required: [
              'question',
              'category',
              'topic',
              'difficulty',
              'interviewerExpects',
              'evaluationCriteria',
              'hint',
              'referenceAnswer',
            ],
          },
        },
      },
      required: ['questions'],
    }
  );
}

export async function startMockInterviewWithGemini(params: {
  company: string;
  role: string;
  interviewType: string;
  difficulty: string;
  resumeSummary: string;
}) {
  return runStructuredJsonPrompt<{
    greeting: string;
    question: string;
    topic: string;
  }>(
    `Start a ${params.difficulty} ${params.interviewType} mock interview for ${params.company} — ${params.role}. Candidate summary: ${params.resumeSummary.slice(0, 1500)}. Ask the first question only.`,
    'You are a professional, encouraging technical interviewer. Never judge or reference personal identity attributes. Ask one clear, focused question.',
    {
      type: 'object',
      properties: {
        greeting: { type: 'string' },
        question: { type: 'string' },
        topic: { type: 'string' },
      },
      required: ['greeting', 'question', 'topic'],
    }
  );
}

export async function evaluateMockAnswerWithGemini(params: {
  company: string;
  role: string;
  interviewType: string;
  difficulty: string;
  currentQuestion: string;
  studentAnswer: string;
  questionNumber: number;
  maxQuestions: number;
}) {
  return runStructuredJsonPrompt<{
    score: number;
    strengths: string[];
    weakAreas: string[];
    missingConcepts: string[];
    suggestedImprovements: string[];
    strongerAnswerExample: string;
    revisionTopics: string[];
    nextQuestion: string | null;
    nextTopic: string | null;
    nextDifficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  }>(
    `Evaluate the candidate's answer for ${params.company} (${params.role}, ${params.interviewType}, ${params.difficulty}).\nQuestion ${params.questionNumber} of ${params.maxQuestions}: ${params.currentQuestion}\nCandidate Answer: ${params.studentAnswer}\n\nEvaluate ONLY technical correctness, relevance, conceptual understanding, communication structure, completeness, and problem-solving approach. If questionNumber < maxQuestions, provide an adaptive follow-up or next question; otherwise set nextQuestion to null.`,
    'You are an objective technical interviewer. Never evaluate accent, gender, ethnicity, or personal attributes. Provide constructive, actionable feedback.',
    {
      type: 'object',
      properties: {
        score: { type: 'integer' },
        strengths: { type: 'array', items: { type: 'string' } },
        weakAreas: { type: 'array', items: { type: 'string' } },
        missingConcepts: { type: 'array', items: { type: 'string' } },
        suggestedImprovements: { type: 'array', items: { type: 'string' } },
        strongerAnswerExample: { type: 'string' },
        revisionTopics: { type: 'array', items: { type: 'string' } },
        nextQuestion: { type: 'string' },
        nextTopic: { type: 'string' },
        nextDifficulty: { type: 'string' },
      },
      required: [
        'score',
        'strengths',
        'weakAreas',
        'missingConcepts',
        'suggestedImprovements',
        'strongerAnswerExample',
        'revisionTopics',
        'nextDifficulty',
      ],
    }
  );
}

export async function finalizeMockReportWithGemini(params: {
  company: string;
  role: string;
  turns: Array<{ question: string; studentAnswer: string; score: number }>;
}) {
  return runStructuredJsonPrompt<{
    overallScore: number;
    technicalCorrectness: number;
    relevance: number;
    conceptualUnderstanding: number;
    communicationClarity: number;
    completeness: number;
    problemSolving: number;
    summary: string;
    topStrengths: string[];
    priorityImprovements: string[];
    recommendedRevisionTopics: string[];
  }>(
    `Summarize this completed mock interview for ${params.company} (${params.role}). Turns:\n${JSON.stringify(params.turns)}`,
    'Synthesize a fair, clear performance report based solely on the technical and problem-solving content of the answers.',
    {
      type: 'object',
      properties: {
        overallScore: { type: 'integer' },
        technicalCorrectness: { type: 'integer' },
        relevance: { type: 'integer' },
        conceptualUnderstanding: { type: 'integer' },
        communicationClarity: { type: 'integer' },
        completeness: { type: 'integer' },
        problemSolving: { type: 'integer' },
        summary: { type: 'string' },
        topStrengths: { type: 'array', items: { type: 'string' } },
        priorityImprovements: { type: 'array', items: { type: 'string' } },
        recommendedRevisionTopics: { type: 'array', items: { type: 'string' } },
      },
      required: [
        'overallScore',
        'technicalCorrectness',
        'relevance',
        'conceptualUnderstanding',
        'communicationClarity',
        'completeness',
        'problemSolving',
        'summary',
        'topStrengths',
        'priorityImprovements',
        'recommendedRevisionTopics',
      ],
    }
  );
}
