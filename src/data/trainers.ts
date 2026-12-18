import { isSupabaseConfigured, supabase } from '../lib/supabase';

export type TrainerRecord = { id:string; name:string; email?:string; specialty:string; bio:string; experienceYears:number; qualifications:string[]; status:'pending'|'verified'|'suspended' };
const backend=()=>{if(!isSupabaseConfigured||!supabase)throw new Error('La gestion des formateurs nécessite une connexion au serveur.');return supabase;};

export async function getTrainers():Promise<TrainerRecord[]> {
  const client=backend();
  const {data,error}=await client.from('trainer_profiles').select('id,user_id,specialty,bio,experience_years,qualifications,status,profiles(name,email)').order('created_at',{ascending:false});
  if(error)throw error;
  return (data||[]).map((x:any)=>({id:x.user_id,name:x.profiles?.name||'Formateur',email:x.profiles?.email,specialty:x.specialty,bio:x.bio||'',experienceYears:x.experience_years||0,qualifications:x.qualifications||[],status:x.status}));
}

export async function updateTrainerStatus(trainerId:string,status:TrainerRecord['status']){
  const client=backend();
  const {error}=await client.from('trainer_profiles').update({status,updated_at:new Date().toISOString()}).eq('user_id',trainerId);
  if(error)throw error;
}

export async function assignTrainer(courseId:string,trainerId:string){
  const client=backend();
  const {data:{user}}=await client.auth.getUser();
  if(!user)throw new Error('Connexion requise.');
  const {error}=await client.from('trainer_course_assignments').upsert({course_id:courseId,trainer_id:trainerId,assigned_by:user.id},{onConflict:'course_id,trainer_id'});
  if(error)throw error;
}

export async function getTrainerCourses(trainerId:string){
  const client=backend();
  const {data,error}=await client.from('trainer_course_assignments').select('course_id,courses(id,title,description,platform,duration,theme,training_sessions(id,session_date,session_time,capacity,reservations(user_id,status,profiles(name)),trainer_attendance(id,trainer_id,started_at,ended_at)) )').eq('trainer_id',trainerId);
  if(error)throw error;
  return (data||[]).map((x:any)=>{const c=x.courses;if(!c)return null;return {...c,sessions:(c.training_sessions||[]).map((s:any)=>({id:s.id,date:s.session_date,time:String(s.session_time).slice(0,5),capacity:s.capacity,booked:s.reservations?.filter((r:any)=>r.status==='reserved').length||0,participants:(s.reservations||[]).filter((r:any)=>r.status==='reserved').map((r:any)=>({id:r.user_id,name:r.profiles?.name||'Participant'})),attendance:(s.trainer_attendance||[]).find((a:any)=>a.trainer_id===trainerId)||null}))};}).filter(Boolean);
}

export async function startTrainerAttendance(sessionId:string){
  const client=backend();
  const {data,error}=await client.rpc('start_trainer_attendance',{p_session_id:sessionId});
  if(error)throw error;
  return data;
}
export async function finishTrainerAttendance(attendanceId:string){
  const client=backend();
  const {data,error}=await client.rpc('finish_trainer_attendance',{p_attendance_id:attendanceId});
  if(error)throw error;
  return data;
}
