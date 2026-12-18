export type UserRole = 'student' | 'admin';

export interface UserRecord {
  id: string;
  email: string;
  passwordHash: string;
  fullName: string;
  role: UserRole;
  isDemo: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StudentProfile {
  userId: string;
  fullName: string;
  email: string;
  college: string;
  department: string;
  graduationYear: number;
  cgpa: number;
  technicalSkills: string[];
  programmingLanguages: string[];
  frameworks: string[];
  certifications: string[];
  projects: Array<{ title: string; summary: string; techStack: string[] }>;
  internships: Array<{ role: string; company: string; duration: string; highlights: string }>;
  achievements: string[];
  preferredRoles: string[];
  targetCompanies: string[];
  dsaScore: number;
  coreCsScore: number;
  updatedAt: string;
}

export interface ResumeRecord {
  id: string;
  userId: string;
  version: number;
  fileName: string;
  fileType: 'pdf' | 'docx' | 'text';
  fileSizeBytes: number;
  rawText: string;
  extractedSummary: {
    email: string | null;
    phone: string | null;
    education: string[];
    technicalSkills: string[];
    programmingLanguages: string[];
    frameworks: string[];
    projects: string[];
    internships: string[];
    certifications: string[];
    achievements: string[];
  };
  isActive: boolean;
  createdAt: string;
}

export interface ResumeAnalysisRecord {
  id: string;
  resumeId: string;
  userId: string;
  targetRole: string;
  estimatedAtsScore: number;
  overallAssessment: string;
  isDemoSeed: boolean;
  sectionScores: Array<{ section: string; score: number; feedback: string }>;
  missingKeywords: string[];
  weakBullets: Array<{ original: string; issue: string; improved: string }>;
  actionVerbSuggestions: string[];
  projectImprovements: string[];
  recommendations: string[];
  methodologyDisclaimer: string;
  createdAt: string;
}

export interface CompanyProfile {
  id: string;
  name: string;
  sector: string;
  overview: string;
  commonRoles: string[];
  requiredTechnicalSkills: string[];
  csFundamentals: string[];
  dsaTopics: string[];
  aptitudeTopics: string[];
  behavioralFocus: string[];
  practiceQuestions: Array<{
    question: string;
    topic: string;
    difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
    sourceLabel: 'AI Practice Sample' | 'Curated Topic Prompt';
  }>;
  preparationRoadmap: string[];
  criteriaNote: string;
  updatedAt: string;
}

export interface JobDescriptionRecord {
  id: string;
  createdByUserId: string;
  companyName: string;
  roleTitle: string;
  experienceRequired: string;
  rawText: string;
  structured: {
    requiredTechnicalSkills: string[];
    preferredTechnicalSkills: string[];
    programmingLanguages: string[];
    frameworks: string[];
    toolsAndTech: string[];
    educationQualifications: string[];
    responsibilities: string[];
    preferredCertifications: string[];
  };
  embedding?: number[];
  isDemoSeed: boolean;
  createdAt: string;
}

export interface JobMatchRecord {
  id: string;
  userId: string;
  resumeId: string;
  jobId: string;
  companyName: string;
  roleTitle: string;
  overallMatchScore: number;
  semanticSimilarityPct: number;
  technicalSkillMatchPct: number;
  experienceMatchPct: number;
  educationMatchPct: number;
  projectRelevancePct: number;
  requiredSkillCoveragePct: number;
  matchedSkills: string[];
  partiallyMatchedSkills: string[];
  missingSkills: string[];
  additionalSkills: string[];
  recommendations: string[];
  methodologyNote: string;
  isDemoSeed: boolean;
  createdAt: string;
}

export interface SkillGapPlanRecord {
  id: string;
  userId: string;
  jobId: string;
  roleTitle: string;
  stronglyMatched: string[];
  partiallyMatched: string[];
  missingSkills: string[];
  additionalSkills: string[];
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
  isDemoSeed: boolean;
  createdAt: string;
}

export interface RoadmapTask {
  id: string;
  week: number;
  dayLabel: string;
  category: 'DSA' | 'Core CS' | 'Tech Skill' | 'Project' | 'Interview Prep' | 'Revision';
  title: string;
  description: string;
  estimatedMinutes: number;
  completed: boolean;
}

export interface LearningRoadmapRecord {
  id: string;
  userId: string;
  targetCompany: string;
  targetRole: string;
  prepDays: number;
  hoursPerDay: number;
  prepLevel: 'Beginner' | 'Intermediate' | 'Advanced';
  weeklyMilestones: Array<{ week: number; theme: string; outcome: string }>;
  tasks: RoadmapTask[];
  isDemoSeed: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface KnowledgeDocumentRecord {
  id: string;
  userId: string;
  title: string;
  category: string;
  fileName: string;
  isShared: boolean;
  rawText: string;
  createdAt: string;
}

export interface KnowledgeChunkRecord {
  id: string;
  documentId: string;
  documentTitle: string;
  category: string;
  chunkIndex: number;
  text: string;
  embedding?: number[];
}

export interface GeneratedQuestion {
  id: string;
  question: string;
  category: string;
  topic: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  interviewerExpects: string;
  evaluationCriteria: string[];
  hint: string;
  referenceAnswer: string;
}

export interface InterviewTurn {
  questionNumber: number;
  question: string;
  topic: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  studentAnswer: string;
  score: number;
  strengths: string[];
  weakAreas: string[];
  missingConcepts: string[];
  suggestedImprovements: string[];
  strongerAnswerExample: string;
  revisionTopics: string[];
}

export interface InterviewSessionRecord {
  id: string;
  userId: string;
  company: string;
  role: string;
  interviewType: 'Technical' | 'HR' | 'DSA' | 'Project Discussion' | 'Mixed';
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  durationMinutes: number;
  status: 'in_progress' | 'completed';
  currentQuestion: {
    questionNumber: number;
    question: string;
    topic: string;
    difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  } | null;
  turns: InterviewTurn[];
  finalReport: {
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
  } | null;
  isDemoSeed: boolean;
  createdAt: string;
  completedAt: string | null;
}

export interface PlacementAnnouncement {
  id: string;
  title: string;
  company: string;
  body: string;
  deadline: string;
  createdBy: string;
  createdAt: string;
}

export interface DatabaseState {
  users: UserRecord[];
  studentProfiles: StudentProfile[];
  resumes: ResumeRecord[];
  resumeAnalyses: ResumeAnalysisRecord[];
  companies: CompanyProfile[];
  jobDescriptions: JobDescriptionRecord[];
  jobMatches: JobMatchRecord[];
  skillGapPlans: SkillGapPlanRecord[];
  learningRoadmaps: LearningRoadmapRecord[];
  knowledgeDocuments: KnowledgeDocumentRecord[];
  knowledgeChunks: KnowledgeChunkRecord[];
  interviewSessions: InterviewSessionRecord[];
  announcements: PlacementAnnouncement[];
}
