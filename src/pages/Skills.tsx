import { useEffect, useState } from 'react';
import { useAppStore } from '@/stores/app.store';
import { skillRepository } from '@/repositories/skill.repository';
import type { Skill, SkillStatus } from '@/types';

export function Skills() {
  const activeCourseId = useAppStore((state) => state.activeCourseId);
  const [skills, setSkills] = useState<Skill[]>([]);
  const [loading, setLoading] = useState(true);

  const loadSkills = async () => {
    if (!activeCourseId) {
      setLoading(false);
      return;
    }
    try {
      const data = await skillRepository.getByCourse(activeCourseId);
      setSkills(data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSkills();
  }, [activeCourseId]);

  const handleCycleStatus = async (skill: Skill) => {
    const cycle: Record<SkillStatus, SkillStatus> = {
      introduced: 'learning',
      learning: 'practiced',
      practiced: 'used_in_project',
      used_in_project: 'strong',
      strong: 'needs_review',
      needs_review: 'learning'
    };
    
    const nextStatus = cycle[skill.status];
    
    // Calculate new proficiency percent
    let newProficiency = skill.proficiencyPercent;
    switch(nextStatus) {
      case 'introduced': newProficiency = 10; break;
      case 'learning': newProficiency = 30; break;
      case 'practiced': newProficiency = 60; break;
      case 'used_in_project': newProficiency = 80; break;
      case 'strong': newProficiency = 100; break;
      case 'needs_review': newProficiency = 40; break;
    }

    try {
      await skillRepository.update(skill.id, { 
        status: nextStatus,
        proficiencyPercent: newProficiency 
      });
      // Optimistic update
      setSkills(skills.map(s => s.id === skill.id ? { ...s, status: nextStatus, proficiencyPercent: newProficiency } : s));
    } catch (e) {
      console.error(e);
    }
  };

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-600 border-t-blue-500"></div>
      </div>
    );
  }

  if (!activeCourseId || skills.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center p-8">
        <div className="w-16 h-16 bg-slate-800 rounded-full flex items-center justify-center mb-4 text-3xl">🛠️</div>
        <h2 className="text-2xl font-bold mb-2">No Skills Found</h2>
        <p className="text-slate-400 max-w-md">Skills will appear here after importing your curriculum or taking lessons.</p>
      </div>
    );
  }

  const grouped = skills.reduce((acc, skill) => {
    if (!acc[skill.category]) acc[skill.category] = [];
    acc[skill.category].push(skill);
    return acc;
  }, {} as Record<string, Skill[]>);

  const statusColors: Record<SkillStatus, { bg: string, text: string, bar: string }> = {
    introduced: { bg: 'bg-slate-700', text: 'text-slate-300', bar: 'bg-slate-500' },
    learning: { bg: 'bg-amber-900/50', text: 'text-amber-400', bar: 'bg-amber-500' },
    practiced: { bg: 'bg-blue-900/50', text: 'text-blue-400', bar: 'bg-blue-500' },
    used_in_project: { bg: 'bg-indigo-900/50', text: 'text-indigo-400', bar: 'bg-indigo-500' },
    strong: { bg: 'bg-green-900/50', text: 'text-green-400', bar: 'bg-green-500' },
    needs_review: { bg: 'bg-red-900/50', text: 'text-red-400', bar: 'bg-red-500' },
  };

  return (
    <div className="flex h-full flex-col gap-6 p-6 overflow-y-auto">
      <header className="rounded-lg bg-slate-800 p-6 shadow-sm border border-slate-700">
        <h1 className="text-2xl font-bold text-white mb-2">Skills Tracker</h1>
        <p className="text-slate-400">Track your proficiency across all technologies in this course. Click a status badge to update it.</p>
      </header>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {Object.entries(grouped).map(([category, catSkills]) => (
          <div key={category} className="rounded-lg bg-slate-800 p-6 shadow-sm border border-slate-700">
            <h2 className="text-lg font-semibold text-white mb-4 capitalize">{category}</h2>
            <div className="space-y-4">
              {catSkills.sort((a, b) => b.proficiencyPercent - a.proficiencyPercent).map(skill => {
                const colors = statusColors[skill.status];
                return (
                  <div key={skill.id} className="flex flex-col gap-2 p-3 rounded bg-slate-900/50 border border-slate-700/50">
                    <div className="flex justify-between items-center">
                      <span className="font-medium text-slate-200">{skill.name}</span>
                      <button 
                        onClick={() => handleCycleStatus(skill)}
                        className={`text-xs px-2 py-1 rounded-full border border-transparent hover:border-current cursor-pointer transition-colors ${colors.bg} ${colors.text}`}
                      >
                        {skill.status.replace(/_/g, ' ')}
                      </button>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                      <div 
                        className={`h-full ${colors.bar} transition-all duration-300`} 
                        style={{ width: `${skill.proficiencyPercent}%` }} 
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default Skills;
