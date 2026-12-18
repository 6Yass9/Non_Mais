import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { AVSConnection, AVSProfile, AVSReview, ChildProfile, CommunityComment, CommunityPost, Role } from '../types';

const mapAVSProfile=(a:any):AVSProfile=>({id:a.id,userId:a.user_id,displayName:a.display_name||'',bio:a.bio||'',zone:a.zone||'',latitude:a.latitude,longitude:a.longitude,specializations:a.specializations||[],experienceYears:a.experience_years||0,ageGroups:a.age_groups||[],languages:a.languages||[],availability:a.availability||'',certifications:a.certifications||[],verified:Boolean(a.verified)});



export const getAVSProfiles = async (): Promise<AVSProfile[]> => {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data, error } = await supabase.from('avs_profiles').select('*').eq('verified', true);
  if (error) throw error;
  return (data||[]).map(mapAVSProfile);
};


export const getAVSProfilesForAdmin = async ():Promise<AVSProfile[]>=>{
  if(!isSupabaseConfigured||!supabase)throw new Error('La validation des profils AVS nécessite une connexion au serveur.');
  const {data,error}=await supabase.from('avs_profiles').select('*').order('created_at',{ascending:false});
  if(error)throw error;
  return (data||[]).map(mapAVSProfile);
};
export const setAVSVerification = async(userId:string,verified:boolean)=>{
  if(!isSupabaseConfigured||!supabase)throw new Error('La validation des profils AVS nécessite une connexion au serveur.');
  const {error}=await supabase.from('avs_profiles').update({verified,updated_at:new Date().toISOString()}).eq('user_id',userId);
  if(error)throw error;
};

export const upsertAVSProfile = async (profile: AVSProfile) => {
  if (!isSupabaseConfigured || !supabase) throw new Error('La gestion des profils AVS nécessite une connexion au serveur.');
  const { data, error } = await supabase.from('avs_profiles').update({
    display_name:profile.displayName||'',bio:profile.bio,zone:profile.zone,latitude:profile.latitude,longitude:profile.longitude,
    specializations:profile.specializations,experience_years:profile.experienceYears,age_groups:profile.ageGroups,
    languages:profile.languages,availability:profile.availability,certifications:profile.certifications
  }).eq('user_id',profile.userId).select().single();
  if (error) throw error;
  return data as AVSProfile;
};

const haversineKm = (aLat?: number, aLng?: number, bLat?: number, bLng?: number) => {
  if ([aLat,aLng,bLat,bLng].some(v=>typeof v !== 'number')) return undefined;
  const R=6371, rad=(v:number)=>v*Math.PI/180;
  const dLat=rad((bLat as number)-(aLat as number)), dLng=rad((bLng as number)-(aLng as number));
  const x=Math.sin(dLat/2)**2+Math.cos(rad(aLat as number))*Math.cos(rad(bLat as number))*Math.sin(dLng/2)**2;
  return 2*R*Math.asin(Math.sqrt(x));
};

export const calculateMatch = (child:ChildProfile, avs:AVSProfile, settings:MatchingSettings={needs_weight:35,availability_weight:20,distance_weight:15,experience_weight:10,certification_weight:10,language_weight:5,reviews_weight:5,max_radius_km:25,verified_only:true,active_only:true}, rating=0) => {
  const weights=[settings.needs_weight,settings.availability_weight,settings.distance_weight,settings.experience_weight,settings.certification_weight,settings.language_weight,settings.reviews_weight];
  const total=weights.reduce((a,b)=>a+b,0)||100; const w=(x:number)=>x/total*100;
  let score=0; const reasons:string[]=[]; const needTypes=child.needTypes||[];
  const matches=needTypes.filter(n=>avs.specializations.includes(n));
  score+=w(needTypes.length?(matches.length/needTypes.length)*settings.needs_weight:settings.needs_weight*.5);
  if(matches.length) reasons.push(`${matches.length} spécialisation${matches.length>1?'s':''} adaptée${matches.length>1?'s':''} aux besoins`);
  const distance=haversineKm(child.latitude,child.longitude,avs.latitude,avs.longitude);
  if(distance!==undefined){const max=child.maxDistanceKm||settings.max_radius_km;score+=w(Math.max(0,1-Math.min(distance/max,1))*settings.distance_weight);if(distance<=max)reasons.push(`${distance.toFixed(1)} km de la zone indiquée`);}
  else if(child.zone&&avs.zone&&child.zone.toLowerCase()===avs.zone.toLowerCase()){score+=w(settings.distance_weight);reasons.push('Même zone géographique');}
  if(avs.availability) {score+=w(settings.availability_weight);reasons.push('Disponibilités renseignées');}
  score+=w(Math.min(settings.experience_weight,avs.experienceYears/5*settings.experience_weight)); if(avs.experienceYears>=2)reasons.push(`${avs.experienceYears} ans d'expérience`);
  if(avs.certifications?.length){score+=w(settings.certification_weight);reasons.push('Certifications renseignées');}
  if(child.languages?.length){const lang=child.languages.filter(l=>avs.languages.includes(l));if(lang.length){score+=w(Math.min(settings.language_weight,lang.length/Math.max(1,child.languages.length)*settings.language_weight));reasons.push('Langue(s) compatible(s)');}}
  if(rating>0){score+=w(Math.min(settings.reviews_weight,(rating/5)*settings.reviews_weight));reasons.push(`Avis vérifiés : ${rating.toFixed(1)}/5`);}
  return {score:Math.min(99,Math.round(score)),distance,reasons};
};

