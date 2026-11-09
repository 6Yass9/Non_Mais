import { Course, Reservation, TrainingSession } from '../types';
import { mockCourses, mockProCourses } from './mockData';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

const KEY = 'non-mais-admin-courses';
const RESERVATIONS_KEY = 'non-mais-reservations';

const localAdmin = (): Course[] => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };
const localReservations = (): Reservation[] => { try { return JSON.parse(localStorage.getItem(RESERVATIONS_KEY) || '[]'); } catch { return []; } };

const mapCourse = (c:any, sessions:any[]=[]):Course => ({
  id:c.id, backendId:c.id, title:c.title, description:c.description||'', theme:c.theme||'', duration:c.duration||'',
  level:c.level||'', audience:c.audience||[], thumbnail:c.thumbnail||'', objectives:c.objectives||[],
  prerequisiteId:c.prerequisite_legacy_id||undefined, modules:c.modules||[], platform:c.platform,
  deliveryModes:c.delivery_modes||undefined, videoUrl:c.video_path||undefined,
  inPersonAddress:c.in_person_address||undefined, zoomLink:c.zoom_link||undefined,
  sessions:sessions.map((s:any)=>({id:s.id,backendId:s.id,date:s.session_date,time:String(s.session_time).slice(0,5),capacity:s.capacity,booked:s.booked||0}))
});


export async function uploadTrainingVideo(file:File):Promise<string>{
  if(isSupabaseConfigured&&supabase){
    const path=`${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g,'-')}`;
    const {error}=await supabase.storage.from('training').upload(path,file,{upsert:false,contentType:file.type});
    if(error)throw error; return path;
  }
  return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result));r.onerror=()=>reject(r.error);r.readAsDataURL(file)});
}
export async function getTrainingVideoUrl(path?:string){
  if(!path)return undefined;
  if(isSupabaseConfigured&&supabase&&!path.startsWith('data:')){
    const {data,error}=await supabase.storage.from('training').createSignedUrl(path,3600);
    if(error)throw error; return data.signedUrl;
  }
  return path;
}

export async function getAllCourses(): Promise<Course[]> {
  if (isSupabaseConfigured && supabase) {
    const {data,error}=await supabase.from('courses').select('*,training_sessions(*)').eq('platform','non-mais').order('created_at');
    if(!error && data?.length) return data.map((c:any)=>mapCourse(c,c.training_sessions||[]));
  }
  return [...mockCourses,...localAdmin().filter(c=>c.platform!=='pro')];
}
export async function getAllProCourses(): Promise<Course[]> {
  if (isSupabaseConfigured && supabase) {
    const {data,error}=await supabase.from('courses').select('*,training_sessions(*)').eq('platform','pro').order('created_at');
    if(!error && data?.length) return data.map((c:any)=>mapCourse(c,c.training_sessions||[]));
  }
  return [...mockProCourses,...localAdmin().filter(c=>c.platform==='pro')];
}
export async function addCourse(course: Course) {
  if (isSupabaseConfigured && supabase) {
    const {data,error}=await supabase.from('courses').insert({
      legacy_id:course.id,title:course.title,description:course.description,theme:course.theme,duration:course.duration,
      level:course.level,audience:course.audience,thumbnail:course.thumbnail,objectives:course.objectives||[],
      prerequisite_legacy_id:course.prerequisiteId,modules:course.modules||[],platform:course.platform||'non-mais',
      delivery_modes:course.deliveryModes||[],video_path:course.videoUrl,in_person_address:course.inPersonAddress,
      zoom_link:course.zoomLink
    }).select().single();
    if(error) throw error;
    if(course.sessions?.length) {
      const rows=course.sessions.map(s=>({course_id:data.id,legacy_id:s.id,session_date:s.date,session_time:s.time,capacity:s.capacity}));
      const {error:se}=await supabase.from('training_sessions').insert(rows); if(se) throw se;
    }
    return mapCourse(data,course.sessions||[]);
  }
  localStorage.setItem(KEY,JSON.stringify([...localAdmin(),course])); return course;
}

export async function getReservations(): Promise<Reservation[]> {
  if(isSupabaseConfigured&&supabase){
    const {data,error}=await supabase.from('reservations').select('*').eq('status','reserved').order('reserved_at',{ascending:false});
    if(!error&&data) return data.map((r:any)=>({id:r.id,userId:r.user_id,courseId:r.course_id,sessionId:r.session_id,reservedAt:r.reserved_at}));
  }
  return localReservations();
}
export async function getSessionBookingCount(courseId:string,sessionId:string):Promise<number>{
  if(isSupabaseConfigured&&supabase){
    const {count}=await supabase.from('reservations').select('*',{count:'exact',head:true}).eq('course_id',courseId).eq('session_id',sessionId).eq('status','reserved');
    return count||0;
  }
  return localReservations().filter(r=>r.courseId===courseId&&r.sessionId===sessionId).length;
}
export async function reserveSession(reservation:Reservation){
  if(isSupabaseConfigured&&supabase){
    // DB RPC is the source of truth and locks the session row to prevent overbooking.
    const {data,error}=await supabase.rpc('reserve_training_session',{p_course_id:reservation.courseId,p_session_id:reservation.sessionId});
    if(error){
      const msg=String(error.message||'');
      if(msg.includes('ALREADY_BOOKED')) return {ok:false,reason:'already-booked' as const};
      if(msg.includes('SESSION_FULL')) return {ok:false,reason:'full' as const};
      if(msg.includes('SESSION_NOT_FOUND')) return {ok:false,reason:'not-found' as const};
      throw error;
    }
    return {ok:true as const,data};
  }
  const existing=localReservations();
  if(existing.some(r=>r.userId===reservation.userId&&r.sessionId===reservation.sessionId))return {ok:false,reason:'already-booked' as const};
  const courses=[...mockProCourses,...localAdmin().filter(c=>c.platform==='pro')];
  const course=courses.find(c=>c.id===reservation.courseId); const session=course?.sessions?.find(s=>s.id===reservation.sessionId);
  if(!session)return {ok:false,reason:'not-found' as const};
  if(existing.filter(r=>r.courseId===reservation.courseId&&r.sessionId===reservation.sessionId).length>=session.capacity)return {ok:false,reason:'full' as const};
  localStorage.setItem(RESERVATIONS_KEY,JSON.stringify([...existing,reservation]));return {ok:true as const};
}

export async function getEnrollments(userId:string){
  if(isSupabaseConfigured&&supabase){
    const {data,error}=await supabase.from('enrollments').select('*').eq('user_id',userId).order('updated_at',{ascending:false});
    if(!error&&data)return data.map((e:any)=>({id:e.id,userId:e.user_id,courseId:e.course_id,status:e.status,progress:e.progress,certificateIssued:e.certificate_issued}));
  }
  return [];
}
export async function upsertEnrollment(userId:string,courseId:string,progress:number){
  if(isSupabaseConfigured&&supabase){
    const status=progress>=100?'completed':'in-progress';
    const {data,error}=await supabase.from('enrollments').upsert({user_id:userId,course_id:courseId,progress,status,certificate_issued:progress>=100},{onConflict:'user_id,course_id'}).select().single();
    if(error)throw error;return data;
  }
  return null;
}
