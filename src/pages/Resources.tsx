import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '@/stores/app.store';
import { todayService } from '@/services/today.service';
import { resourceService } from '@/services/resource.service';
import { settingsRepository } from '@/repositories/settings.repository';
import { videoRepository } from '@/repositories/video.repository';
import type { VideoResource, PracticeResource } from '@/types';
import { PlayCircle, AlertCircle, RefreshCw, BookOpen, Code2, Database, Globe, GitBranch, BarChart, Server, Palette } from 'lucide-react';

const categoryIcons: Record<string, React.ReactNode> = {
  documentation: <BookOpen size={16} />,
  interactive: <Code2 size={16} />,
  challenge: <Code2 size={16} />,
  sql: <Database size={16} />,
  frontend: <Palette size={16} />,
  backend: <Server size={16} />,
  git: <GitBranch size={16} />,
  algorithms: <BarChart size={16} />,
  api: <Globe size={16} />,
  security: <AlertCircle size={16} />,
  cloud: <Server size={16} />,
  devops: <GitBranch size={16} />
};

export default function Resources() {
  const navigate = useNavigate();
  const activeCourseId = useAppStore((state) => state.activeCourseId);
  const [loading, setLoading] = useState(true);
  const [dayTopic, setDayTopic] = useState('');
  const [dayTitle, setDayTitle] = useState('');
  const [videos, setVideos] = useState<VideoResource[]>([]);
  const [practiceSites, setPracticeSites] = useState<PracticeResource[]>([]);
  const [hasApiKey, setHasApiKey] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const loadResources = async (forceRefresh = false) => {
    if (!activeCourseId) {
      setLoading(false);
      return;
    }

    try {
      if (!forceRefresh) setLoading(true);
      else setRefreshing(true);

      const settings = await settingsRepository.get();
      setHasApiKey(!!settings?.youtubeApiKey);

      const today = await todayService.getTodayData(activeCourseId);
      if (today.day) {
        setDayTopic(today.day.topic);
        setDayTitle(today.day.title);
        
        if (forceRefresh) {
          // Manually clear cache before refetch
          await videoRepository.deleteByDay(today.day.id);
        }

        const res = await resourceService.getResourcesForDay(activeCourseId, today.day.id);
        setVideos(res.videos);
        setPracticeSites(res.practiceSites);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadResources();
  }, [activeCourseId]);

  if (!activeCourseId) {
    return (
      <div className="p-6 max-w-5xl mx-auto pb-20 text-center">
        <h1 className="text-2xl font-bold text-white mb-4">Resources</h1>
        <div className="border border-slate-800 rounded-xl p-8 text-center bg-slate-900">
          <BookOpen size={48} className="text-slate-600 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-slate-300 mb-2">No active course</h2>
          <p className="text-slate-500 mb-6">Import a curriculum to see personalized learning resources.</p>
          <button onClick={() => navigate('/curriculum')} className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors">Import Curriculum</button>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="p-6 max-w-5xl mx-auto pb-20">
        <h1 className="text-2xl font-bold text-white mb-2">Resources</h1>
        <div className="animate-pulse space-y-8">
          <div className="h-6 bg-slate-800 rounded w-1/4 mb-6"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1,2,3].map(i => (
              <div key={i} className="h-64 bg-slate-800 rounded-xl border border-slate-700"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!dayTopic) {
    return (
      <div className="p-6 max-w-5xl mx-auto pb-20 text-center">
        <h1 className="text-2xl font-bold text-white mb-4">Resources</h1>
        <div className="border border-slate-800 rounded-xl p-8 bg-slate-900">
          <p className="text-slate-500">You have completed all days! No new resources to show.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-5xl mx-auto pb-20">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white mb-2">Resources</h1>
        <p className="text-slate-400">Showing resources for: <span className="text-white font-medium">{dayTitle}</span></p>
      </div>

      <section className="mb-10">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold text-white flex items-center gap-2">
            🎬 YouTube Videos
          </h2>
          <button 
            onClick={() => loadResources(true)}
            disabled={refreshing}
            className="flex items-center gap-2 px-3 py-1.5 text-sm bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg transition-colors disabled:opacity-50"
          >
            <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
            Refresh
          </button>
        </div>

        {!hasApiKey ? (
          <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-6 flex flex-col md:flex-row gap-4 items-center justify-between">
            <div className="flex gap-3 items-start">
              <AlertCircle className="text-amber-500 flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="text-amber-500 font-medium mb-1">YouTube API Key Required</h3>
                <p className="text-amber-500/80 text-sm">Add a YouTube API key in Settings to enable automatic video recommendations for today's topic.</p>
              </div>
            </div>
            <button 
              onClick={() => navigate('/settings')}
              className="whitespace-nowrap px-4 py-2 bg-amber-500/20 hover:bg-amber-500/30 text-amber-500 rounded-lg transition-colors text-sm font-medium"
            >
              Go to Settings
            </button>
          </div>
        ) : videos.length === 0 ? (
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 text-center">
            <p className="text-slate-500">No videos found. Try refreshing or check your API key.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {videos.map(video => (
              <a 
                key={video.id} 
                href={video.url} 
                target="_blank" 
                rel="noreferrer"
                className="group flex flex-col bg-slate-900 border border-slate-800 rounded-xl overflow-hidden hover:border-blue-500/50 transition-colors"
              >
                <div className="relative aspect-video bg-slate-800">
                  {video.thumbnailUrl ? (
                    <img src={video.thumbnailUrl} alt={video.title} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-600">
                      <PlayCircle size={48} />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <PlayCircle size={48} className="text-white" />
                  </div>
                </div>
                <div className="p-4 flex-1 flex flex-col">
                  <h3 className="text-white font-medium line-clamp-2 mb-1 group-hover:text-blue-400 transition-colors" dangerouslySetInnerHTML={{ __html: video.title }} />
                  <p className="text-slate-400 text-sm mb-3 flex-1">{video.channelName}</p>
                  <div className="text-xs text-blue-400 font-medium flex items-center gap-1">
                    Watch on YouTube <span className="text-lg leading-none">→</span>
                  </div>
                </div>
              </a>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="text-xl font-semibold text-white mb-4">📚 Practice Sites</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {practiceSites.map(site => (
            <a 
              key={site.id}
              href={site.url}
              target="_blank"
              rel="noreferrer"
              className="bg-slate-900 border border-slate-800 rounded-xl p-5 hover:border-slate-600 transition-colors group flex flex-col"
            >
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div className="text-slate-400 group-hover:text-blue-400 transition-colors">
                    {categoryIcons[site.category] || <Globe size={16} />}
                  </div>
                  <h3 className="text-white font-medium group-hover:text-blue-400 transition-colors">{site.name}</h3>
                </div>
                <span className="text-xs px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 capitalize">
                  {site.difficulty}
                </span>
              </div>
              <p className="text-slate-400 text-sm mb-3 flex-1">{site.description}</p>
              <div className="bg-slate-950 rounded-lg p-3 mb-4">
                <p className="text-xs text-slate-500"><span className="text-slate-400 font-medium">Why useful:</span> {site.whyUseful}</p>
              </div>
              <div className="text-sm text-blue-400 font-medium flex items-center justify-between">
                <span>{site.isFree ? 'Free' : 'Freemium'}</span>
                <span>Open <span className="text-lg leading-none">→</span></span>
              </div>
            </a>
          ))}
        </div>
      </section>
    </div>
  );
}
