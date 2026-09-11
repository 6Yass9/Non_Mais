import React, { useMemo, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, CalendarDays, CheckCircle2, Clock, MapPin, Monitor, PlayCircle, Users, ExternalLink } from 'lucide-react';
import { getAllProCourses, getReservations, reserveSession } from '../data/catalog';
import { useAuth } from '../contexts/AuthContext';
import { DeliveryMode, TrainingSession } from '../types';

const modes = { online: ['En direct avec un coach', Monitor], video: ['Vidéo à la demande', PlayCircle], 'in-person': ['Session en présentiel', MapPin] } as const;
const fmt=(date:string,time:string)=>new Intl.DateTimeFormat('fr-FR',{dateStyle:'full',timeStyle:'short'}).format(new Date(`${date}T${time}`));

export default function ProSessionPage() {
  const { id }=useParams(); const navigate=useNavigate(); const {user}=useAuth();
  const course=getAllProCourses().find(c=>c.id===id);
  const [selectedMode,setSelectedMode]=useState<DeliveryMode>(course?.deliveryModes?.[0]||'online');
  const [selectedSession,setSelectedSession]=useState<string|undefined>(course?.sessions?.[0]?.id);
  const [message,setMessage]=useState('');
  const [refresh,setRefresh]=useState(0);
  const reservations=useMemo(()=>getReservations(),[refresh]);
  if(!course) return <div className="p-10">Formation introuvable.</div>;
  const liveSessions=(course.sessions||[]).filter(s=>new Date(`${s.date}T${s.time}`).getTime()>=Date.now());
  const selected=liveSessions.find(s=>s.id===selectedSession);
  const book=()=>{
    if(!user){navigate('/login');return;}
    if(selectedMode==='video'){setMessage('video');return;}
    if(!selected){setMessage('Choisissez un créneau disponible.');return;}
    const result=reserveSession({id:`res-${Date.now()}`,userId:user.id,courseId:course.id,sessionId:selected.id,reservedAt:new Date().toISOString()});
    if(result.ok){setMessage('success');setRefresh(x=>x+1);} else if(result.reason==='full')setMessage('full'); else if(result.reason==='already-booked')setMessage('already');
  };
  const count=(s:TrainingSession)=>reservations.filter(r=>r.courseId===course.id&&r.sessionId===s.id).length;
  return <div className="min-h-screen bg-brand-cream py-12"><div className="mx-auto max-w-4xl px-4 sm:px-6"><Link to="/pro" className="mb-8 inline-flex items-center gap-2 text-slate-500 hover:text-brand-navy"><ArrowLeft className="h-4 w-4"/>Retour à Non, Mais Pro</Link>
    <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl"><img src={course.thumbnail} className="h-64 w-full object-cover" alt=""/><div className="p-8 md:p-10">
      <p className="text-sm font-bold uppercase tracking-wider text-brand-blue">{course.theme}</p><h1 className="mt-2 text-4xl font-black text-brand-navy">{course.title}</h1><p className="mt-4 text-lg leading-relaxed text-slate-600">{course.description}</p>
      <div className="mt-7 flex flex-wrap items-center gap-5 text-sm text-slate-500"><span className="flex items-center gap-2"><Clock className="h-4 w-4"/>{course.duration}</span>{course.level&&<span>{course.level}</span>}</div>
      <h2 className="mt-10 text-xl font-black text-brand-navy">1. Choisissez votre format</h2><div className="mt-4 grid gap-3 md:grid-cols-3">{course.deliveryModes?.map(mode=>{const Icon=modes[mode][1];return <button key={mode} onClick={()=>{setSelectedMode(mode);setMessage('')}} className={`rounded-2xl border-2 p-4 text-left ${selectedMode===mode?'border-brand-blue bg-brand-soft':'border-slate-200'}`}><Icon className="mb-3 h-6 w-6 text-brand-blue"/><p className="font-bold text-brand-navy">{modes[mode][0]}</p></button>})}</div>
      {selectedMode==='video'&&<div className="mt-6 rounded-2xl bg-slate-50 p-5">{course.videoUrl?<video controls src={course.videoUrl} className="max-h-96 w-full rounded-xl bg-black"/>:<p className="text-slate-500">La vidéo sera disponible après publication par l'équipe.</p>}</div>}
      {selectedMode!=='video'&&<><h2 className="mt-10 text-xl font-black text-brand-navy">2. Choisissez un créneau</h2>{liveSessions.length===0?<div className="mt-4 rounded-2xl border border-dashed border-slate-300 p-6 text-center text-slate-500">Aucun créneau disponible pour le moment. Revenez bientôt.</div>:<div className="mt-4 space-y-3">{liveSessions.map(s=>{const booked=count(s);const remaining=Math.max(0,s.capacity-booked);const mine=reservations.some(r=>r.userId===user?.id&&r.sessionId===s.id);return <button key={s.id} disabled={remaining===0||mine} onClick={()=>setSelectedSession(s.id)} className={`w-full rounded-2xl border-2 p-4 text-left transition ${selectedSession===s.id?'border-brand-blue bg-brand-soft':'border-slate-200 bg-white'} ${remaining===0?'opacity-60':''}`}><div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between"><div><p className="font-bold text-brand-navy"><CalendarDays className="mr-2 inline h-4 w-4"/>{fmt(s.date,s.time)}</p><p className="mt-1 text-sm text-slate-500"><Clock className="mr-1 inline h-4 w-4"/>{s.time}</p></div><div className="text-sm font-bold">{mine?<span className="text-green-700">Déjà réservé</span>:remaining>0?<span className="text-brand-blue"><Users className="mr-1 inline h-4 w-4"/>{remaining} place(s) restante(s)</span>:<span className="text-red-500">Complet</span>}</div></div></button>})}</div>}</>}
      {selectedMode==='online'&&course.zoomLink&&<div className="mt-5 rounded-xl bg-brand-soft p-4 text-sm"><Monitor className="mr-2 inline h-4 w-4 text-brand-blue"/>Le lien Zoom est identique pour tous les créneaux de cette formation et sera accessible après réservation.</div>}
      {selectedMode==='in-person'&&course.inPersonAddress&&<div className="mt-5 rounded-xl bg-brand-soft p-4 text-sm"><MapPin className="mr-2 inline h-4 w-4 text-brand-blue"/>{course.inPersonAddress}</div>}
      {message&&<div className={`mt-6 rounded-2xl p-5 ${message==='success'?'bg-green-50 text-green-800':'bg-brand-soft text-brand-navy'}`}>{message==='success'?<><CheckCircle2 className="mb-2 h-6 w-6"/><p className="font-bold">Réservation confirmée.</p><p className="mt-1 text-sm">Votre place est réservée pour le créneau choisi.</p>{selectedMode==='online'&&course.zoomLink&&<a href={course.zoomLink} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-2 font-bold underline">Rejoindre Zoom <ExternalLink className="h-4 w-4"/></a>}</>:message==='full'?'Ce créneau est complet. Choisissez une autre date.':message==='already'?'Vous avez déjà réservé ce créneau.':message==='video'?'Cette formation est disponible en vidéo à la demande. Lancez la vidéo ci-dessus.':'Connectez-vous puis choisissez un créneau disponible.'}</div>}
      {selectedMode!=='video'&&<button onClick={book} className="mt-8 w-full rounded-2xl bg-brand-navy py-4 font-bold text-white hover:bg-brand-blue">{user?'Réserver cette session':'Se connecter pour réserver'}</button>}
    </div></div></div></div>;
}
