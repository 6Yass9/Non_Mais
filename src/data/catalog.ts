import { Course, Reservation, TrainingSession } from '../types';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

const backend = () => { if (!isSupabaseConfigured || !supabase) throw new Error('Le service de données n’est pas configuré.'); return supabase; };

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
  throw new Error('Le stockage des vidéos nécessite la configuration de Supabase.');
}
export async function getTrainingVideoUrl(path?:string){
  if(!path)return undefined;
  const client=backend();
  if(path.startsWith('data:')) throw new Error('Les vidéos locales ne sont pas prises en charge en production.');
  const {data,error}=await client.storage.from('training').createSignedUrl(path,3600);
  if(error)throw error; return data.signedUrl;
}

export async function getAllCourses(): Promise<Course[]> {
  {
    const client=backend();
    const {data,error}=await client.from('courses').select('*,training_sessions(*)').eq('platform','non-mais').order('created_at');
    if(error) throw error;
    return (data||[]).map((c:any)=>mapCourse(c,c.training_sessions||[]));
  }
}
export async function getAllProCourses(): Promise<Course[]> {
  {
    const client=backend();
    const {data,error}=await client.from('courses').select('*,training_sessions(*)').eq('platform','pro').order('created_at');
    if(error) throw error;
    return (data||[]).map((c:any)=>mapCourse(c,c.training_sessions||[]));
  }
}
export async function addCourse(course: Course) {
  {
    const client=backend();
    const {data,error}=await client.from('courses').insert({
      legacy_id:course.id,title:course.title,description:course.description,theme:course.theme,duration:course.duration,
      level:course.level,audience:course.audience,thumbnail:course.thumbnail,objectives:course.objectives||[],
      prerequisite_legacy_id:course.prerequisiteId,modules:course.modules||[],platform:course.platform||'non-mais',
      delivery_modes:course.deliveryModes||[],video_path:course.videoUrl,in_person_address:course.inPersonAddress,
      zoom_link:course.zoomLink
    }).select().single();
    if(error) throw error;
    if(course.sessions?.length) {
      const rows=course.sessions.map(s=>({course_id:data.id,legacy_id:s.id,session_date:s.date,session_time:s.time,capacity:s.capacity}));
      const {error:se}=await client.from('training_sessions').insert(rows); if(se) throw se;
    }
    return mapCourse(data,course.sessions||[]);
  }
}

export async function getReservations(): Promise<Reservation[]> {
  {
    const client=backend();
    const {data,error}=await client.from('reservations').select('*').eq('status','reserved').order('reserved_at',{ascending:false});
    if(error) throw error;
    return (data||[]).map((r:any)=>({id:r.id,userId:r.user_id,courseId:r.course_id,sessionId:r.session_id,reservedAt:r.reserved_at}));
  }
}
export async function getSessionBookingCount(courseId:string,sessionId:string):Promise<number>{
  const client=backend();
  const {count,error}=await client.from('reservations').select('*',{count:'exact',head:true}).eq('course_id',courseId).eq('session_id',sessionId).eq('status','reserved');
  if(error) throw error;
  return count||0;
}
export async function reserveSession(reservation:Reservation){
  {
    const client=backend();
    // Database RPC is the only supported path; it locks the session row to prevent overbooking.
    const {data,error}=await client.rpc('reserve_training_session',{p_course_id:reservation.courseId,p_session_id:reservation.sessionId});
    if(error){
      const msg=String(error.message||'');
      if(msg.includes('ALREADY_BOOKED')) return {ok:false,reason:'already-booked' as const};
      if(msg.includes('SESSION_FULL')) return {ok:false,reason:'full' as const};
      if(msg.includes('SESSION_NOT_FOUND')) return {ok:false,reason:'not-found' as const};
      throw error;
    }
    return {ok:true as const,data};
  }
}

export async function getEnrollments(userId:string){
  {
    const client=backend();
    const {data,error}=await client.from('enrollments').select('*').eq('user_id',userId).order('updated_at',{ascending:false});
    if(error) throw error;
    return (data||[]).map((e:any)=>({id:e.id,userId:e.user_id,courseId:e.course_id,status:e.status,progress:e.progress,certificateIssued:e.certificate_issued}));
  }
}
export async function upsertEnrollment(userId:string,courseId:string,progress:number){
  const client=backend();
  const {data,error}=await client.rpc('update_course_progress',{p_course_id:courseId,p_progress:progress});
  if(error)throw error;
  return data;
}

export async function cancelReservation(reservationId:string){
  const client=backend();
  const {data,error}=await client.rpc('cancel_training_reservation',{p_reservation_id:reservationId});
  if(error)throw error;
  return data;
}

export async function getSessionAvailability(courseId:string){
  const client=backend();
  const {data,error}=await client.rpc('get_session_availability',{p_course_id:courseId});
  if(error)throw error;
  return (data||[]) as {session_id:string;booked:number;capacity:number}[];
}