export const getMatchingSuggestions = async (child:ChildProfile):Promise<(AVSProfile & {matchScore:number;distance?:number;matchReasons:string[];rating:number})[]>=>{
  const [profiles,settings]=await Promise.all([getAVSProfiles(),getMatchingSettings()]);
  const scored=await Promise.all(profiles.map(async p=>{
    const reviews=await getReviews(p.userId); const rating=reviews.length?reviews.reduce((n,r)=>n+r.stars,0)/reviews.length:0;
    const m=calculateMatch(child,p,settings,rating); return {...p,matchScore:m.score,distance:m.distance,matchReasons:m.reasons,rating};
  }));
  return scored.sort((a,b)=>b.matchScore-a.matchScore);
};

export const getConnections = async (userId:string, role:Role):Promise<AVSConnection[]> => {
  if(isSupabaseConfigured && supabase){
    const col=role==='parent'?'parent_id':'avs_id';
    const {data,error}=await supabase.from('avs_connections').select('*').eq(col,userId).order('created_at',{ascending:false});
    if(error) throw error; return (data||[]).map((r:any)=>({id:r.id,parentId:r.parent_id,avsId:r.avs_id,childId:r.child_id,status:r.status,requestedAt:r.created_at,acceptedAt:r.accepted_at,startedAt:r.started_at,endedAt:r.ended_at,childName:r.child_name}));
  }
  return [];
};

export const requestConnection = async (parentId:string, avsId:string, childId:string):Promise<AVSConnection> => {
  const row={parent_id:parentId,avs_id:avsId,child_id:childId,status:'requested'};
  if(isSupabaseConfigured&&supabase){
    const {data,error}=await supabase.from('avs_connections').insert(row).select().single();
    if(!error&&data) return {id:data.id,parentId:data.parent_id,avsId:data.avs_id,childId:data.child_id,status:data.status,requestedAt:data.created_at};
    throw error;
  }
  throw new Error('Les mises en relation nécessitent une connexion au serveur.');
};

export const updateConnectionStatus = async (id:string,status:AVSConnection['status']) => {
  if(isSupabaseConfigured&&supabase){
    const patch:any={status}; if(status==='accepted'||status==='active') patch.accepted_at=new Date().toISOString(); if(status==='active') patch.started_at=new Date().toISOString(); if(status==='ended') patch.ended_at=new Date().toISOString();
    const {error}=await supabase.from('avs_connections').update(patch).eq('id',id); if(error) throw error; return;
  }
  throw new Error('La mise à jour des relations nécessite une connexion au serveur.');
};

export const getPosts = async ():Promise<CommunityPost[]> => {
  if(isSupabaseConfigured&&supabase){
    const {data,error}=await supabase.from('community_posts').select('*').order('created_at',{ascending:false});
    if(error) throw error; return (data||[]).map((p:any)=>({id:p.id,authorId:p.author_id,authorName:p.author_name,authorRole:p.author_role, title:p.title,content:p.content,category:p.category,pinned:p.pinned,createdAt:p.created_at}));
  }
  return [];
};

export const createPost = async (post:Omit<CommunityPost,'id'|'createdAt'|'pinned'>) => {
  if(isSupabaseConfigured&&supabase){
    const {data,error}=await supabase.from('community_posts').insert({author_id:post.authorId,author_name:post.authorName,author_role:post.authorRole,title:post.title,content:post.content,category:post.category}).select().single();
    if(error) throw error; return data;
  }
  throw new Error('La publication nécessite une connexion au serveur.');
};


export const updatePost=async(id:string,patch:Partial<Pick<CommunityPost,'title'|'content'|'category'|'pinned'>>)=>{
  if(isSupabaseConfigured&&supabase){const {error}=await supabase.from('community_posts').update(patch).eq('id',id);if(error)throw error;return;}
  throw new Error('La modification des publications nécessite une connexion au serveur.');
};

export const deletePost = async (id:string) => {
  if(isSupabaseConfigured&&supabase){const {error}=await supabase.from('community_posts').delete().eq('id',id);if(error)throw error;return;}
  throw new Error('La suppression des publications nécessite une connexion au serveur.');
};

