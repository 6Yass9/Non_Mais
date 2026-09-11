import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { getAllCourses } from '../../data/catalog';
import { ArrowLeft, PlayCircle, Award, Monitor, Video, MapPin } from 'lucide-react';

export default function CoursePlayer() {
  const { id }=useParams(); const {user}=useAuth(); const navigate=useNavigate();
  if(!user||!id)return null; const course=getAllCourses().find(c=>c.id===id); if(!course)return <div>Formation introuvable.</div>;
  return <div className="mx-auto max-w-5xl"><button onClick={()=>navigate(-1)} className="mb-8 flex items-center gap-2 text-slate-500 hover:text-brand-navy"><ArrowLeft className="h-4 w-4"/>Retour</button><div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm"><div className="aspect-video bg-brand-navy relative flex items-center justify-center"><img src={course.thumbnail} className="absolute inset-0 h-full w-full object-cover opacity-35" alt=""/><PlayCircle className="relative z-10 h-20 w-20 text-white/90"/></div><div className="p-8 md:p-10"><p className="text-sm font-bold uppercase tracking-wider text-brand-blue">{course.theme}</p><h1 className="mt-2 text-3xl font-black text-brand-navy">{course.title}</h1><p className="mt-4 text-lg text-slate-600">{course.description}</p>{course.deliveryModes&&<div className="mt-6 flex flex-wrap gap-2">{course.deliveryModes.map(m=><span key={m} className="rounded-full bg-brand-soft px-3 py-2 text-sm font-semibold text-brand-navy">{m==='online'?<Monitor className="mr-1 inline h-4 w-4"/>:m==='video'?<Video className="mr-1 inline h-4 w-4"/>:<MapPin className="mr-1 inline h-4 w-4"/>}{m==='online'?'En ligne':m==='video'?'Vidéo':'Présentiel'}</span>)}</div>}<div className="mt-10 rounded-2xl bg-brand-soft p-6"><Award className="mb-3 h-8 w-8 text-brand-blue"/><h2 className="text-xl font-bold text-brand-navy">Parcours de formation</h2><p className="mt-2 text-slate-600">Les modules, quiz et certificats seront gérés ici dans la version connectée.</p></div></div></div></div>;
}
