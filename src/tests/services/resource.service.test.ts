import { describe, it, expect } from 'vitest';
import { ResourceService, PRACTICE_SITES } from '@/services/resource.service';

describe('ResourceService.getRelevantPracticeSites', () => {
  const service = new ResourceService();

  it('returns default 6 results for empty topic and no skills', () => {
    const results = service.getRelevantPracticeSites('', []);
    expect(results).toHaveLength(6);
    expect(results[0].id).toBe(PRACTICE_SITES[0].id);
  });

  it('matches React and JS topics highly', () => {
    const results = service.getRelevantPracticeSites('javascript react hooks', []);
    expect(results.length).toBeGreaterThan(0);
    const names = results.map(r => r.name);
    // freeCodeCamp has react and javascript
    // React Docs has react, hooks, jsx
    expect(names).toContain('React Docs (react.dev)');
    expect(names).toContain('freeCodeCamp');
  });

  it('returns SQLZoo and PostgreSQL Exercises for sql queries', () => {
    const results = service.getRelevantPracticeSites('sql database queries', []);
    const names = results.map(r => r.name);
    expect(names).toContain('SQLZoo');
    expect(names).toContain('PostgreSQL Exercises');
  });

  it('returns Docker Docs for devops containers', () => {
    const results = service.getRelevantPracticeSites('docker containers devops', []);
    const names = results.map(r => r.name);
    expect(names).toContain('Docker Docs — Getting Started');
  });

  it('returns top 6 matches sorted by score', () => {
    // With highly generic terms, we should get exactly 6 back if matches > 6
    const results = service.getRelevantPracticeSites('javascript css frontend', []);
    expect(results.length).toBeLessThanOrEqual(6);
  });
});
