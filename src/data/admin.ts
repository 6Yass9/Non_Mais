import { supabase,isSupabaseConfigured } from '../lib/supabase';
import { ChildProfile, Role } from '../types';
const backend=()=>{if(!isSupabaseConfigured||!supabase)throw new Error('Le tableau de bord administrateur nécessite une connexion au serveur.');return supabase;};
export interface AdminOverview {
  users:{id:string;name:string;email?:string;role:Role;level?:string}[];
  children:{parent:string;child:Pick<ChildProfile,'id'|'firstName'|'lastName'>}[];
  enrollments:{id:string;status:'in-progress'|'completed';progress:number;certificateIssued:boolean}[];
}
export async function getAdminOverview():Promise<AdminOverview>{
  const client=backend();
  const [profiles,children,enrollments]=await Promise.all([
    client.from('profiles').select('id,name,email,role,level').order('created_at',{ascending:false}),
    client.from('children').select('id,parent_id,first_name,last_name'),
    client.from('enrollments').select('id,status,progress,certificate_issued')
  ]);
  if(profiles.error)throw profiles.error;if(children.error)throw children.error;if(enrollments.error)throw enrollments.error;
  const names=new Map((profiles.data||[]).map((p:any)=>[p.id,p.name||'Utilisateur']));
  return {
    users:(profiles.data||[]).map((p:any)=>({id:p.id,name:p.name||'Utilisateur',email:p.email,role:p.role,level:p.level})),
    children:(children.data||[]).map((c:any)=>({parent:names.get(c.parent_id)||'Parent',child:{id:c.id,firstName:c.first_name,lastName:c.last_name}})),
    enrollments:(enrollments.data||[]).map((e:any)=>({id:e.id,status:e.status,progress:e.progress,certificateIssued:e.certificate_issued}))
  };
}
