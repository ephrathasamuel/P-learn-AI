import { generateId, now } from '@/utils/id';
import type { JobPosting, SkillFrequency, CareerGap } from '@/types';
import { jobRepository, careerGapRepository } from '@/repositories/job.repository';
import { skillRepository } from '@/repositories/skill.repository';

type JobTemplate = Omit<JobPosting, 'id' | 'collectedAt'>;

const SAMPLE_JOBS: JobTemplate[] = [
  { title: 'Junior Frontend Developer', company: 'TechCo', location: 'Addis Ababa', workType: 'hybrid', skills: ['HTML', 'CSS', 'JavaScript', 'React', 'Git'], technologies: ['React', 'TypeScript', 'Tailwind CSS', 'Vite'], experienceYears: 0, educationRequired: "Bachelor's in CS", salaryMin: null, salaryMax: null, salaryCurrency: null, sourceUrl: '#', sourceName: 'Sample Data' },
  { title: 'Full Stack Developer', company: 'StartupHub', location: 'Addis Ababa', workType: 'remote', skills: ['JavaScript', 'Node.js', 'React', 'SQL', 'REST APIs', 'Git'], technologies: ['React', 'Express', 'PostgreSQL', 'Docker'], experienceYears: 2, educationRequired: null, salaryMin: null, salaryMax: null, salaryCurrency: null, sourceUrl: '#', sourceName: 'Sample Data' },
  { title: 'Backend Developer', company: 'FinTech Solutions', location: 'Remote', workType: 'remote', skills: ['Python', 'SQL', 'REST APIs', 'Git', 'Docker'], technologies: ['Python', 'Django', 'PostgreSQL', 'Redis', 'AWS'], experienceYears: 1, educationRequired: null, salaryMin: null, salaryMax: null, salaryCurrency: null, sourceUrl: '#', sourceName: 'Sample Data' },
  { title: 'React Developer', company: 'Agency Digital', location: 'Hybrid', workType: 'hybrid', skills: ['JavaScript', 'React', 'CSS', 'HTML', 'Git', 'TypeScript'], technologies: ['React', 'TypeScript', 'Redux', 'Webpack'], experienceYears: 1, educationRequired: null, salaryMin: null, salaryMax: null, salaryCurrency: null, sourceUrl: '#', sourceName: 'Sample Data' },
  { title: 'Node.js Developer', company: 'CloudBase', location: 'Remote', workType: 'remote', skills: ['JavaScript', 'Node.js', 'MongoDB', 'REST APIs', 'Git'], technologies: ['Node.js', 'Express', 'MongoDB', 'Jest'], experienceYears: 1, educationRequired: null, salaryMin: null, salaryMax: null, salaryCurrency: null, sourceUrl: '#', sourceName: 'Sample Data' },
  { title: 'Software Engineer', company: 'Enterprise Corp', location: 'Onsite', workType: 'onsite', skills: ['Java', 'SQL', 'Git', 'REST APIs', 'Agile'], technologies: ['Java', 'Spring Boot', 'MySQL', 'Maven'], experienceYears: 2, educationRequired: "Bachelor's in CS", salaryMin: null, salaryMax: null, salaryCurrency: null, sourceUrl: '#', sourceName: 'Sample Data' },
  { title: 'DevOps Engineer', company: 'InfraStack', location: 'Remote', workType: 'remote', skills: ['Linux', 'Docker', 'Git', 'CI/CD', 'Cloud'], technologies: ['Docker', 'Kubernetes', 'Jenkins', 'AWS', 'Terraform'], experienceYears: 2, educationRequired: null, salaryMin: null, salaryMax: null, salaryCurrency: null, sourceUrl: '#', sourceName: 'Sample Data' },
  { title: 'Junior Software Developer', company: 'LocalTech', location: 'Addis Ababa', workType: 'onsite', skills: ['HTML', 'CSS', 'JavaScript', 'SQL', 'Git'], technologies: ['JavaScript', 'MySQL', 'Bootstrap'], experienceYears: 0, educationRequired: "Bachelor's degree", salaryMin: null, salaryMax: null, salaryCurrency: null, sourceUrl: '#', sourceName: 'Sample Data' },
  { title: 'Data Engineer', company: 'DataDriven', location: 'Hybrid', workType: 'hybrid', skills: ['Python', 'SQL', 'Git'], technologies: ['Python', 'Apache Spark', 'PostgreSQL', 'Airflow'], experienceYears: 2, educationRequired: null, salaryMin: null, salaryMax: null, salaryCurrency: null, sourceUrl: '#', sourceName: 'Sample Data' },
  { title: 'Mobile Developer', company: 'AppForge', location: 'Remote', workType: 'remote', skills: ['JavaScript', 'React Native', 'Git', 'REST APIs'], technologies: ['React Native', 'TypeScript', 'Firebase'], experienceYears: 1, educationRequired: null, salaryMin: null, salaryMax: null, salaryCurrency: null, sourceUrl: '#', sourceName: 'Sample Data' },
  { title: 'TypeScript Developer', company: 'ModernStack', location: 'Remote', workType: 'remote', skills: ['TypeScript', 'JavaScript', 'React', 'Node.js', 'Git'], technologies: ['TypeScript', 'React', 'Node.js', 'PostgreSQL'], experienceYears: 1, educationRequired: null, salaryMin: null, salaryMax: null, salaryCurrency: null, sourceUrl: '#', sourceName: 'Sample Data' },
  { title: 'API Developer', company: 'IntegrationHub', location: 'Remote', workType: 'remote', skills: ['REST APIs', 'GraphQL', 'Node.js', 'SQL', 'Git', 'Docker'], technologies: ['Node.js', 'GraphQL', 'PostgreSQL', 'Redis'], experienceYears: 2, educationRequired: null, salaryMin: null, salaryMax: null, salaryCurrency: null, sourceUrl: '#', sourceName: 'Sample Data' },
  { title: 'Frontend Engineer', company: 'UXStudio', location: 'Hybrid', workType: 'hybrid', skills: ['HTML', 'CSS', 'JavaScript', 'React', 'Git'], technologies: ['React', 'Sass', 'Storybook', 'Jest'], experienceYears: 1, educationRequired: null, salaryMin: null, salaryMax: null, salaryCurrency: null, sourceUrl: '#', sourceName: 'Sample Data' },
  { title: 'Python Developer', company: 'AutomateIt', location: 'Remote', workType: 'remote', skills: ['Python', 'SQL', 'REST APIs', 'Git', 'Docker'], technologies: ['Python', 'Flask', 'PostgreSQL', 'Celery'], experienceYears: 1, educationRequired: null, salaryMin: null, salaryMax: null, salaryCurrency: null, sourceUrl: '#', sourceName: 'Sample Data' },
  { title: 'Cloud Developer', company: 'AWSpartner', location: 'Remote', workType: 'remote', skills: ['Cloud', 'Docker', 'Python', 'REST APIs', 'CI/CD', 'Git'], technologies: ['AWS', 'Lambda', 'DynamoDB', 'CloudFormation'], experienceYears: 2, educationRequired: null, salaryMin: null, salaryMax: null, salaryCurrency: null, sourceUrl: '#', sourceName: 'Sample Data' },
  { title: 'Database Developer', company: 'DataVault', location: 'Onsite', workType: 'onsite', skills: ['SQL', 'Database Design', 'Git'], technologies: ['PostgreSQL', 'MySQL', 'Redis', 'MongoDB'], experienceYears: 1, educationRequired: null, salaryMin: null, salaryMax: null, salaryCurrency: null, sourceUrl: '#', sourceName: 'Sample Data' },
  { title: 'Junior Web Developer', company: 'WebAgency', location: 'Addis Ababa', workType: 'onsite', skills: ['HTML', 'CSS', 'JavaScript', 'Git'], technologies: ['JavaScript', 'Bootstrap', 'jQuery', 'MySQL'], experienceYears: 0, educationRequired: null, salaryMin: null, salaryMax: null, salaryCurrency: null, sourceUrl: '#', sourceName: 'Sample Data' },
  { title: 'Software Architect', company: 'Enterprise Tech', location: 'Hybrid', workType: 'hybrid', skills: ['System Design', 'REST APIs', 'SQL', 'Docker', 'Git'], technologies: ['Java', 'Kubernetes', 'AWS', 'PostgreSQL', 'Kafka'], experienceYears: 5, educationRequired: "Bachelor's in CS", salaryMin: null, salaryMax: null, salaryCurrency: null, sourceUrl: '#', sourceName: 'Sample Data' },
  { title: 'QA Engineer', company: 'QualityFirst', location: 'Remote', workType: 'remote', skills: ['Testing', 'Automation', 'JavaScript', 'Git', 'REST APIs'], technologies: ['Jest', 'Playwright', 'Cypress', 'Postman'], experienceYears: 1, educationRequired: null, salaryMin: null, salaryMax: null, salaryCurrency: null, sourceUrl: '#', sourceName: 'Sample Data' },
  { title: 'Security Engineer', company: 'SecureNet', location: 'Remote', workType: 'remote', skills: ['Security', 'Linux', 'Python', 'SQL', 'Git', 'Docker'], technologies: ['Python', 'AWS', 'Linux', 'Burp Suite'], experienceYears: 3, educationRequired: null, salaryMin: null, salaryMax: null, salaryCurrency: null, sourceUrl: '#', sourceName: 'Sample Data' },
];

