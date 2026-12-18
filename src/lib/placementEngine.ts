export interface ExtractedProfileFields {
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
}

export interface SkillClassificationResult {
  stronglyMatched: string[];
  partiallyMatched: string[];
  missingSkills: string[];
  additionalSkills: string[];
  requiredCoveragePct: number;
  overallSkillMatchPct: number;
}

export interface ReadinessInputs {
  resumeQuality: number;
  jobMatch: number;
  technicalSkills: number;
  dsaPreparation: number;
  coreCs: number;
  projectReadiness: number;
  interviewPerformance: number;
  roadmapProgress: number;
}

export interface ReadinessReport {
  overallScore: number;
  level: 'Early Stage' | 'Developing' | 'Interview Ready' | 'Strong Readiness';
  weights: Record<keyof ReadinessInputs, number>;
  strongestAreas: Array<{ key: keyof ReadinessInputs; label: string; score: number }>;
  weakestAreas: Array<{ key: keyof ReadinessInputs; label: string; score: number }>;
  methodologyNote: string;
}

export const READINESS_WEIGHTS: Record<keyof ReadinessInputs, number> = {
  resumeQuality: 0.12,
  jobMatch: 0.18,
  technicalSkills: 0.18,
  dsaPreparation: 0.14,
  coreCs: 0.10,
  projectReadiness: 0.10,
  interviewPerformance: 0.10,
  roadmapProgress: 0.08,
};

export const READINESS_LABELS: Record<keyof ReadinessInputs, string> = {
  resumeQuality: 'Resume Quality',
  jobMatch: 'Job Description Compatibility',
  technicalSkills: 'Technical Skills',
  dsaPreparation: 'DSA Preparation',
  coreCs: 'Core CS Fundamentals',
  projectReadiness: 'Project Readiness',
  interviewPerformance: 'Interview Performance',
  roadmapProgress: 'Learning Roadmap Progress',
};

const KNOWN_LANGUAGES = [
  'Python', 'JavaScript', 'TypeScript', 'Java', 'C++', 'C', 'Go', 'Rust',
  'SQL', 'Kotlin', 'Swift', 'Scala', 'Ruby', 'PHP', 'R', 'Bash',
];

const KNOWN_FRAMEWORKS = [
  'React', 'Next.js', 'FastAPI', 'Django', 'Flask', 'Express', 'Node.js',
  'Spring Boot', 'Angular', 'Vue', 'Tailwind CSS', 'LangChain', 'PyTorch',
  'TensorFlow', 'Scikit-learn', 'SQLAlchemy', 'Hibernate', 'GraphQL',
];

const KNOWN_TECH_SKILLS = [
  'PostgreSQL', 'MySQL', 'MongoDB', 'Redis', 'FAISS', 'Docker', 'Kubernetes',
  'AWS', 'GCP', 'Azure', 'Git', 'GitHub', 'CI/CD', 'REST APIs', 'Microservices',
  'Data Structures', 'Algorithms', 'DBMS', 'Operating Systems', 'Computer Networks',
  'Object-Oriented Programming', 'System Design', 'Linux', 'Machine Learning',
  'RAG', 'Vector Search', 'Semantic Embeddings', 'Unit Testing', 'Pytest',
];

export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length === 0 || b.length === 0 || a.length !== b.length) {
    return 0;
  }
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  const raw = dot / (Math.sqrt(normA) * Math.sqrt(normB));
  return Math.max(-1, Math.min(1, raw));
}

export function chunkText(text: string, chunkSize = 700, overlap = 120): string[] {
  const cleaned = text.replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  if (!cleaned) return [];
  if (cleaned.length <= chunkSize) return [cleaned];

  const chunks: string[] = [];
  let start = 0;
  const step = Math.max(100, chunkSize - overlap);
  while (start < cleaned.length) {
    let end = Math.min(cleaned.length, start + chunkSize);
    if (end < cleaned.length) {
      const lastBreak = Math.max(
        cleaned.lastIndexOf('\n', end),
        cleaned.lastIndexOf('. ', end),
        cleaned.lastIndexOf(' ', end)
      );
      if (lastBreak > start + Math.floor(chunkSize * 0.5)) {
        end = lastBreak + 1;
      }
    }
    const slice = cleaned.slice(start, end).trim();
    if (slice) chunks.push(slice);
    if (end >= cleaned.length) break;
    start += step;
  }
  return chunks;
}

