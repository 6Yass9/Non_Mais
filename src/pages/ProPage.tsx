import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight, CalendarDays, Clock, Monitor, PlayCircle, MapPin, Sparkles } from 'lucide-react';
import { getAllProCourses, getReservations } from '../data/catalog';

const modeLabel = { online: 'En ligne', video: 'Vidéo à la demande', 'in-person': 'En présentiel' };
const modeIcon = { online: Monitor, video: PlayCircle, 'in-person': MapPin };

export default function ProPage() {
  const [filter, setFilter] = useState<'all' | 'online' | 'video' | 'in-person'>('all');
  const reservations = getReservations();
  const courses = getAllProCourses().filter(c => filter === 'all' || c.deliveryModes?.includes(filter));
  return (
    <div className="min-h-screen bg-brand-cream text-slate-800">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/85 backdrop-blur-xl">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-3"><img src="/non-mais-logo.png" className="h-10 w-auto" /><span className="text-xl font-black text-brand-navy">Non, <span className="text-brand-accent">Mais</span> <span className="text-brand-blue">Pro</span></span></Link>
          <div className="flex items-center gap-3"><Link to="/login" className="rounded-full bg-brand-navy px-5 py-2.5 font-semibold text-white">Connexion</Link></div>
        </div>
      </header>
      <main>
        <section className="relative overflow-hidden bg-brand-navy py-24 text-white">
          <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-brand-blue/20 blur-3xl" />
          <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
            <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .65 }} className="max-w-3xl">
              <div className="mb-5 inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm"><Sparkles className="h-4 w-4 text-brand-accent" /> Coaching & formation</div>
              <h1 className="text-5xl font-black tracking-tight md:text-7xl">Non, <span className="text-brand-accent">Mais Pro.</span></h1>
              <p className="mt-6 max-w-2xl text-xl leading-relaxed text-slate-200">Une plateforme flexible pour apprendre, progresser et se faire accompagner — du stress management au time management, selon les besoins ajoutés par l'équipe.</p>
            </motion.div>
          </div>
        </section>
        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
          <div className="mb-10 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <div><p className="font-bold uppercase tracking-widest text-brand-blue">Catalogue Pro</p><h2 className="mt-2 text-3xl font-black text-brand-navy">Formations & coaching</h2></div>
            <div className="flex flex-wrap gap-2">{[['all','Tout'],['online','En ligne'],['video','Vidéo'],['in-person','Présentiel']].map(([value,label]) => <button key={value} onClick={() => setFilter(value as typeof filter)} className={`rounded-full px-4 py-2 text-sm font-semibold transition ${filter===value?'bg-brand-navy text-white':'bg-white text-slate-600 border border-slate-200 hover:border-brand-blue'}`}>{label}</button>)}</div>
          </div>
          <div className="grid gap-7 md:grid-cols-2 lg:grid-cols-3">
            {courses.map((course, i) => <motion.article key={course.id} initial={{ opacity: 0, y: 28 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-60px' }} transition={{ delay: i*.06, duration: .5 }} className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm hover:-translate-y-1 hover:shadow-xl transition">
              <img src={course.thumbnail} alt="" className="aspect-video w-full object-cover" />
              <div className="p-6"><span className="text-xs font-bold uppercase tracking-wider text-brand-blue">{course.theme}</span><h3 className="mt-2 text-xl font-black text-brand-navy">{course.title}</h3><p className="mt-3 text-sm leading-relaxed text-slate-600">{course.description}</p>
                <div className="mt-5 flex flex-wrap gap-2">{course.deliveryModes?.map(mode => { const Icon=modeIcon[mode]; return <span key={mode} className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-3 py-1.5 text-xs font-semibold text-brand-navy"><Icon className="h-3.5 w-3.5" />{modeLabel[mode]}</span> })}</div>
                {course.sessions?.length ? <div className="mt-4 rounded-xl bg-brand-soft p-3 text-xs font-semibold text-brand-navy"><CalendarDays className="mr-1 inline h-4 w-4"/> {course.sessions.length} créneau(x) disponible(s) · {course.sessions.reduce((sum,s)=>sum + Math.max(0,s.capacity - reservations.filter(r=>r.courseId===course.id&&r.sessionId===s.id).length),0)} place(s) restantes</div> : null}
                <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 text-sm text-slate-500"><span className="flex items-center gap-1"><Clock className="h-4 w-4" />{course.duration}</span><Link to={`/pro/session/${course.id}`} className="flex items-center gap-1 font-bold text-brand-blue">Voir <ArrowRight className="h-4 w-4" /></Link></div>
              </div>
            </motion.article>)}
          </div>
        </section>
        <section className="bg-white py-20"><div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-8 px-4 text-center md:flex-row md:text-left"><div><h2 className="text-3xl font-black text-brand-navy">Une formation qui n'existe pas encore ?</h2><p className="mt-3 text-slate-600">L'équipe Admin peut créer de nouveaux thèmes, formats et parcours.</p></div><Link to="/demo" className="inline-flex items-center gap-2 rounded-full bg-brand-blue px-6 py-3 font-bold text-white">Parler à l'équipe <ArrowRight className="h-5 w-5" /></Link></div></section>
      </main>
    </div>
  );
}
