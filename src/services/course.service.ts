// src/services/course.service.ts
// High-level orchestration between parsed curriculum and IndexedDB repositories.

import { generateId, now } from '@/utils/id';
import type { ParsedCurriculum, ParsedCurriculumNode, Course, CourseModule, Week, StudyDay, Task, Skill } from '@/types';
import { courseRepository } from '@/repositories/course.repository';
import { moduleRepository } from '@/repositories/module.repository';
import { weekRepository } from '@/repositories/week.repository';
import { studyDayRepository } from '@/repositories/study-day.repository';
import { taskRepository } from '@/repositories/task.repository';
import { skillRepository } from '@/repositories/skill.repository';

const DEFAULT_TASKS = [
  'Study today\'s topic',
  'Complete hands-on exercises',
  'Build today\'s mini project',
  'Review and take notes',
  'Quiz yourself on today\'s concepts',
];

function extractSkillNames(nodes: ParsedCurriculumNode[]): string[] {
  const skills = new Set<string>();
  const techKeywords = /\b(JavaScript|TypeScript|React|Vue|Angular|Node\.js|Express|Python|Django|Flask|SQL|PostgreSQL|MongoDB|Docker|Kubernetes|Git|CSS|HTML|REST|GraphQL|Redis|AWS|GCP|Azure|Linux|Bash|Java|C#|PHP|Ruby|Swift|Kotlin)\b/gi;
  for (const node of nodes) {
    const matches = node.content.match(techKeywords);
    if (matches) matches.forEach(m => skills.add(m));
    for (const child of node.children) {
      const childMatches = child.content.match(techKeywords);
      if (childMatches) childMatches.forEach(m => skills.add(m));
    }
  }
  return Array.from(skills);
}

export class CourseService {
  async createCourseFromParsed(parsed: ParsedCurriculum): Promise<string> {
    const courseId = generateId();
    let totalModules = 0; let totalWeeks = 0; let totalDays = 0;

    // Count structure
    for (const node of parsed.nodes) {
      if (node.type === 'module') {
        totalModules++;
        for (const child of node.children) {
          if (child.type === 'week') { totalWeeks++; totalDays += child.children.filter(c => c.type === 'day').length; }
          else if (child.type === 'day') totalDays++;
        }
      } else if (node.type === 'week') {
        totalWeeks++; totalDays += node.children.filter(c => c.type === 'day').length;
      } else if (node.type === 'day') totalDays++;
    }
    if (totalModules === 0) totalModules = 1;
    if (totalWeeks === 0) totalWeeks = Math.max(1, Math.ceil(totalDays / 5));

    const course: Course = {
      id: courseId, title: parsed.courseTitle, description: parsed.description,
      provider: parsed.provider, originalDocumentName: null,
      originalDocumentContent: parsed.rawText.substring(0, 50000),
      importStatus: 'confirmed', importedAt: now(), updatedAt: now(),
      version: 1, isActive: true, totalModules, totalWeeks, totalDays,
      estimatedHours: totalDays * 2,
    };

    // Deactivate any existing active course
    const existing = await courseRepository.getAll();
    for (const c of existing) {
      if (c.isActive) await courseRepository.update(c.id, { isActive: false });
    }

    await courseRepository.create(course);

    let moduleOrder = 0; let globalWeekNum = 0; let globalDayNum = 0;

    // Process structure nodes
    const moduleNodes = parsed.nodes.filter(n => n.type === 'module');
    const weekNodes = parsed.nodes.filter(n => n.type === 'week');
    const dayNodes = parsed.nodes.filter(n => n.type === 'day');

    if (moduleNodes.length > 0) {
      // Full hierarchy
      for (const mNode of moduleNodes) {
        moduleOrder++;
        const moduleId = generateId();
        const mod: CourseModule = {
          id: moduleId, courseId, title: mNode.content, description: '',
          order: moduleOrder, confidenceScore: mNode.confidence,
          confidenceReason: mNode.confidenceReason,
          totalWeeks: mNode.children.filter(c => c.type === 'week').length,
          totalDays: 0, estimatedHours: 0, learningObjectives: [], skills: [],
          createdAt: now(),
        };
        await moduleRepository.create(mod);

        let modWeekNum = 0;
        for (const wNode of mNode.children.filter(c => c.type === 'week')) {
          globalWeekNum++; modWeekNum++;
          const weekId = generateId();
          const week: Week = {
            id: weekId, courseId, moduleId, title: wNode.content,
            weekNumber: globalWeekNum, moduleWeekNumber: modWeekNum,
            description: '', confidenceScore: wNode.confidence,
            confidenceReason: wNode.confidenceReason,
            totalDays: wNode.children.filter(c => c.type === 'day').length,
            estimatedHours: 0, learningObjectives: [], milestones: [], createdAt: now(),
          };
          await weekRepository.create(week);

          let weekDayNum = 0;
          for (const dNode of wNode.children.filter(c => c.type === 'day')) {
            globalDayNum++; weekDayNum++;
            await this.createDay(courseId, moduleId, weekId, dNode, globalDayNum, weekDayNum);
          }
        }
      }
    } else if (weekNodes.length > 0) {
      // Week-level hierarchy, create a default module
      const moduleId = generateId();
      await moduleRepository.create({
        id: moduleId, courseId, title: parsed.courseTitle,
        description: parsed.description, order: 1, confidenceScore: 'medium',
        confidenceReason: 'Auto-generated single module (no explicit modules in curriculum)',
        totalWeeks: weekNodes.length, totalDays: 0, estimatedHours: 0,
        learningObjectives: [], skills: [], createdAt: now(),
      });

      let modWeekNum = 0;
      for (const wNode of weekNodes) {
        globalWeekNum++; modWeekNum++;
        const weekId = generateId();
        await weekRepository.create({
          id: weekId, courseId, moduleId, title: wNode.content,
          weekNumber: globalWeekNum, moduleWeekNumber: modWeekNum,
          description: '', confidenceScore: wNode.confidence,
          confidenceReason: wNode.confidenceReason,
          totalDays: wNode.children.filter(c => c.type === 'day').length,
          estimatedHours: 0, learningObjectives: [], milestones: [], createdAt: now(),
        });
        let weekDayNum = 0;
        for (const dNode of wNode.children.filter(c => c.type === 'day')) {
          globalDayNum++; weekDayNum++;
          await this.createDay(courseId, moduleId, weekId, dNode, globalDayNum, weekDayNum);
        }
      }
    } else if (dayNodes.length > 0) {
      // Days only — create default module and week
      const moduleId = generateId();
      const weekId = generateId();
      await moduleRepository.create({ id: moduleId, courseId, title: parsed.courseTitle, description: '', order: 1, confidenceScore: 'medium', confidenceReason: 'Auto-generated', totalWeeks: 1, totalDays: dayNodes.length, estimatedHours: 0, learningObjectives: [], skills: [], createdAt: now() });
      await weekRepository.create({ id: weekId, courseId, moduleId, title: 'Week 1', weekNumber: 1, moduleWeekNumber: 1, description: '', confidenceScore: 'medium', confidenceReason: 'Auto-generated', totalDays: dayNodes.length, estimatedHours: 0, learningObjectives: [], milestones: [], createdAt: now() });
      let weekDayNum = 0;
      for (const dNode of dayNodes) { globalDayNum++; weekDayNum++; await this.createDay(courseId, moduleId, weekId, dNode, globalDayNum, weekDayNum); }
    }

    // Extract and save skills
    const skillNames = extractSkillNames(parsed.nodes);
    for (const skillName of skillNames) {
      const skill: Skill = {
        id: generateId(), courseId, name: skillName, category: 'other',
        status: 'introduced', proficiencyPercent: 0, introducedInDayId: null,
        dayIds: [], projectIds: [], jobFrequencyPercent: null, notes: '',
        updatedAt: now(),
      };
      await skillRepository.create(skill);
    }

    return courseId;
  }

  private async createDay(courseId: string, moduleId: string, weekId: string, dNode: ParsedCurriculumNode, dayNumber: number, weekDayNum: number) {
    const dayId = generateId();
    const topic = dNode.content.replace(/^(?:day|session|lesson|class)\s+\w+\s*[:\-–]?\s*/i, '') || dNode.content;
    const objectives = dNode.children.filter(c => c.type === 'objective').map(c => c.content);
    const day: StudyDay = {
      id: dayId, courseId, moduleId, weekId,
      dayNumber, weekDayNumber: weekDayNum,
      title: `Day ${dayNumber}: ${topic}`,
      topic, description: '',
      confidenceScore: dNode.confidence, confidenceReason: dNode.confidenceReason,
      learningObjectives: objectives, estimatedMinutes: 120,
      skills: [], scheduledDate: null, originalScheduledDate: null,
      isAssessment: /assessment|exam|test/i.test(dNode.content),
      isMilestone: /milestone|project|capstone/i.test(dNode.content),
      createdAt: now(),
    };
    await studyDayRepository.create(day);

    // Create tasks from parsed children or defaults
    const taskNodes = dNode.children.filter(c => c.type === 'task');
    const taskTitles = taskNodes.length > 0 ? taskNodes.map(t => t.content) : DEFAULT_TASKS;
    let order = 0;
    for (const title of taskTitles) {
      order++;
      const task: Task = {
        id: generateId(), courseId, dayId, title, description: '',
        status: 'not_started', isCurriculumTask: taskNodes.length > 0,
        order, estimatedMinutes: 20, timeSpentMinutes: 0, notes: '',
        completedAt: null, createdAt: now(), updatedAt: now(),
      };
      await taskRepository.create(task);
    }
  }

  async getActiveCourse() { return courseRepository.getActive(); }
  async listCourses() { return courseRepository.getAll(); }
  async setActiveCourse(courseId: string) { return courseRepository.setActive(courseId); }

  async getCourseWithHierarchy(courseId: string) {
    const course = await courseRepository.getById(courseId);
    if (!course) return null;
    const modules = await moduleRepository.getByCourse(courseId);
    const weeks = await weekRepository.getByCourse(courseId);
    const days = await studyDayRepository.getByCourse(courseId);
    return { course, modules, weeks, days };
  }

  async deleteCourse(courseId: string) {
    await taskRepository.deleteByCourse(courseId);
    await studyDayRepository.deleteByCourse(courseId);
    await weekRepository.deleteByCourse(courseId);
    await moduleRepository.deleteByCourse(courseId);
    await skillRepository.deleteByCourse(courseId);
    await courseRepository.delete(courseId);
  }
}

export const courseService = new CourseService();
