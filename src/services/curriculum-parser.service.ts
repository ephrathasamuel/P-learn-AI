// src/services/curriculum-parser.service.ts
// Rule-based curriculum parser with confidence scoring.
// Converts raw extracted text into a structured ParsedCurriculum.

import { generateId, now } from '@/utils/id';
import type { ParsedCurriculum, ParsedCurriculumNode, ConfidenceLevel } from '@/types';

const PARSER_VERSION = '1.0.0';

// Regex patterns for detecting structural elements
const MODULE_PATTERNS = [
  /^(?:module|unit|phase|section|part)\s+(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten)[:\s\-–]/i,
];
const WEEK_PATTERNS = [
  /^(?:week|wk)\s+(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)[:\s\-–]?/i,
];
const DAY_PATTERNS = [
  /^(?:day|session|lesson|class)\s+(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten)[:\s\-–]?/i,
];
const OBJECTIVE_PATTERNS = [
  /^[-•*]\s+(?:understand|learn|know|be able to|identify|explain|implement|build|create|use|apply|practice)/i,
  /^by (?:the )?end of/i,
  /^(?:students?|learners?) (?:will|should|can)/i,
  /^(?:learning )?objectives?:/i,
];
const TASK_PATTERNS = [
  /^\[\s?\]\s+/,
  /^-\s+\[\s?\]\s+/,
  /^\*\s+task:/i,
  /^todo:/i,
];
const MILESTONE_PATTERNS = [
  /^(?:milestone|assessment|project|capstone|final|exam|quiz|test):/i,
];

function matchesAny(line: string, patterns: RegExp[]): boolean {
  return patterns.some(p => p.test(line.trim()));
}

function detectNodeType(line: string): { type: ParsedCurriculumNode['type']; confidence: ConfidenceLevel; reason: string } | null {
  const trimmed = line.trim();
  if (!trimmed) return null;

  if (matchesAny(trimmed, MODULE_PATTERNS))
    return { type: 'module', confidence: 'high', reason: "Matched explicit module/unit/phase heading pattern" };
  if (matchesAny(trimmed, WEEK_PATTERNS))
    return { type: 'week', confidence: 'high', reason: "Matched explicit 'Week N' heading pattern" };
  if (matchesAny(trimmed, DAY_PATTERNS))
    return { type: 'day', confidence: 'high', reason: "Matched explicit 'Day N' or 'Session N' heading pattern" };
  if (matchesAny(trimmed, MILESTONE_PATTERNS))
    return { type: 'milestone', confidence: 'high', reason: "Matched milestone/assessment/project keyword" };
  if (matchesAny(trimmed, TASK_PATTERNS))
    return { type: 'task', confidence: 'high', reason: "Matched task/todo checkbox pattern" };
  if (matchesAny(trimmed, OBJECTIVE_PATTERNS))
    return { type: 'objective', confidence: 'high', reason: "Matched learning objective pattern" };

  // Medium confidence: looks like a heading (short, title-case, no punctuation at end)
  if (trimmed.length < 80 && trimmed.length > 5 && /^[A-Z]/.test(trimmed) && !/[.!?]$/.test(trimmed) && !trimmed.includes('  ')) {
    return { type: 'topic', confidence: 'medium', reason: "Inferred as topic heading from capitalization and length" };
  }

  // Low confidence: long prose line — might be a topic or just description
  if (trimmed.length > 10 && trimmed.length < 120) {
    return { type: 'topic', confidence: 'low', reason: "Ambiguous — could be a topic or descriptive text" };
  }

  return null;
}

function extractCourseTitle(lines: string[]): { title: string; provider: string; description: string; startIndex: number } {
  let title = 'Untitled Course';
  let provider = 'Unknown Provider';
  let description = '';
  let startIndex = 0;

  for (let i = 0; i < Math.min(10, lines.length); i++) {
    const line = lines[i].trim();
    if (!line) continue;
    if (i === 0 || (title === 'Untitled Course' && line.length < 100)) {
      title = line.replace(/^#+\s*/, '').trim(); // strip markdown headings
      startIndex = i + 1;
      break;
    }
  }

  // Look for provider in next few lines
  for (let i = startIndex; i < Math.min(startIndex + 5, lines.length); i++) {
    const line = lines[i].trim();
    if (/^(?:by|provider|school|bootcamp|course by|offered by)[:\s]/i.test(line)) {
      provider = line.replace(/^(?:by|provider|school|bootcamp|course by|offered by)[:\s]/i, '').trim();
    } else if (line.length > 20 && line.length < 200 && description === '') {
      description = line;
    }
  }

  return { title, provider, description, startIndex };
}

export class CurriculumParserService {
  parse(rawText: string): ParsedCurriculum {
    if (!rawText.trim()) {
      return {
        courseTitle: 'Untitled Course', provider: 'Unknown', description: '',
        nodes: [], rawText, parserVersion: PARSER_VERSION,
        parsedAt: now(), overallConfidence: 'low', flaggedNodeCount: 0,
      };
    }

    const lines = rawText.split(/\r?\n/);
    const { title, provider, description, startIndex } = extractCourseTitle(lines);

    const nodes: ParsedCurriculumNode[] = [];
    let currentModule: ParsedCurriculumNode | null = null;
    let currentWeek: ParsedCurriculumNode | null = null;
    let currentDay: ParsedCurriculumNode | null = null;

    for (let i = startIndex; i < lines.length; i++) {
      const line = lines[i];
      const trimmed = line.trim();
      if (!trimmed) continue;

      const detected = detectNodeType(line);
      if (!detected) continue;

      const node: ParsedCurriculumNode = {
        id: generateId(),
        type: detected.type,
        content: trimmed.replace(/^#+\s*/, '').replace(/^[-•*]\s+/, '').replace(/^\[\s?\]\s+/, ''),
        confidence: detected.confidence,
        confidenceReason: detected.reason,
        children: [],
        metadata: {},
        originalText: line,
        lineStart: i + 1,
        lineEnd: i + 1,
      };

      if (detected.type === 'module') {
        nodes.push(node);
        currentModule = node;
        currentWeek = null;
        currentDay = null;
      } else if (detected.type === 'week') {
        if (currentModule) { currentModule.children.push(node); }
        else { nodes.push(node); }
        currentWeek = node;
        currentDay = null;
      } else if (detected.type === 'day') {
        if (currentWeek) { currentWeek.children.push(node); }
        else if (currentModule) { currentModule.children.push(node); }
        else { nodes.push(node); }
        currentDay = node;
      } else if (detected.type === 'topic' || detected.type === 'objective' || detected.type === 'task' || detected.type === 'milestone') {
        if (currentDay) { currentDay.children.push(node); }
        else if (currentWeek) { currentWeek.children.push(node); }
        else if (currentModule) { currentModule.children.push(node); }
        else { nodes.push(node); }
      }
    }

    const flaggedNodeCount = countFlaggedNodes(nodes);
    const overallConfidence = flaggedNodeCount === 0 ? 'high' : flaggedNodeCount < 5 ? 'medium' : 'low';

    return {
      courseTitle: title, provider, description, nodes, rawText,
      parserVersion: PARSER_VERSION, parsedAt: now(),
      overallConfidence, flaggedNodeCount,
    };
  }
}

function countFlaggedNodes(nodes: ParsedCurriculumNode[]): number {
  let count = 0;
  for (const node of nodes) {
    if (node.confidence !== 'high') count++;
    count += countFlaggedNodes(node.children);
  }
  return count;
}

export const curriculumParserService = new CurriculumParserService();
