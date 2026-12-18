import mammoth from 'mammoth';
import { extractText, getDocumentProxy } from 'unpdf';
import { validateUploadFile } from '../src/lib/placementEngine';

export interface ParsedDocument {
  text: string;
  fileType: 'pdf' | 'docx' | 'text';
}

export async function parseUploadedDocument(
  buffer: Buffer,
  fileName: string,
  mimeType: string,
  allowedExtensions: string[] = ['.pdf', '.docx']
): Promise<ParsedDocument> {
  const check = validateUploadFile(fileName, mimeType, buffer.byteLength, allowedExtensions);
  if (!check.valid || !check.extension) {
    throw new Error(check.error || 'Invalid uploaded file.');
  }

  if (check.extension === '.pdf') {
    // Verify PDF magic signature (%PDF-)
    const header = buffer.subarray(0, 5).toString('ascii');
    if (!header.startsWith('%PDF-')) {
      throw new Error('File extension is .pdf, but file signature is not a valid PDF.');
    }
    const pdf = await getDocumentProxy(new Uint8Array(buffer));
    const { text } = await extractText(pdf, { mergePages: true });
    const cleaned = (Array.isArray(text) ? text.join('\n') : String(text || '')).trim();
    if (!cleaned || cleaned.length < 20) {
      throw new Error('Could not extract readable text from this PDF. Please upload a text-based PDF or DOCX.');
    }
    return { text: cleaned, fileType: 'pdf' };
  }

  if (check.extension === '.docx') {
    // Verify ZIP/OOXML magic signature (PK\x03\x04)
    if (buffer.byteLength < 4 || buffer[0] !== 0x50 || buffer[1] !== 0x4b) {
      throw new Error('File extension is .docx, but file signature is not a valid DOCX archive.');
    }
    const result = await mammoth.extractRawText({ buffer });
    const cleaned = (result.value || '').trim();
    if (!cleaned || cleaned.length < 20) {
      throw new Error('Could not extract readable text from this DOCX file.');
    }
    return { text: cleaned, fileType: 'docx' };
  }

  // .txt or .md for Knowledge Base
  const text = buffer.toString('utf8').trim();
  if (!text || text.length < 15) {
    throw new Error('Uploaded text document is empty or too short.');
  }
  return { text, fileType: 'text' };
}