export function lexicalRelevanceScore(query: string, text: string): number {
  const tokenize = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9+#.\s]/g, ' ')
      .split(/\s+/)
      .filter((t) => t.length >= 2);
  const qTokens = Array.from(new Set(tokenize(query)));
  if (qTokens.length === 0) return 0;
  const target = text.toLowerCase();
  let hits = 0;
  for (const token of qTokens) {
    if (target.includes(token)) hits++;
  }
  return hits / qTokens.length;
}

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function findKnownTerms(text: string, dictionary: string[]): string[] {
  const found: string[] = [];
  for (const term of dictionary) {
    const pattern = new RegExp(`(^|[^a-z0-9+#.])${escapeRegex(term)}([^a-z0-9+#.]|$)`, 'i');
    if (pattern.test(text)) {
      found.push(term);
    }
  }
  return found;
}

function extractSectionLines(text: string, headings: string[]): string[] {
  const lines = text.split(/\r?\n/).map((l) => l.trim());
  const results: string[] = [];
  let capturing = false;
  const allSectionStop = /^(education|skills|technical skills|projects|experience|internship|internships|certifications|achievements|awards|summary|objective|publications|languages)\b/i;

  for (const line of lines) {
    if (!line) continue;
    const isTargetHeading = headings.some((h) => new RegExp(`^${escapeRegex(h)}[:\\s-]*$`, 'i').test(line) || new RegExp(`^${escapeRegex(h)}\\b`, 'i').test(line) && line.length < 40);
    if (isTargetHeading) {
      capturing = true;
      continue;
    }
    if (capturing && allSectionStop.test(line) && line.length < 45) {
      capturing = false;
      continue;
    }
    if (capturing && line.length > 4) {
      results.push(line.replace(/^[•\-*]\s*/, ''));
    }
  }
  return results.slice(0, 8);
}

export function extractDeterministicProfile(resumeText: string): ExtractedProfileFields {
  const emailMatch = resumeText.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
  const phoneMatch = resumeText.match(/(?:\+?\d{1,3}[\s-]?)?(?:\(?\d{3,4}\)?[\s-]?)?\d{3,4}[\s-]?\d{4}/);

  const programmingLanguages = findKnownTerms(resumeText, KNOWN_LANGUAGES);
  const frameworks = findKnownTerms(resumeText, KNOWN_FRAMEWORKS);
  const technicalSkills = Array.from(
    new Set([...findKnownTerms(resumeText, KNOWN_TECH_SKILLS), ...frameworks, ...programmingLanguages])
  );

  const education = extractSectionLines(resumeText, ['education', 'academic background']);
  const projects = extractSectionLines(resumeText, ['projects', 'academic projects', 'key projects']);
  const internships = extractSectionLines(resumeText, ['experience', 'internship', 'internships', 'work experience']);
  const certifications = extractSectionLines(resumeText, ['certifications', 'certificates', 'licenses']);
  const achievements = extractSectionLines(resumeText, ['achievements', 'awards', 'honors']);

  return {
    email: emailMatch ? emailMatch[0] : null,
    phone: phoneMatch ? phoneMatch[0].trim() : null,
    education,
    technicalSkills,
    programmingLanguages,
    frameworks,
    projects,
    internships,
    certifications,
    achievements,
  };
}

function normalizeSkill(skill: string): string {
  return skill.trim().toLowerCase().replace(/\s+/g, ' ');
}

function isPartialSkillMatch(a: string, b: string): boolean {
  const na = normalizeSkill(a);
  const nb = normalizeSkill(b);
  if (na === nb) return false;
  if (na.length >= 3 && nb.includes(na)) return true;
  if (nb.length >= 3 && na.includes(nb)) return true;
  const synonyms: Array<[string, string[]]> = [
    ['rest apis', ['rest', 'restful', 'api design', 'fastapi', 'express']],
    ['sql', ['postgresql', 'mysql', 'sqlite', 'dbms', 'queries']],
    ['cloud', ['aws', 'gcp', 'azure']],
    ['ci/cd', ['github actions', 'jenkins', 'devops', 'docker']],
    ['dsa', ['data structures', 'algorithms', 'leetcode']],
    ['oop', ['object-oriented programming', 'object oriented']],
  ];
  for (const [root, related] of synonyms) {
    const group = [root, ...related];
    if (group.includes(na) && group.includes(nb)) return true;
  }
  return false;
}

