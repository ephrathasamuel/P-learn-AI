// src/types/index.ts — Core TypeScript entity definitions for P-Learn AI

export type ID = string;
export type ISO8601 = string;
export type TaskStatus = 'not_started' | 'in_progress' | 'completed' | 'skipped';
export type SkillStatus = 'introduced' | 'learning' | 'practiced' | 'used_in_project' | 'strong' | 'needs_review';
export type SkillCategory = 'frontend' | 'backend' | 'database' | 'devops' | 'tooling' | 'softskill' | 'other';
export type ProjectDifficulty = 1 | 2 | 3 | 4 | 5;
export type ConfidenceLevel = 'high' | 'medium' | 'low';
export type ImportStatus = 'pending' | 'reviewing' | 'confirmed' | 'failed';
export type EntityType = 'course' | 'module' | 'week' | 'day' | 'project' | 'topic';

export interface AIPreferences {
  provider: 'ollama' | 'mock';
  model: string;
  teachingStyle: 'socratic' | 'direct' | 'mixed';
  autoSuggestResources: boolean;
}

export interface UserProfile {
  id: ID; name: string; learningGoals: string[]; careerGoals: string[];
  experienceLevel: 'beginner' | 'intermediate' | 'advanced';
  preferredStudyMinutes: number; preferredDifficulty: 'easy' | 'medium' | 'hard';
  preferredTechnologies: string[]; aiPreferences: AIPreferences;
  createdAt: ISO8601; updatedAt: ISO8601;
}

export interface Course {
  id: ID; title: string; description: string; provider: string;
  originalDocumentName: string | null; originalDocumentContent: string | null;
  importStatus: ImportStatus; importedAt: ISO8601; updatedAt: ISO8601;
  version: number; isActive: boolean; totalModules: number;
  totalWeeks: number; totalDays: number; estimatedHours: number;
}

export interface CourseModule {
  id: ID; courseId: ID; title: string; description: string; order: number;
  confidenceScore: ConfidenceLevel; confidenceReason: string;
  totalWeeks: number; totalDays: number; estimatedHours: number;
  learningObjectives: string[]; skills: string[]; createdAt: ISO8601;
}

export interface Week {
  id: ID; courseId: ID; moduleId: ID; title: string;
  weekNumber: number; moduleWeekNumber: number; description: string;
  confidenceScore: ConfidenceLevel; confidenceReason: string;
  totalDays: number; estimatedHours: number;
  learningObjectives: string[]; milestones: string[]; createdAt: ISO8601;
}

export interface StudyDay {
  id: ID; courseId: ID; moduleId: ID; weekId: ID;
  dayNumber: number; weekDayNumber: number; title: string;
  topic: string; description: string;
  confidenceScore: ConfidenceLevel; confidenceReason: string;
  learningObjectives: string[]; estimatedMinutes: number;
  skills: string[]; scheduledDate: ISO8601 | null;
  originalScheduledDate: ISO8601 | null;
  isAssessment: boolean; isMilestone: boolean; createdAt: ISO8601;
}

export interface Task {
  id: ID; courseId: ID; dayId: ID; title: string; description: string;
  status: TaskStatus; isCurriculumTask: boolean; order: number;
  estimatedMinutes: number; timeSpentMinutes: number; notes: string;
  completedAt: ISO8601 | null; createdAt: ISO8601; updatedAt: ISO8601;
}

export interface DayProgress {
  id: ID; courseId: ID; dayId: ID; weekId: ID; moduleId: ID;
  completedTaskCount: number; totalTaskCount: number;
  completionPercentage: number; timeSpentMinutes: number;
  startedAt: ISO8601 | null; completedAt: ISO8601 | null;
  isCompleted: boolean; quizScore: number | null; notes: string; updatedAt: ISO8601;
}

export interface StudySession {
  id: ID; courseId: ID; dayId: ID; startedAt: ISO8601;
  endedAt: ISO8601 | null; durationMinutes: number;
  tasksCompleted: ID[]; isActive: boolean;
}

export interface StudyStreak {
  id: ID; userId: ID; currentStreak: number; longestStreak: number;
  lastStudyDate: ISO8601 | null; totalStudyDays: number;
  totalStudyMinutes: number; updatedAt: ISO8601;
}

export interface Skill {
  id: ID; courseId: ID; name: string; category: SkillCategory;
  status: SkillStatus; proficiencyPercent: number;
  introducedInDayId: ID | null; dayIds: ID[]; projectIds: ID[];
  jobFrequencyPercent: number | null; notes: string; updatedAt: ISO8601;
}

export interface VideoResource {
  id: ID; dayId: ID; courseId: ID; title: string; channelName: string;
  url: string; thumbnailUrl: string | null; durationSeconds: number | null;
  description: string; difficulty: 'beginner' | 'intermediate' | 'advanced';
  recommendationReason: string; isFromAPI: boolean; searchQuery: string; cachedAt: ISO8601;
}

