import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { TrendingUp, Briefcase, Wifi, Award, RefreshCw } from 'lucide-react';
import { jobService } from '@/services/job.service';
import { useAppStore } from '@/stores/app.store';
import type { JobPosting, SkillFrequency, CareerGap } from '@/types';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';

interface JobStats {
  totalJobs: number;
  topSkills: SkillFrequency[];
  byWorkType: Record<string, number>;
  entryLevelCount: number;
  remoteCount: number;
}

const WORK_TYPE_COLORS: Record<string, string> = {
  remote: 'bg-green-500/10 text-green-400 border-green-500/20',
  hybrid: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  onsite: 'bg-slate-500/10 text-slate-400 border-slate-500/20',
  unknown: 'bg-slate-700 text-slate-400 border-slate-600',
};

const PRIORITY_COLORS: Record<string, string> = {
  high: 'bg-red-500/10 text-red-400 border-red-500/20',
  medium: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  low: 'bg-slate-700 text-slate-400 border-slate-600',
};

const Jobs = () => {
  const { activeCourseId } = useAppStore();
  const [stats, setStats] = useState<JobStats | null>(null);
  const [recentJobs, setRecentJobs] = useState<JobPosting[]>([]);
  const [gaps, setGaps] = useState<CareerGap[]>([]);
  const [loading, setLoading] = useState(true);
  const [analyzingGaps, setAnalyzingGaps] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      await jobService.seedJobData();
      const [s, jobs] = await Promise.all([
        jobService.getJobStats(),
        jobService.getRecentJobs(10),
      ]);
      setStats(s);
      setRecentJobs(jobs);
      if (activeCourseId) {
        const g = await jobService.analyzeCareerGaps(activeCourseId, 'default-user');
        setGaps(g);
      }
    } catch (err) {
      console.error('Failed to load job data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, [activeCourseId]);

  const handleRefreshGaps = async () => {
    if (!activeCourseId) return;
    setAnalyzingGaps(true);
    const g = await jobService.analyzeCareerGaps(activeCourseId, 'default-user');
    setGaps(g);
    setAnalyzingGaps(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  const topSkill = stats?.topSkills[0]?.skill ?? 'N/A';

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white">Job Market</h1>
        <p className="text-slate-400 text-sm mt-1">Sample job listings, to show how this page will work</p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Jobs Tracked', value: stats?.totalJobs ?? 0, icon: Briefcase, color: 'text-blue-400' },
          { label: 'Entry Level', value: stats?.entryLevelCount ?? 0, icon: Award, color: 'text-green-400' },
          { label: 'Remote', value: stats?.remoteCount ?? 0, icon: Wifi, color: 'text-purple-400' },
          { label: 'Top Skill', value: topSkill, icon: TrendingUp, color: 'text-amber-400' },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="bg-slate-900 border border-slate-800 rounded-xl p-4">
            <div className="flex items-center gap-2 mb-2">
              <Icon size={16} className={color} />
              <span className="text-xs text-slate-500">{label}</span>
            </div>
            <p className="text-2xl font-bold text-white truncate">{value}</p>
          </div>
        ))}
      </div>

      {/* Main content */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Skills chart */}
        <div className="lg:col-span-3 bg-slate-900 border border-slate-800 rounded-xl p-6">
          <h2 className="text-lg font-semibold text-white mb-4">Top Skills in Demand</h2>
          <div className="space-y-3">
            {stats?.topSkills.map(({ skill, percentage, count }) => (
              <div key={skill} className="flex items-center gap-3">
                <span className="text-sm text-slate-300 w-28 flex-shrink-0 capitalize">{skill}</span>
                <div className="flex-1 bg-slate-800 rounded-full h-2 overflow-hidden">
                  <div
                    className="h-full bg-blue-500 rounded-full transition-all"
                    style={{ width: `${percentage}%` }}
                  />
                </div>
                <span className="text-xs text-slate-500 w-16 text-right">{percentage}% ({count})</span>
              </div>
            ))}
          </div>
        </div>

        {/* Recent jobs */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-6">
          <h2 className="text-lg font-semibold text-white mb-4">Recent Listings</h2>
          <div className="space-y-3">
            {recentJobs.map(job => (
              <div key={job.id} className="border-b border-slate-800 pb-3 last:border-0 last:pb-0">
                <p className="text-sm font-medium text-white">{job.title}</p>
                <p className="text-xs text-slate-500">{job.company}</p>
                <div className="flex gap-2 mt-1">
                  <span className={`text-xs px-2 py-0.5 rounded-full border ${WORK_TYPE_COLORS[job.workType] ?? WORK_TYPE_COLORS.unknown}`}>
                    {job.workType}
                  </span>
                  {job.experienceYears === 0 && (
                    <span className="text-xs px-2 py-0.5 rounded-full border bg-green-500/10 text-green-400 border-green-500/20">Entry</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Career Gap Analysis */}
      {activeCourseId ? (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-semibold text-white">Career Gap Analysis</h2>
              <p className="text-xs text-slate-500 mt-0.5">Based on your curriculum vs. what employers want</p>
            </div>
            <button
              onClick={handleRefreshGaps}
              disabled={analyzingGaps}
              className="flex items-center gap-1.5 text-sm text-slate-400 hover:text-white border border-slate-700 hover:border-slate-600 rounded-lg px-3 py-1.5 transition-colors disabled:opacity-50"
            >
              <RefreshCw size={14} className={analyzingGaps ? 'animate-spin' : ''} />
              Refresh
            </button>
          </div>

          {gaps.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-green-400 font-medium text-lg">Great coverage!</p>
              <p className="text-slate-500 text-sm mt-1">Your curriculum aligns well with what employers want.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-xs text-slate-500 border-b border-slate-800">
                    <th className="text-left pb-2 font-medium">Skill</th>
                    <th className="text-left pb-2 font-medium">Job Demand</th>
                    <th className="text-left pb-2 font-medium">In Curriculum</th>
                    <th className="text-left pb-2 font-medium">Your Level</th>
                    <th className="text-left pb-2 font-medium">Priority</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {gaps.slice(0, 15).map(gap => (
                    <tr key={gap.id} className="py-2">
                      <td className="py-2 capitalize font-medium text-slate-200">{gap.skill}</td>
                      <td className="py-2">
                        <div className="flex items-center gap-2">
                          <div className="w-16 bg-slate-800 rounded-full h-1.5">
                            <div className="h-full bg-blue-500 rounded-full" style={{ width: `${gap.jobFrequencyPercent}%` }} />
                          </div>
                          <span className="text-xs text-slate-400">{gap.jobFrequencyPercent}%</span>
                        </div>
                      </td>
                      <td className="py-2">{gap.curriculumCovered ? '✅' : '❌'}</td>
                      <td className="py-2 text-slate-400 capitalize">{gap.userCurrentLevel ?? 'Not started'}</td>
                      <td className="py-2">
                        <span className={`text-xs px-2 py-0.5 rounded-full border capitalize ${PRIORITY_COLORS[gap.priority]}`}>
                          {gap.priority}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 text-center">
          <p className="text-slate-500 mb-4">Import a curriculum to see your personal career gap analysis.</p>
          <Link to="/curriculum" className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium">
            Import Curriculum
          </Link>
        </div>
      )}
    </div>
  );
};

export default Jobs;
