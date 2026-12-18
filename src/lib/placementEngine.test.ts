import test from 'node:test';
import assert from 'node:assert/strict';
import {
  cosineSimilarity,
  chunkText,
  extractDeterministicProfile,
  classifySkills,
  computePlacementReadiness,
  validateUploadFile,
} from './placementEngine';

test('cosineSimilarity handles identical, orthogonal, and mismatched vectors', () => {
  assert.equal(Math.round(cosineSimilarity([1, 0, 1], [1, 0, 1]) * 1000) / 1000, 1);
  assert.equal(cosineSimilarity([1, 0], [0, 1]), 0);
  assert.equal(cosineSimilarity([], []), 0);
  assert.equal(cosineSimilarity([1, 2], [1]), 0);
});

test('chunkText splits long documents with overlap and preserves content', () => {
  const paragraph = 'Sentence one about distributed systems and caching. '.repeat(25);
  const chunks = chunkText(paragraph, 300, 60);
  assert.ok(chunks.length > 2);
  assert.ok(chunks.every((c) => c.length <= 320));
});

test('extractDeterministicProfile extracts verbatim skills and contact details without fabricating', () => {
  const sample = `
    Riya Verma
    riya.verma@college.edu | +91 9876543210
    Education
    B.Tech in Computer Science, NIT Trichy (2022 - 2026)
    Technical Skills
    Python, TypeScript, FastAPI, React, PostgreSQL, Docker
    Projects
    Smart Campus Transit Tracker using FastAPI and React
  `;
  const extracted = extractDeterministicProfile(sample);
  assert.equal(extracted.email, 'riya.verma@college.edu');
  assert.ok(extracted.programmingLanguages.includes('Python'));
  assert.ok(extracted.frameworks.includes('FastAPI'));
  assert.ok(extracted.technicalSkills.includes('Docker'));
  assert.equal(extracted.certifications.length, 0);
});

test('classifySkills separates strongly matched, partially matched, missing, and additional skills', () => {
  const res = classifySkills(
    ['Python', 'PostgreSQL', 'FastAPI', 'React'],
    ['Python', 'SQL', 'REST APIs', 'Docker'],
    ['AWS']
  );
  assert.deepEqual(res.stronglyMatched, ['Python']);
  assert.ok(res.partiallyMatched.includes('SQL'));
  assert.ok(res.partiallyMatched.includes('REST APIs'));
  assert.ok(res.missingSkills.includes('Docker'));
  assert.ok(res.missingSkills.includes('AWS'));
  assert.ok(res.additionalSkills.includes('React'));
  assert.equal(res.requiredCoveragePct, 75);
});

test('computePlacementReadiness computes weighted readiness and identifies strongest/weakest areas', () => {
  const report = computePlacementReadiness({
    resumeQuality: 85,
    jobMatch: 72,
    technicalSkills: 80,
    dsaPreparation: 60,
    coreCs: 75,
    projectReadiness: 88,
    interviewPerformance: 55,
    roadmapProgress: 40,
  });
  assert.ok(report.overallScore > 65 && report.overallScore < 80);
  assert.equal(report.level, 'Interview Ready');
  assert.equal(report.strongestAreas[0].key, 'projectReadiness');
  assert.equal(report.weakestAreas[0].key, 'roadmapProgress');
  assert.ok(report.methodologyNote.includes('not a hiring probability'));
});

test('validateUploadFile enforces extensions and 10MB file size limit', () => {
  assert.equal(validateUploadFile('resume.pdf', 'application/pdf', 2048).valid, true);
  assert.equal(validateUploadFile('resume.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 4096).valid, true);
  assert.equal(validateUploadFile('malware.exe', 'application/octet-stream', 1024).valid, false);
  assert.equal(validateUploadFile('huge.pdf', 'application/pdf', 15 * 1024 * 1024).valid, false);
  assert.equal(validateUploadFile('empty.pdf', 'application/pdf', 0).valid, false);
});
