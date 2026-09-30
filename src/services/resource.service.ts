import { settingsRepository } from '@/repositories/settings.repository';
import { studyDayRepository } from '@/repositories/study-day.repository';
import { videoRepository } from '@/repositories/video.repository';
import type { VideoResource, PracticeResource } from '@/types';
import { generateId, now } from '@/utils/id';

export const PRACTICE_SITES: PracticeResource[] = [
  { id: 'mdn', name: 'MDN Web Docs', url: 'https://developer.mozilla.org', category: 'documentation', difficulty: 'all', topics: ['html', 'css', 'javascript', 'web apis', 'dom'], description: 'The definitive reference for web technologies.', whyUseful: 'Official docs — the gold standard for HTML, CSS, and JS', isFree: true },
  { id: 'fcc', name: 'freeCodeCamp', url: 'https://www.freecodecamp.org', category: 'interactive', difficulty: 'beginner', topics: ['html', 'css', 'javascript', 'react', 'node', 'python', 'algorithms'], description: 'Free, project-based curriculum covering full-stack development.', whyUseful: 'Structured projects that build a portfolio', isFree: true },
  { id: 'leetcode', name: 'LeetCode', url: 'https://leetcode.com', category: 'challenge', difficulty: 'intermediate', topics: ['algorithms', 'data structures', 'javascript', 'python', 'sql', 'interview'], description: 'Practice coding interview questions and algorithms.', whyUseful: 'Essential for technical interviews', isFree: true },
  { id: 'sqlzoo', name: 'SQLZoo', url: 'https://sqlzoo.net', category: 'sql', difficulty: 'beginner', topics: ['sql', 'database', 'mysql', 'postgresql', 'queries'], description: 'Interactive SQL tutorial with live queries.', whyUseful: 'Learn SQL by doing — runs real queries in the browser', isFree: true },
  { id: 'cssgrid', name: 'CSS Grid Garden', url: 'https://cssgridgarden.com', category: 'frontend', difficulty: 'beginner', topics: ['css', 'grid', 'layout', 'frontend'], description: 'Learn CSS Grid by growing a garden game.', whyUseful: 'Makes CSS Grid click through visual play', isFree: true },
  { id: 'flexboxfroggy', name: 'Flexbox Froggy', url: 'https://flexboxfroggy.com', category: 'frontend', difficulty: 'beginner', topics: ['css', 'flexbox', 'layout', 'frontend'], description: 'Learn CSS Flexbox by helping frogs reach lily pads.', whyUseful: 'Most intuitive way to learn Flexbox', isFree: true },
  { id: 'nodejsorg', name: 'Node.js Docs', url: 'https://nodejs.org/docs', category: 'documentation', difficulty: 'intermediate', topics: ['node', 'nodejs', 'backend', 'javascript', 'server'], description: 'Official Node.js documentation and API reference.', whyUseful: 'Essential reference for any Node.js backend development', isFree: true },
  { id: 'reactdev', name: 'React Docs (react.dev)', url: 'https://react.dev', category: 'documentation', difficulty: 'intermediate', topics: ['react', 'jsx', 'hooks', 'components', 'frontend'], description: 'Official React documentation with interactive examples.', whyUseful: 'Best source for modern React patterns and hooks', isFree: true },
  { id: 'pgexercises', name: 'PostgreSQL Exercises', url: 'https://pgexercises.com', category: 'sql', difficulty: 'intermediate', topics: ['postgresql', 'sql', 'database', 'joins', 'aggregates'], description: 'Practice PostgreSQL queries with progressive exercises.', whyUseful: 'Best PostgreSQL-specific practice site', isFree: true },
  { id: 'githublearning', name: 'GitHub Learning Lab', url: 'https://github.com/apps/github-learning-lab', category: 'git', difficulty: 'beginner', topics: ['git', 'github', 'version control', 'pull requests', 'branches'], description: 'Learn Git and GitHub with hands-on projects.', whyUseful: 'Learn real-world Git workflows on actual repos', isFree: true },
  { id: 'visualgo', name: 'VisuAlgo', url: 'https://visualgo.net', category: 'algorithms', difficulty: 'intermediate', topics: ['algorithms', 'data structures', 'sorting', 'graphs', 'trees'], description: 'Visualize algorithms and data structures.', whyUseful: 'Makes abstract algorithms concrete and visual', isFree: true },
  { id: 'postman', name: 'Postman Learning', url: 'https://learning.postman.com', category: 'api', difficulty: 'beginner', topics: ['api', 'rest', 'http', 'postman', 'backend'], description: 'Learn API testing and development with Postman.', whyUseful: 'Industry-standard tool for API development and testing', isFree: true },
  { id: 'dockerdocs', name: 'Docker Docs — Getting Started', url: 'https://docs.docker.com/get-started/', category: 'devops', difficulty: 'intermediate', topics: ['docker', 'containers', 'devops', 'deployment'], description: 'Official Docker getting-started guide.', whyUseful: 'Docker is essential for modern deployment — start here', isFree: true },
  { id: 'regex101', name: 'Regex101', url: 'https://regex101.com', category: 'backend', difficulty: 'intermediate', topics: ['regex', 'regular expressions', 'javascript', 'python', 'text processing'], description: 'Build, test, and debug regular expressions interactively.', whyUseful: 'The best regex debugger — saves hours of guessing', isFree: true },
  { id: 'typescriptplayground', name: 'TypeScript Playground', url: 'https://www.typescriptlang.org/play', category: 'frontend', difficulty: 'intermediate', topics: ['typescript', 'types', 'javascript', 'frontend', 'backend'], description: 'Write and run TypeScript directly in the browser.', whyUseful: 'Instant TypeScript feedback without any setup', isFree: true },
];

