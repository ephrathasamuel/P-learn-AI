import { describe, it, expect } from 'vitest';
import { CurriculumParserService } from '@/services/curriculum-parser.service';

const parser = new CurriculumParserService();

describe('CurriculumParserService', () => {
  it('returns empty nodes for empty input', () => {
    const result = parser.parse('');
    expect(result.nodes).toHaveLength(0);
    expect(result.courseTitle).toBe('Untitled Course');
  });

  it('detects module heading with high confidence', () => {
    const text = 'My Course\nModule 1: Introduction to Programming\n';
    const result = parser.parse(text);
    const mod = result.nodes.find(n => n.type === 'module');
    expect(mod).toBeDefined();
    expect(mod?.confidence).toBe('high');
  });

  it('detects week heading with high confidence', () => {
    const text = 'My Course\nWeek 2: Core Concepts\n';
    const result = parser.parse(text);
    const week = result.nodes.find(n => n.type === 'week');
    expect(week).toBeDefined();
    expect(week?.confidence).toBe('high');
  });

  it('detects day heading with high confidence', () => {
    const text = 'My Course\nDay 3: Variables and Data Types\n';
    const result = parser.parse(text);
    const day = result.nodes.find(n => n.type === 'day');
    expect(day).toBeDefined();
    expect(day?.confidence).toBe('high');
  });

  it('detects learning objectives', () => {
    const text = 'My Course\nDay 1: Intro\n- Understand variables\n- Learn loops\n';
    const result = parser.parse(text);
    const day = result.nodes.find(n => n.type === 'day');
    const objectives = day?.children.filter(c => c.type === 'objective');
    expect(objectives?.length).toBeGreaterThan(0);
  });

  it('assigns medium or low confidence to ambiguous lines', () => {
    const text = 'My Course\nSomething interesting happens here';
    const result = parser.parse(text);
    const ambiguous = result.nodes.find(n => n.confidence !== 'high');
    expect(ambiguous).toBeDefined();
  });

  it('parses full sample curriculum correctly', () => {
    const text = `Full Stack Development Bootcamp\nBy CodeOps\n\nModule 1: Foundations\nWeek 1: Getting Started\nDay 1: HTML Basics\n- Understand HTML structure\n- Learn semantic elements\nDay 2: CSS Fundamentals\n- Understand the box model\nWeek 2: JavaScript\nDay 3: Variables and Types\nDay 4: Functions\nModule 2: React\nWeek 3: React Basics\nDay 5: Components and Props\nDay 6: State Management\n`;
    const result = parser.parse(text);
    expect(result.courseTitle).toContain('Full Stack');
    expect(result.nodes.filter(n => n.type === 'module').length).toBe(2);
    const mod1 = result.nodes.find(n => n.type === 'module');
    expect(mod1?.children.filter(c => c.type === 'week').length).toBe(2);
  });
});
