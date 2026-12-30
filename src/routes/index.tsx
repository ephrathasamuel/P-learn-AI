import { Routes, Route, Navigate } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import Dashboard from '@/pages/Dashboard';
import Today from '@/pages/Today';
import Curriculum from '@/pages/Curriculum';
import Quiz from '@/pages/Quiz';
import Calendar from '@/pages/Calendar';
import Resources from '@/pages/Resources';
import Projects from '@/pages/Projects';
import Jobs from '@/pages/Jobs';
import Skills from '@/pages/Skills';
import Tutor from '@/pages/Tutor';
import Notes from '@/pages/Notes';
import Progress from '@/pages/Progress';
import Settings from '@/pages/Settings';
import Onboarding from '@/pages/Onboarding';
import DailyLesson from '@/pages/DailyLesson';
import ClassProgress from '@/pages/ClassProgress';
import Cards from '@/pages/Cards';
import Maths from '@/pages/Maths';
import ExamPlan from '@/pages/ExamPlan';

export const AppRoutes = () => (
  <Routes>
    <Route path="/onboarding" element={<Onboarding />} />
    <Route element={<AppLayout />}>
      <Route path="/" element={<Dashboard />} />
      <Route path="/today" element={<Today />} />
      <Route path="/quiz/:dayId" element={<Quiz />} />
      <Route path="/curriculum" element={<Curriculum />} />
      <Route path="/curriculum/:courseId" element={<Curriculum />} />
      <Route path="/calendar" element={<Calendar />} />
      <Route path="/resources" element={<Resources />} />
      <Route path="/projects" element={<Projects />} />
      <Route path="/jobs" element={<Jobs />} />
      <Route path="/skills" element={<Skills />} />
      <Route path="/tutor" element={<Tutor />} />
      <Route path="/notes" element={<Notes />} />
      <Route path="/progress" element={<Progress />} />
      <Route path="/settings" element={<Settings />} />
      <Route path="/daily" element={<DailyLesson />} />
      <Route path="/class" element={<ClassProgress />} />
      <Route path="/cards" element={<Cards />} />
      <Route path="/maths" element={<Maths />} />
      <Route path="/plan" element={<ExamPlan />} />
    </Route>
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
);