export class ResourceService {
  async searchYouTube(query: string, maxResults: number = 6): Promise<VideoResource[]> {
    const settings = await settingsRepository.get();
    if (!settings || !settings.youtubeApiKey) {
      return [];
    }

    const apiKey = settings.youtubeApiKey;
    const fullQuery = `${query} tutorial programming`;
    const url = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=${maxResults}&q=${encodeURIComponent(fullQuery)}&key=${apiKey}`;

    try {
      const response = await fetch(url);
      if (!response.ok) {
        return [];
      }
      
      const data = await response.json();
      if (!data.items) return [];

      return data.items.map((item: any): VideoResource => ({
        id: generateId(),
        dayId: '', // placeholder, will be set by caller
        courseId: '', // placeholder, will be set by caller
        title: item.snippet.title,
        channelName: item.snippet.channelTitle,
        url: `https://www.youtube.com/watch?v=${item.id.videoId}`,
        thumbnailUrl: item.snippet.thumbnails?.medium?.url || null,
        durationSeconds: null,
        description: item.snippet.description,
        difficulty: 'intermediate', // Default assumption
        recommendationReason: `Found via search for "${query}"`,
        isFromAPI: true,
        searchQuery: query,
        cachedAt: now()
      }));
    } catch (e) {
      console.error('YouTube search failed', e);
      return [];
    }
  }

  getRelevantPracticeSites(topic: string, skills: string[]): PracticeResource[] {
    if (!topic && skills.length === 0) {
      return PRACTICE_SITES.slice(0, 6);
    }

    const searchTerms = [
      ...topic.toLowerCase().split(/\s+/),
      ...skills.map(s => s.toLowerCase())
    ].filter(t => t.length > 2);

    const scored = PRACTICE_SITES.map(site => {
      let score = 0;
      const siteTopics = site.topics.map(t => t.toLowerCase());
      
      for (const term of searchTerms) {
        if (siteTopics.includes(term)) {
          score += 5;
        } else if (siteTopics.some(t => t.includes(term) || term.includes(t))) {
          score += 2;
        }
      }
      
      return { site, score };
    });

    const matches = scored.filter(s => s.score > 0).sort((a, b) => b.score - a.score).map(s => s.site);

    if (matches.length === 0) {
      return PRACTICE_SITES.slice(0, 6);
    }

    return matches.slice(0, 6);
  }

  async getResourcesForDay(courseId: string, dayId: string): Promise<{ videos: VideoResource[]; practiceSites: PracticeResource[]; }> {
    const day = await studyDayRepository.getById(dayId);
    if (!day) throw new Error('StudyDay not found');

    let videos = await videoRepository.getCached(dayId, 24);

    if (videos.length === 0) {
      const fetched = await this.searchYouTube(day.topic);
      if (fetched.length > 0) {
        await videoRepository.deleteByDay(dayId);
        videos = [];
        for (const v of fetched) {
          const newVideo = { ...v, dayId, courseId, cachedAt: now() };
          await videoRepository.create(newVideo);
          videos.push(newVideo);
        }
      }
    }

    const practiceSites = this.getRelevantPracticeSites(day.topic, day.skills);

    return { videos, practiceSites };
  }
}

export const resourceService = new ResourceService();
