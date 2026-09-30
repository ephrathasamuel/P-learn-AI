// src/services/document-extractor.service.ts
// Extracts raw text from uploaded files (TXT, MD, JSON, DOCX, PDF).

export type SupportedFileType = 'txt' | 'md' | 'json' | 'docx' | 'pdf';

function getFileExtension(filename: string): string {
  return filename.split('.').pop()?.toLowerCase() ?? '';
}

function isSupported(ext: string): ext is SupportedFileType {
  return ['txt', 'md', 'json', 'docx', 'pdf'].includes(ext);
}

async function readAsText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target?.result as string);
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsText(file);
  });
}

async function readAsArrayBuffer(file: File): Promise<ArrayBuffer> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target?.result as ArrayBuffer);
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsArrayBuffer(file);
  });
}

async function extractFromDocx(file: File): Promise<string> {
  const mammoth = await import('mammoth');
  const arrayBuffer = await readAsArrayBuffer(file);
  const result = await mammoth.extractRawText({ arrayBuffer });
  return result.value;
}

async function extractFromPdf(_file: File): Promise<string> {
  // pdf-parse is a Node.js library and doesn't work in browsers directly.
  // Return a clear message guiding the user to use a text format.
  return Promise.resolve(
    'PDF_EXTRACTION_UNAVAILABLE: PDF parsing is not available in the browser. ' +
    'Please copy and paste your curriculum text into the text area below, ' +
    'or save your curriculum as a .txt or .md file and upload that instead.'
  );
}

function extractFromJson(text: string): string {
  try {
    const parsed = JSON.parse(text) as Record<string, unknown>;
    // Try to extract meaningful text fields from the JSON
    const candidates = ['content', 'text', 'curriculum', 'syllabus', 'description', 'body'];
    for (const key of candidates) {
      if (typeof parsed[key] === 'string') return parsed[key] as string;
    }
    // Fallback: pretty-print the JSON
    return JSON.stringify(parsed, null, 2);
  } catch {
    return text;
  }
}

export class DocumentExtractorService {
  isSupported(filename: string): boolean {
    return isSupported(getFileExtension(filename));
  }

  getSupportedExtensions(): string[] {
    return ['.txt', '.md', '.json', '.docx', '.pdf'];
  }

  async extract(file: File): Promise<string> {
    const ext = getFileExtension(file.name);
    if (!isSupported(ext)) {
      throw new Error(`Unsupported file type: .${ext}. Supported formats: .txt, .md, .json, .docx, .pdf`);
    }
    if (file.size > 10 * 1024 * 1024) {
      throw new Error('File is too large. Maximum size is 10MB.');
    }

    switch (ext) {
      case 'txt':
      case 'md':
        return readAsText(file);
      case 'json': {
        const text = await readAsText(file);
        return extractFromJson(text);
      }
      case 'docx':
        return extractFromDocx(file);
      case 'pdf':
        return extractFromPdf(file);
    }
  }
}

export const documentExtractorService = new DocumentExtractorService();
