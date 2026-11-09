import { User } from '../types';
import { mockUsers } from './mockData';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

const TRAINERS_KEY = 'non-mais-trainers';
const ASSIGNMENTS_KEY = 'non-mais-trainer-assignments';

export type TrainerRecord = { id:string; name:string; email?:string; specialty:string; bio:string; experienceYears:number; qualifications:string[]; status:'pending'|'verified'|'suspended' };

function localTrainers(): TrainerRecord[] {
  try {
    const saved:TrainerRecord[] = JSON.parse(localStorage.getItem(TRAINERS_KEY) || '[]');
    const seeded = mockUsers.filter(u=>u.role==='trainer').map(u=>({id:u.id,name:u.name,email:u.email,specialty:u.trainerProfile?.specialty||'À préciser',bio:u.trainerProfile?.bio||'',experienceYears:u.trainerProfile?.experienceYears||0,qualifications:u.trainerProfile?.qualifications||[],status:u.trainerProfile?.status||'pending'} as TrainerRecord));
    return [...seeded,...saved.filter(x=>!seeded.some(s=>s.id===x.id))];
  } catch { return []; }
}

export async function getTrainers():Promise<TrainerRecord[]> {
  if(isSupabaseConfigured&&supabase){
    const {data,error}=await supabase.from('trainer_profiles').select('id,user_id,specialty,bio,experience_years,qualifications,status,profiles(name,email)').order('created_at',{ascending:false});
    if(!error&&data)return data.map((x:any)=>({id:x.user_id,name:x.profiles?.name||'Formateur',email:x.profiles?.email,specialty:x.specialty,bio:x.bio||'',experienceYears:x.experience_years||0,qualifications:x.qualifications||[],status:x.status}));
  }
  return localTrainers();
}

export function saveLocalTrainer(trainer:TrainerRecord){
  const all=localTrainers().filter(t=>!mockUsers.some(u=>u.id===t.id));
  localStorage.setItem(TRAINERS_KEY,JSON.stringify([...all.filter(t=>t.id!==trainer.id),trainer]));
}


export async function updateTrainerStatus(trainerId:string,status:TrainerRecord['status']){
  if(isSupabaseConfigured&&supabase){const {error}=await supabase.from('trainer_profiles').update({status,updated_at:new Date().toISOString()}).eq('user_id',trainerId);if(error)throw error;return;}
  const all=localTrainers().filter(t=>!mockUsers.some(u=>u.id===t.id));
  const target=localTrainers().find(t=>t.id===trainerId);if(!target)return;
  saveLocalTrainer({...target,status});
}

export async function assignTrainer(courseId:string,trainerId:string){
  if(isSupabaseConfigured&&supabase){
    const {error}=await supabase.from('trainer_course_assignments').upsert({course_id:courseId,trainer_id:trainerId,assigned_by:(await supabase.auth.getUser()).data.user?.id},{onConflict:'course_id,trainer_id'});
    if(error)throw error;return;
  }
  const all:Record<string,string[]> = JSON.parse(localStorage.getItem(ASSIGNMENTS_KEY)||'{}');
  all[courseId]=Array.from(new Set([...(all[courseId]||[]),trainerId]));
  localStorage.setItem(ASSIGNMENTS_KEY,JSON.stringify(all));
}

export async function getTrainerCourses(trainerId:string){
  if(isSupabaseConfigured&&supabase){
    const {data,error}=await supabase.from('trainer_course_assignments').select('course_id,courses(id,title,description,platform,duration,theme,training_sessions(id,session_date,session_time,capacity,reservations(user_id,status,profiles(name))))').eq('trainer_id',trainerId);
    if(error)throw error;return (data||[]).map((x:any)=>{const c=x.courses;if(!c)return null;return {...c,sessions:(c.training_sessions||[]).map((s:any)=>({id:s.id,date:s.session_date,time:String(s.session_time).slice(0,5),capacity:s.capacity,booked:s.reservations?.filter((r:any)=>r.status==='reserved').length||0,participants:(s.reservations||[]).filter((r:any)=>r.status==='reserved').map((r:any)=>({id:r.user_id,name:r.profiles?.name||'Participant'}))}))};}).filter(Boolean);
  }
  const all:Record<string,string[]> = JSON.parse(localStorage.getItem(ASSIGNMENTS_KEY)||'{}');
  const ids=Object.entries(all).filter(([,trainers])=>trainers.includes(trainerId)).map(([courseId])=>courseId);
  const {getAllCourses,getAllProCourses}=await import('./catalog');
  const courses=[...(await getAllCourses()),...(await getAllProCourses())];
  const assigned=courses.filter(c=>ids.includes(c.id));
  const {getReservations}=await import('./catalog');const {mockUsers}=await import('./mockData');const reservations=await getReservations();
  return assigned.map(c=>({...c,sessions:(c.sessions||[]).map(session=>({...session,participants:reservations.filter(r=>r.sessionId===session.id).map(r=>({id:r.userId,name:mockUsers.find(u=>u.id===r.userId)?.name||'Participant'}))}))}));
}