export const getReviews = async (avsId:string):Promise<AVSReview[]> => {
  if(isSupabaseConfigured&&supabase){const {data,error}=await supabase.from('avs_reviews').select('*').eq('avs_id',avsId).order('created_at',{ascending:false});if(error) throw error; return (data||[]).map((r:any)=>({id:r.id,connectionId:r.connection_id,parentId:r.parent_id,avsId:r.avs_id,stars:r.stars,comment:r.comment,createdAt:r.created_at,verified:r.verified,parentName:r.parent_name}));}
  return [];
};

export const submitReview = async (review:Omit<AVSReview,'id'|'createdAt'|'verified'>) => {
  if(isSupabaseConfigured&&supabase){const {data,error}=await supabase.from('avs_reviews').insert({connection_id:review.connectionId,parent_id:review.parentId,avs_id:review.avsId,stars:review.stars,comment:review.comment,parent_name:review.parentName,verified:true}).select().single();if(error)throw error;return data;}
  throw new Error('La publication d’un avis nécessite une connexion au serveur.');
};

export const reviewEligible = (connection:AVSConnection) => {
  if(connection.status!=='active') return false;
  const start=connection.startedAt?new Date(connection.startedAt).getTime():0;
  return start>0 && Date.now()-start>=7*24*60*60*1000;
};

export const getComments = async (postId:string):Promise<CommunityComment[]> => {
  if(isSupabaseConfigured&&supabase){const {data,error}=await supabase.from('community_comments').select('*').eq('post_id',postId).order('created_at');if(error) throw error; return (data||[]).map((c:any)=>({id:c.id,postId:c.post_id,authorId:c.author_id,authorName:c.author_name,authorRole:c.author_role,content:c.content,createdAt:c.created_at}));}
  return [];
};
export const createComment = async (comment:Omit<CommunityComment,'id'|'createdAt'>) => {
  if(isSupabaseConfigured&&supabase){const {data,error}=await supabase.from('community_comments').insert({post_id:comment.postId,author_id:comment.authorId,author_name:comment.authorName,author_role:comment.authorRole,content:comment.content}).select().single();if(error)throw error;return data;}
  throw new Error('La publication d’un commentaire nécessite une connexion au serveur.');
};
export const toggleReaction = async (postId:string,userId:string):Promise<boolean> => {
  if(isSupabaseConfigured&&supabase){const {data:existing}=await supabase.from('community_reactions').select('id').eq('post_id',postId).eq('user_id',userId).maybeSingle();if(existing){await supabase.from('community_reactions').delete().eq('id',existing.id);return false;}const {error}=await supabase.from('community_reactions').insert({post_id:postId,user_id:userId});if(error)throw error;return true;}
  throw new Error('Les réactions nécessitent une connexion au serveur.');
};
export const getReactionCount = async (postId:string) => {
  if(isSupabaseConfigured&&supabase){const {count,error}=await supabase.from('community_reactions').select('*',{count:'exact',head:true}).eq('post_id',postId);if(error)throw error;return count||0;}
  return 0;
};

export interface MatchingSettings {
  needs_weight:number; availability_weight:number; distance_weight:number; experience_weight:number;
  certification_weight:number; language_weight:number; reviews_weight:number; max_radius_km:number;
  verified_only:boolean; active_only:boolean;
}
export const getMatchingSettings=async():Promise<MatchingSettings>=>{
  const fallback={needs_weight:35,availability_weight:20,distance_weight:15,experience_weight:10,certification_weight:10,language_weight:5,reviews_weight:5,max_radius_km:25,verified_only:true,active_only:true};
  if(isSupabaseConfigured&&supabase){const {data,error}=await supabase.from('matching_settings').select('*').eq('id',true).single();if(error)throw error;if(data)return data as MatchingSettings;}
  return fallback;
};
export const updateMatchingSettings=async(settings:Partial<MatchingSettings>)=>{
  if(isSupabaseConfigured&&supabase){const {data,error}=await supabase.from('matching_settings').update({...settings,updated_at:new Date().toISOString()}).eq('id',true).select().single();if(error)throw error;return data as MatchingSettings;}
  throw new Error('La configuration des critères nécessite une connexion au serveur.');
};
export interface NotificationItem {id:string;type:string;title:string;message:string;link?:string;readAt?:string;createdAt:string;}
export const getNotifications=async(userId:string):Promise<NotificationItem[]>=>{
  if(isSupabaseConfigured&&supabase){const {data,error}=await supabase.from('notifications').select('*').eq('user_id',userId).order('created_at',{ascending:false}).limit(30);if(error) throw error; return (data||[]).map((n:any)=>({id:n.id,type:n.type,title:n.title,message:n.message,link:n.link||undefined,readAt:n.read_at||undefined,createdAt:n.created_at}));}
  return [];
};
export const markNotificationRead=async(id:string)=>{
  if(!isSupabaseConfigured||!supabase)throw new Error('Les notifications nécessitent une connexion au serveur.');
  const {error}=await supabase.from('notifications').update({read_at:new Date().toISOString()}).eq('id',id);if(error)throw error;
};
