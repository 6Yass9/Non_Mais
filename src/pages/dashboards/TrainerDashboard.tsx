import React, { useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { getTrainerCourses, startTrainerAttendance, finishTrainerAttendance } from '../../data/trainers';
import { BookOpen, CalendarDays, GraduationCap, ShieldCheck, Clock3 } from 'lucide-react';

type Participant = { id: string; name: string };
type TrainerSession = { id: string; date: string; time: string; capacity: number; booked: number; participants?: Participant[]; attendance?: {id:string;started_at:string;ended_at?:string|null}|null };
type AssignedCourse = { id: string; title: string; description?: string; platform?: string; duration?: string; theme?: string; sessions?: TrainerSession[] };

export default function TrainerDashboard() {
  const { user } = useAuth();
  const [courses, setCourses] = useState<AssignedCourse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [attendanceBusy, setAttendanceBusy] = useState<string|null>(null);

  useEffect(() => {
    if (!user) return;
    getTrainerCourses(user.id)
      .then((items) => setCourses(items as AssignedCourse[]))
      .catch((e) => setError(e?.message || 'Impossible de charger vos formations.'))
      .finally(() => setLoading(false));
  }, [user]);

  const status = user?.trainerProfile?.status || 'pending';
  const sessionCount = courses.reduce((sum, course) => sum + (course.sessions?.length || 0), 0);
  const refresh = async () => { if(user) setCourses(await getTrainerCourses(user.id) as AssignedCourse[]); };
  const recordAttendance = async (session:TrainerSession) => { setAttendanceBusy(session.id); setError(''); try { if(session.attendance && !session.attendance.ended_at) await finishTrainerAttendance(session.attendance.id); else await startTrainerAttendance(session.id); await refresh(); } catch(e:any) { setError(e?.message || 'Impossible d’enregistrer la présence.'); } finally { setAttendanceBusy(null); } };
  const participantCount = courses.reduce((sum, course) => sum + (course.sessions || []).reduce((n, session) => n + (session.booked || 0), 0), 0);

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-8 rounded-3xl bg-gradient-to-br from-brand-navy via-[#123d78] to-[#0b1d3b] p-7 text-white md:p-10">
        <p className="text-xs font-bold uppercase tracking-[.22em] text-brand-accent">Non, Mais Pro · Espace formateur</p>
        <h1 className="mt-3 text-3xl font-black">Bonjour {user?.name}</h1>
        <p className="mt-2 max-w-2xl text-blue-100">Retrouvez ici les formations qui vous sont confiées, vos prochaines sessions et les informations nécessaires à leur animation.</p>
        <span className="mt-5 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-2 text-sm font-semibold"><ShieldCheck size={16}/>{status === 'verified' ? 'Profil vérifié' : status === 'suspended' ? 'Compte suspendu' : 'Profil en attente de validation'}</span>
      </div>

      {status === 'pending' && <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900"><b>Validation en cours.</b> L’équipe Non, Mais doit vérifier votre profil avant de vous attribuer des formations.</div>}
      {status === 'suspended' && <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-800">Votre compte formateur est suspendu. Contactez l’administration Non, Mais Pro.</div>}

      <div className="mb-7 grid gap-4 sm:grid-cols-3">
        <Stat icon={<BookOpen/>} value={courses.length} label="Formations attribuées"/>
        <Stat icon={<CalendarDays/>} value={sessionCount} label="Sessions attribuées"/>
        <Stat icon={<Clock3/>} value={participantCount} label="Réservations sur vos sessions"/>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-5 flex items-center gap-3"><GraduationCap className="text-brand-blue"/><div><h2 className="text-xl font-black text-brand-navy">Mes formations</h2><p className="text-sm text-slate-500">Seules les formations assignées par l’administration apparaissent ici.</p></div></div>
        {loading ? <p className="py-8 text-center text-slate-500">Chargement…</p> : error ? <p className="text-sm text-red-600">{error}</p> : courses.length ? (
          <div className="grid gap-4 md:grid-cols-2">
            {courses.map(course => (
              <article key={course.id} className="rounded-2xl border border-slate-200 p-5">
                <span className="rounded-full bg-brand-soft px-2.5 py-1 text-xs font-bold text-brand-blue">{course.platform === 'pro' ? 'Non, Mais Pro' : 'Non, Mais'}</span>
                <h3 className="mt-3 text-lg font-bold text-brand-navy">{course.title}</h3>
                <p className="mt-2 text-sm text-slate-600">{course.description || 'Aucune description.'}</p>
                <p className="mt-3 text-xs font-semibold text-slate-500">{course.theme || 'Formation'} · {course.duration || 'Durée à définir'}</p>
                {course.sessions?.length ? <div className="mt-4 border-t border-slate-100 pt-3">
                  <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">Sessions & participants</p>
                  {course.sessions.map(session => (
                    <div key={session.id} className="mb-3 rounded-xl bg-brand-cream p-3">
                      <div className="flex items-center justify-between gap-3 text-sm"><span className="font-medium text-slate-600">{session.date} · {session.time}</span><span className="font-bold text-brand-navy">{session.booked}/{session.capacity}</span></div>
                      <button disabled={attendanceBusy===session.id || status!=='verified'} onClick={()=>recordAttendance(session)} className="mt-3 rounded-lg bg-brand-navy px-3 py-2 text-xs font-bold text-white disabled:opacity-50">{attendanceBusy===session.id?'Enregistrement…':session.attendance&&!session.attendance.ended_at?'Terminer ma présence':'Démarrer ma présence'}</button>{session.attendance?.started_at&&<p className="mt-2 text-xs text-slate-500">Début : {new Date(session.attendance.started_at).toLocaleString('fr-FR')}{session.attendance.ended_at?` · Fin : ${new Date(session.attendance.ended_at).toLocaleString('fr-FR')}`:''}</p>}{session.participants?.length ? <ul className="mt-2 space-y-1 text-xs text-slate-500">{session.participants.map(participant => <li key={participant.id}>{participant.name}</li>)}</ul> : <p className="mt-2 text-xs text-slate-400">Aucun participant inscrit pour le moment.</p>}
                    </div>
                  ))}
                </div> : <p className="mt-4 text-xs text-slate-400">Aucune session planifiée.</p>}
              </article>
            ))}
          </div>
        ) : <div className="rounded-xl bg-brand-cream p-8 text-center"><BookOpen className="mx-auto mb-3 text-brand-blue"/><p className="font-bold text-brand-navy">Aucune formation attribuée pour le moment</p><p className="mt-1 text-sm text-slate-500">Une formation apparaîtra ici lorsque l’administration vous l’aura assignée.</p></div>}
      </section>
    </div>
  );
}

function Stat({ icon, value, label }: { icon: React.ReactNode; value: React.ReactNode; label: string }) {
  return <div className="rounded-2xl border border-slate-200 bg-white p-5"><div className="mb-3 text-brand-blue">{icon}</div><p className="text-2xl font-black text-brand-navy">{value}</p><p className="text-sm text-slate-500">{label}</p></div>;
}