class JobService {
  async seedJobData(): Promise<void> {
    const existing = await jobRepository.getAll();
    if (existing.length > 0) return;
    for (const template of SAMPLE_JOBS) {
      const job: JobPosting = { ...template, id: generateId(), collectedAt: now() };
      await jobRepository.create(job);
    }
  }

  async getJobStats(): Promise<{
    totalJobs: number;
    topSkills: SkillFrequency[];
    byWorkType: Record<string, number>;
    entryLevelCount: number;
    remoteCount: number;
  }> {
    const jobs = await jobRepository.getAll();
    const topSkills = (await jobRepository.getSkillFrequencies()).slice(0, 15);
    const byWorkType: Record<string, number> = {};
    let entryLevelCount = 0;
    let remoteCount = 0;
    for (const job of jobs) {
      byWorkType[job.workType] = (byWorkType[job.workType] ?? 0) + 1;
      if (job.experienceYears === 0) entryLevelCount++;
      if (job.workType === 'remote') remoteCount++;
    }
    return { totalJobs: jobs.length, topSkills, byWorkType, entryLevelCount, remoteCount };
  }

  async analyzeCareerGaps(courseId: string, userId: string): Promise<CareerGap[]> {
    const courseSkills = await skillRepository.getByCourse(courseId);
    const jobSkills = (await jobRepository.getSkillFrequencies()).slice(0, 20);
    await careerGapRepository.deleteByUser(userId);
    const gaps: CareerGap[] = [];
    for (const jobSkill of jobSkills) {
      const matchingCourseSkill = courseSkills.find(s =>
        s.name.toLowerCase().includes(jobSkill.skill.toLowerCase()) ||
        jobSkill.skill.toLowerCase().includes(s.name.toLowerCase())
      );
      const curriculumCovered = !!matchingCourseSkill;
      const notPracticed = matchingCourseSkill
        ? !['practiced', 'used_in_project', 'strong'].includes(matchingCourseSkill.status)
        : true;
      if (!curriculumCovered || notPracticed) {
        const priority: CareerGap['priority'] =
          jobSkill.percentage > 60 ? 'high' : jobSkill.percentage > 30 ? 'medium' : 'low';
        const gap: CareerGap = {
          id: generateId(), userId, courseId,
          skill: jobSkill.skill,
          jobFrequencyPercent: jobSkill.percentage,
          curriculumCovered,
          userCurrentLevel: matchingCourseSkill?.status ?? null,
          priority,
          recommendedResources: [],
          createdAt: now(),
        };
        await careerGapRepository.create(gap);
        gaps.push(gap);
      }
    }
    return gaps;
  }

  async getRecentJobs(limit = 10): Promise<JobPosting[]> {
    return jobRepository.getRecent(limit);
  }
}

export const jobService = new JobService();
