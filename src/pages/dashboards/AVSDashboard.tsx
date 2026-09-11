import React from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { mockEnrollments, mockCourses } from '../../data/mockData';
import { ShieldCheck, Award, Lock, PlayCircle, Download, CheckCircle } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function AVSDashboard() {
  const { user } = useAuth();
  
  if (!user) return null;

  const userEnrollments = mockEnrollments.filter(e => e.userId === user.id);
  const completedCourses = userEnrollments.filter(e => e.status === 'completed');

  const levels = ['Starter', 'Certified', 'Expert', 'Premium'];
  const currentLevelIndex = levels.indexOf(user.level || 'Starter');

  return (
    <div className="max-w-5xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
        <div>
          <h1 className="text-3xl font-bold text-brand-navy mb-2">Espace AVS</h1>
          <p className="text-slate-600">Gérez votre parcours de professionnalisation.</p>
        </div>
        
        <div className="bg-brand-navy text-white px-6 py-4 rounded-2xl flex items-center gap-4">
          <div className="w-12 h-12 bg-white/10 rounded-full flex items-center justify-center">
            <ShieldCheck className="w-6 h-6 text-brand-accent" />
          </div>
          <div>
            <p className="text-sm opacity-80">Votre niveau actuel</p>
            <p className="text-xl font-bold text-brand-accent">{user.level}</p>
          </div>
        </div>
      </div>

      {/* Level progression */}
      <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm mb-12">
        <h2 className="text-lg font-bold text-brand-navy mb-6">Progression vers le niveau suivant</h2>
        <div className="relative">
          <div className="absolute top-1/2 left-0 w-full h-1 bg-slate-100 -translate-y-1/2 rounded-full"></div>
          <div 
            className="absolute top-1/2 left-0 h-1 bg-brand-blue -translate-y-1/2 rounded-full transition-all"
            style={{ width: `${(currentLevelIndex / (levels.length - 1)) * 100}%` }}
          ></div>
          
          <div className="relative flex justify-between">
            {levels.map((lvl, idx) => {
              const isAchieved = idx <= currentLevelIndex;
              const isCurrent = idx === currentLevelIndex;
              return (
                <div key={lvl} className="flex flex-col items-center gap-2">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center z-10 transition-colors ${
                    isAchieved ? 'bg-brand-blue text-white ring-4 ring-white' : 'bg-slate-100 text-slate-400 ring-4 ring-white'
                  }`}>
                    {isAchieved ? <CheckCircle className="w-5 h-5" /> : <Lock className="w-4 h-4" />}
                  </div>
                  <span className={`text-sm font-medium ${isCurrent ? 'text-brand-navy font-bold' : 'text-slate-500'}`}>{lvl}</span>
                </div>
              );
            })}
          </div>
        </div>
        <p className="text-sm text-slate-500 text-center mt-6">
          Complétez 2 formations de spécialisation pour atteindre le niveau {levels[Math.min(currentLevelIndex + 1, levels.length - 1)]}.
        </p>
      </div>

      <div className="grid lg:grid-cols-2 gap-8">
        <div>
          <h2 className="text-2xl font-bold text-brand-navy mb-6">Formations recommandées</h2>
          <div className="space-y-4">
            {mockCourses.filter(c => c.audience.includes('avs') && !completedCourses.some(e => e.courseId === c.id)).slice(0, 2).map(course => (
              <div key={course.id} className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex gap-4">
                <div className="w-24 h-24 rounded-xl overflow-hidden flex-shrink-0 bg-slate-100">
                  <img src={course.thumbnail} alt="" className="w-full h-full object-cover" />
                </div>
                <div className="flex-1">
                  <div className="text-xs font-bold text-brand-accent mb-1">{course.level}</div>
                  <h3 className="font-bold text-slate-800 mb-2 line-clamp-1">{course.title}</h3>
                  <Link to={`/dashboard/avs/course/${course.id}`} className="text-sm text-brand-blue font-medium flex items-center gap-1 hover:underline">
                    <PlayCircle className="w-4 h-4" /> Commencer
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div>
          <h2 className="text-2xl font-bold text-brand-navy mb-6">Mes Certificats</h2>
          <div className="space-y-4">
            {completedCourses.map(enrollment => {
              const course = mockCourses.find(c => c.id === enrollment.courseId);
              if (!course) return null;
              return (
                <div key={enrollment.id} className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-green-50 text-green-600 rounded-xl flex items-center justify-center">
                      <Award className="w-6 h-6" />
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-800">{course.title}</h4>
                      <p className="text-xs text-slate-500">Obtenu le 12/05/2026</p>
                    </div>
                  </div>
                  <button className="p-2 text-slate-400 hover:text-brand-blue bg-slate-50 hover:bg-blue-50 rounded-lg transition-colors" title="Télécharger">
                    <Download className="w-5 h-5" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

// CheckCircle is missing from import, adding it in the code above implicitly if possible, actually wait, I need to add it to lucide-react imports.
