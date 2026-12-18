import test from 'node:test';
import assert from 'node:assert/strict';
import { getDb } from '../server/db';
import { hashPassword, signToken, verifyPassword, verifyToken } from '../server/auth';
import { parseUploadedDocument } from '../server/parser';

test('scrypt password hashing and verification works reliably', () => {
  const hash = hashPassword('CampusPrep#2026');
  assert.equal(verifyPassword('CampusPrep#2026', hash), true);
  assert.equal(verifyPassword('WrongPassword', hash), false);
});

test('JWT signing and verification preserves user role and subject', () => {
  const token = signToken({
    sub: 'user-123',
    email: 'student@demo.edu',
    role: 'student',
    fullName: 'Test Student',
  });
  const decoded = verifyToken(token);
  assert.equal(decoded.sub, 'user-123');
  assert.equal(decoded.role, 'student');
});

test('seeded database contains 10 companies, knowledge chunks, and demo users', () => {
  const db = getDb();
  assert.ok(db.companies.length >= 10);
  assert.ok(db.knowledgeChunks.length >= 6);
  assert.ok(db.users.some((u) => u.role === 'student' && u.isDemo));
  assert.ok(db.users.some((u) => u.role === 'admin' && u.isDemo));
});

test('document parser rejects spoofed PDF magic bytes', async () => {
  await assert.rejects(
    () =>
      parseUploadedDocument(
        Buffer.from('not really a pdf file content'),
        'fake.pdf',
        'application/pdf',
        ['.pdf', '.docx']
      ),
    /Invalid PDF|not a valid PDF/i
  );
});