export function classifySkills(
  studentSkills: string[],
  requiredSkills: string[],
  preferredSkills: string[] = []
): SkillClassificationResult {
  const cleanStudent = Array.from(new Set(studentSkills.map((s) => s.trim()).filter(Boolean)));
  const cleanRequired = Array.from(new Set(requiredSkills.map((s) => s.trim()).filter(Boolean)));
  const cleanPreferred = Array.from(
    new Set(
      preferredSkills
        .map((s) => s.trim())
        .filter((s) => s && !cleanRequired.some((r) => normalizeSkill(r) === normalizeSkill(s)))
    )
  );

  const stronglyMatched: string[] = [];
  const partiallyMatched: string[] = [];
  const missingSkills: string[] = [];

  const allTargets = [...cleanRequired, ...cleanPreferred];

  for (const target of allTargets) {
    const exact = cleanStudent.some((s) => normalizeSkill(s) === normalizeSkill(target));
    if (exact) {
      stronglyMatched.push(target);
    } else if (cleanStudent.some((s) => isPartialSkillMatch(s, target))) {
      partiallyMatched.push(target);
    } else {
      missingSkills.push(target);
    }
  }

  const additionalSkills = cleanStudent.filter(
    (s) =>
      !allTargets.some((t) => normalizeSkill(t) === normalizeSkill(s) || isPartialSkillMatch(s, t))
  );

  const reqMatchedCount = cleanRequired.filter(
    (r) =>
      stronglyMatched.some((m) => normalizeSkill(m) === normalizeSkill(r)) ||
      partiallyMatched.some((p) => normalizeSkill(p) === normalizeSkill(r))
  ).length;

  const requiredCoveragePct =
    cleanRequired.length === 0 ? 100 : Math.round((reqMatchedCount / cleanRequired.length) * 100);

  const weightedEarned = stronglyMatched.length + partiallyMatched.length * 0.5;
  const overallSkillMatchPct =
    allTargets.length === 0 ? 100 : Math.round((weightedEarned / allTargets.length) * 100);

  return {
    stronglyMatched,
    partiallyMatched,
    missingSkills,
    additionalSkills,
    requiredCoveragePct,
    overallSkillMatchPct,
  };
}

export function computePlacementReadiness(inputs: ReadinessInputs): ReadinessReport {
  const clamp = (v: number) => Math.max(0, Math.min(100, Math.round(v)));
  const normalized: ReadinessInputs = {
    resumeQuality: clamp(inputs.resumeQuality),
    jobMatch: clamp(inputs.jobMatch),
    technicalSkills: clamp(inputs.technicalSkills),
    dsaPreparation: clamp(inputs.dsaPreparation),
    coreCs: clamp(inputs.coreCs),
    projectReadiness: clamp(inputs.projectReadiness),
    interviewPerformance: clamp(inputs.interviewPerformance),
    roadmapProgress: clamp(inputs.roadmapProgress),
  };

  let weightedSum = 0;
  const entries = (Object.keys(READINESS_WEIGHTS) as Array<keyof ReadinessInputs>).map((key) => {
    const score = normalized[key];
    weightedSum += score * READINESS_WEIGHTS[key];
    return { key, label: READINESS_LABELS[key], score };
  });

  const overallScore = Math.round(weightedSum);
  const level: ReadinessReport['level'] =
    overallScore >= 82
      ? 'Strong Readiness'
      : overallScore >= 65
        ? 'Interview Ready'
        : overallScore >= 45
          ? 'Developing'
          : 'Early Stage';

  const sorted = [...entries].sort((a, b) => b.score - a.score);

  return {
    overallScore,
    level,
    weights: READINESS_WEIGHTS,
    strongestAreas: sorted.slice(0, 3),
    weakestAreas: [...sorted].reverse().slice(0, 3),
    methodologyNote:
      'Preparation readiness combines weighted indicators across resume quality (12%), job compatibility (18%), technical skills (18%), DSA prep (14%), core CS (10%), projects (10%), mock interviews (10%), and roadmap completion (8%). This is a preparation benchmark, not a hiring probability.',
  };
}

export function validateUploadFile(
  filename: string,
  mimeType: string,
  sizeBytes: number,
  allowedExts: string[] = ['.pdf', '.docx']
): { valid: boolean; error?: string; extension?: string } {
  if (!filename || typeof filename !== 'string') {
    return { valid: false, error: 'Missing filename.' };
  }
  const lower = filename.toLowerCase();
  const ext = allowedExts.find((e) => lower.endsWith(e));
  if (!ext) {
    return {
      valid: false,
      error: `Unsupported file type. Allowed formats: ${allowedExts.join(', ').toUpperCase()}.`,
    };
  }
  if (sizeBytes <= 0) {
    return { valid: false, error: 'Uploaded file is empty.' };
  }
  const maxBytes = 10 * 1024 * 1024; // 10 MB
  if (sizeBytes > maxBytes) {
    return { valid: false, error: 'File size exceeds the 10 MB limit.' };
  }
  const allowedMimes = new Set([
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/msword',
    'text/plain',
    'text/markdown',
    'application/octet-stream', // some browsers send octet-stream for .docx/.md
  ]);
  if (mimeType && !allowedMimes.has(mimeType.toLowerCase())) {
    return { valid: false, error: `Invalid MIME type (${mimeType}).` };
  }
  return { valid: true, extension: ext };
}