export interface PracticeResource {
  id: ID; name: string; url: string;
  category: 'documentation' | 'interactive' | 'challenge' | 'sql' | 'frontend' | 'backend' | 'git' | 'algorithms' | 'api' | 'security' | 'cloud' | 'devops';
  difficulty: 'beginner' | 'intermediate' | 'advanced' | 'all';
  topics: string[]; description: string; whyUseful: string; isFree: boolean;
}

export interface Project {
  id: ID; courseId: ID; dayId: ID | null; title: string;
  problemStatement: string; difficulty: ProjectDifficulty;
  requiredSkills: string[]; stretchSkills: string[]; features: string[];
  techStack: string[]; estimatedHours: number; stretchGoals: string[];
  acceptanceCriteria: string[]; testingSuggestions: string[];
  readmeOutline: string; suggestedFolderStructure: string;
  careerRelevance: string; status: 'not_started' | 'in_progress' | 'completed' | 'abandoned';
  githubUrl: string | null; notes: string;
  isJobMarketInspired: boolean; relatedJobSkills: string[];
  createdAt: ISO8601; updatedAt: ISO8601;
}

export interface Note {
  id: ID; courseId: ID; entityType: EntityType; entityId: ID;
  title: string; content: string; tags: string[];
  isPinned: boolean; createdAt: ISO8601; updatedAt: ISO8601;
}

export type AIMessageRole = 'user' | 'assistant' | 'system';
export type AIMessageSource = 'curriculum' | 'user_data' | 'external' | 'job_market' | 'ai_generated';

export interface AIMessage {
  id: ID; conversationId: ID; role: AIMessageRole; content: string;
  sources: AIMessageSource[]; contextUsed: string[]; createdAt: ISO8601;
}

export interface AIConversation {
  id: ID; courseId: ID | null; dayId: ID | null; title: string;
  messageCount: number; createdAt: ISO8601; updatedAt: ISO8601;
}

export type QuizQuestionType = 'multiple_choice' | 'true_false' | 'short_answer' | 'code_snippet';

export interface QuizQuestion {
  id: ID; quizId: ID; order: number; questionText: string;
  questionType: QuizQuestionType; options: string[] | null;
  correctAnswer: string; explanation: string; tags: string[]; points: number;
}

export interface Quiz {
  id: ID; courseId: ID; dayId: ID; weekId: ID; moduleId: ID;
  title: string; description: string; difficulty: 'easy' | 'medium' | 'hard';
  questionCount: number; attemptCount: number; bestScore: number;
  lastAttemptAt: ISO8601 | null; createdAt: ISO8601;
}

export interface QuizAttempt {
  id: ID; quizId: ID; courseId: ID; dayId: ID;
  answers: Record<string, string>; score: number; maxScore: number;
  percentage: number; passed: boolean; timeTakenSeconds: number;
  startedAt: ISO8601; completedAt: ISO8601 | null;
}

export interface JobPosting {
  id: ID; title: string; company: string; location: string;
  workType: 'remote' | 'hybrid' | 'onsite' | 'unknown';
  skills: string[]; technologies: string[]; experienceYears: number | null;
  educationRequired: string | null; salaryMin: number | null;
  salaryMax: number | null; salaryCurrency: string | null;
  sourceUrl: string; sourceName: string; collectedAt: ISO8601;
}

export interface SkillFrequency { skill: string; count: number; percentage: number; }

export interface CareerGap {
  id: ID; userId: ID; courseId: ID; skill: string;
  jobFrequencyPercent: number; curriculumCovered: boolean;
  userCurrentLevel: SkillStatus | null; priority: 'high' | 'medium' | 'low';
  recommendedResources: string[]; createdAt: ISO8601;
}

export interface ParsedCurriculumNode {
  id: string;
  type: 'module' | 'week' | 'day' | 'topic' | 'objective' | 'task' | 'milestone';
  content: string; confidence: ConfidenceLevel; confidenceReason: string;
  children: ParsedCurriculumNode[]; metadata: Record<string, string>;
  originalText: string; lineStart: number; lineEnd: number;
  userAction?: 'accepted' | 'edited' | 'merged' | 'split' | 'rejected';
}

export interface ParsedCurriculum {
  courseTitle: string; provider: string; description: string;
  nodes: ParsedCurriculumNode[]; rawText: string;
  parserVersion: string; parsedAt: ISO8601;
  overallConfidence: ConfidenceLevel; flaggedNodeCount: number;
}

export interface AppSettings {
  id: ID; theme: 'light' | 'dark' | 'system'; activeCourseId: ID | null;
  youtubeApiKey: string | null; ollamaBaseUrl: string; ollamaModel: string;
  notificationsEnabled: boolean; dailyReminderTime: string | null; updatedAt: ISO8601;
}
