import { describe, it, expect, beforeEach, afterEach } from 'vitest';

describe('JobService', () => {
  beforeEach(async () => {
    const { db } = await import('@/database/db');
    await db.jobPostings.clear();
    await db.careerGaps.clear();
  });

  afterEach(async () => {
    const { db } = await import('@/database/db');
    await db.jobPostings.clear();
    await db.careerGaps.clear();
  });

  it('seedJobData populates db with 20 jobs', async () => {
    const { jobService } = await import('@/services/job.service');
    await jobService.seedJobData();
    const { db } = await import('@/database/db');
    const count = await db.jobPostings.count();
    expect(count).toBe(20);
  });

  it('seedJobData does not duplicate on second call', async () => {
    const { jobService } = await import('@/services/job.service');
    await jobService.seedJobData();
    await jobService.seedJobData();
    const { db } = await import('@/database/db');
    const count = await db.jobPostings.count();
    expect(count).toBe(20);
  });

  it('getJobStats returns correct totalJobs', async () => {
    const { jobService } = await import('@/services/job.service');
    await jobService.seedJobData();
    const stats = await jobService.getJobStats();
    expect(stats.totalJobs).toBe(20);
    expect(stats.topSkills.length).toBeGreaterThan(0);
    expect(stats.entryLevelCount).toBeGreaterThan(0);
    expect(stats.remoteCount).toBeGreaterThan(0);
  });

  it('getJobStats returns skill frequencies sorted by count', async () => {
    const { jobService } = await import('@/services/job.service');
    await jobService.seedJobData();
    const stats = await jobService.getJobStats();
    const skills = stats.topSkills;
    for (let i = 0; i < skills.length - 1; i++) {
      expect(skills[i].count).toBeGreaterThanOrEqual(skills[i + 1].count);
    }
  });

  it('analyzeCareerGaps returns array (may be empty if no course skills)', async () => {
    const { jobService } = await import('@/services/job.service');
    await jobService.seedJobData();
    const gaps = await jobService.analyzeCareerGaps('nonexistent-course', 'test-user');
    expect(Array.isArray(gaps)).toBe(true);
  });
});
