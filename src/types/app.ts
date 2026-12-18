export type PageRoute =
  | 'landing'
  | 'login'
  | 'register'
  | 'dashboard'
  | 'resume-upload'
  | 'resume-analysis'
  | 'jd-analyzer'
  | 'job-matching'
  | 'skill-gap'
  | 'roadmap'
  | 'companies'
  | 'rag-assistant'
  | 'mock-interview'
  | 'interview-report'
  | 'readiness'
  | 'admin'
  | 'profile';

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: 'student' | 'admin';
  isDemo: boolean;
}

export interface HealthStatus {
  ok: boolean;
  aiConfigured: boolean;
  pythonBackendConfigured: boolean;
  mode: string;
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

export interface ResumeAnalysis {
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

export interface JobDescription {
  id: string;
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
  isDemoSeed: boolean;
  createdAt: string;
}

export interface JobMatch {
  id: string;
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

export interface SkillGapPlan {
  id: string;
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

export interface LearningRoadmap {
  id: string;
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

export interface KnowledgeDocSummary {
  id: string;
  title: string;
  category: string;
  fileName: string;
  isShared: boolean;
  chunkCount: number;
  createdAt: string;
  owner: boolean;
}

export interface RagSource {
  chunkId: string;
  documentTitle: string;
  category: string;
  text: string;
  score: number;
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

export interface InterviewSession {
  id: string;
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

export interface DashboardPayload {
  profile: StudentProfile | null;
  metrics: {
    resumeScore: number | null;
    jobMatchScore: number | null;
    skillsIdentified: number;
    skillsToImprove: number;
    mockInterviewsCompleted: number;
    learningProgressPct: number;
  };
  readiness: {
    overallScore: number;
    level: string;
    weights: Record<string, number>;
    strongestAreas: Array<{ key: string; label: string; score: number }>;
    weakestAreas: Array<{ key: string; label: string; score: number }>;
    methodologyNote: string;
  };
  latestAnalysis: ResumeAnalysis | null;
  latestMatch: JobMatch | null;
  latestGap: SkillGapPlan | null;
  activeRoadmap: LearningRoadmap | null;
  recentInterviews: InterviewSession[];
  recommendedJobs: JobDescription[];
  announcements: PlacementAnnouncement[];
}

export interface AdminAnalyticsPayload {
  totals: {
    totalStudents: number;
    activeStudents: number;
    resumeAnalyses: number;
    avgPreparationProgress: number;
    mockInterviewsCompleted: number;
    jobDescriptionsManaged: number;
  };
  topTargetedCompanies: Array<{ name: string; count: number }>;
  commonSkillGaps: Array<{ skill: string; count: number }>;
  departmentStats: Array<{
    department: string;
    students: number;
    avgCgpa: number;
    avgDsa: number;
  }>;
  students: Array<{
    id: string;
    fullName: string;
    email: string;
    isDemo: boolean;
    department: string;
    cgpa: number;
    targetCompanies: string[];
    resumeAnalyzedCount: number;
    latestResumeScore: number | null;
    interviewsCompleted: number;
    roadmapProgressPct: number;
  }>;
  announcements: PlacementAnnouncement[];
}
