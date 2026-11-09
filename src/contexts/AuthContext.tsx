import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { ChildProfile, Role, User } from '../types';
import { mockUsers } from '../data/mockData';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { saveLocalTrainer } from '../data/trainers';

interface RegisterParentInput { firstName:string; lastName:string; email:string; phone:string; password:string; children:Omit<ChildProfile,'id'>[]; zone?:string; latitude?:number; longitude?:number; }
interface RegisterUserInput { firstName:string; lastName:string; email:string; phone:string; password:string; }
interface AuthContextType {
  user: User|null; loading:boolean;
  login: (email:string,password:string, demoRole?:Role)=>Promise<User|null>;
  registerParent: (input:RegisterParentInput)=>Promise<User|null>;
  registerUser: (input:RegisterUserInput)=>Promise<User|null>;
  registerAVS: (input:RegisterUserInput)=>Promise<User|null>;
  registerTrainer: (input:RegisterUserInput & {specialty:string; bio:string; experienceYears:number; qualifications:string[]})=>Promise<User|null>;
  logout: ()=>Promise<void>;
}
const AuthContext=createContext<AuthContextType|undefined>(undefined);
const demoKey='non-mais-user';

const demoUser=(role:Role)=>mockUsers.find(u=>u.role===role)||null;
const mapProfile=(p:any,children:ChildProfile[]=[]):User=>({id:p.id,name:p.name||`${p.first_name||''} ${p.last_name||''}`.trim(),role:p.role,email:p.email,phone:p.phone,level:p.level,zone:p.zone,latitude:p.latitude,longitude:p.longitude,children});
const attachTrainerProfile=async(u:User):Promise<User>=>{if(u.role!=='trainer'||!isSupabaseConfigured||!supabase)return u;const {data}=await supabase.from('trainer_profiles').select('*').eq('user_id',u.id).maybeSingle();if(!data)return u;return {...u,trainerProfile:{id:data.id,userId:u.id,specialty:data.specialty,bio:data.bio||'',experienceYears:data.experience_years||0,qualifications:data.qualifications||[],status:data.status}};};

export function AuthProvider({children}:{children:ReactNode}){
 const [user,setUser]=useState<User|null>(()=>{try{const s=localStorage.getItem(demoKey);return s?JSON.parse(s):null}catch{return null}});
 const [loading,setLoading]=useState(false);
 useEffect(()=>{if(isSupabaseConfigured&&supabase){supabase.auth.getSession().then(async({data})=>{if(data.session){const {data:p}=await supabase!.from('profiles').select('*').eq('id',data.session.user.id).single(); if(p){const {data:cs}=await supabase!.from('children').select('*').eq('parent_id',p.id);const mapped=mapProfile(p,(cs||[]).map((c:any)=>({id:c.id,firstName:c.first_name,lastName:c.last_name,birthDate:c.birth_date||'',school:c.school||'',grade:c.grade||'',supportNeeds:c.support_needs||'',needTypes:c.need_types||[],supportLevel:c.support_level, languages:c.languages||[],maxDistanceKm:c.max_distance_km,zone:c.zone,latitude:c.latitude,longitude:c.longitude})));setUser(await attachTrainerProfile(mapped));}}}); const {data:sub}=supabase.auth.onAuthStateChange((_e,s)=>{if(!s)setUser(null)}); return()=>sub.subscription.unsubscribe();}},[]);
 useEffect(()=>{if(user)localStorage.setItem(demoKey,JSON.stringify(user));else localStorage.removeItem(demoKey)},[user]);

 const login=async(email:string,password:string,demoRole?:Role)=>{
   if(demoRole){const u=demoUser(demoRole);if(u){setUser(u);return u;}return null;}
   if(!isSupabaseConfigured||!supabase) throw new Error('Supabase n’est pas configuré. Utilisez le mode démonstration ou renseignez VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY.');
   setLoading(true); try{
     const {data,error}=await supabase.auth.signInWithPassword({email,password}); if(error)throw error;
     const {data:p,error:pe}=await supabase.from('profiles').select('*').eq('id',data.user.id).single(); if(pe)throw pe;
     const {data:cs}=await supabase.from('children').select('*').eq('parent_id',data.user.id);
     const u=mapProfile(p,(cs||[]).map((c:any)=>({id:c.id,firstName:c.first_name,lastName:c.last_name,birthDate:c.birth_date||'',school:c.school||'',grade:c.grade||'',supportNeeds:c.support_needs||'',needTypes:c.need_types||[],supportLevel:c.support_level,languages:c.languages||[],maxDistanceKm:c.max_distance_km,zone:c.zone,latitude:c.latitude,longitude:c.longitude})));
     const hydrated=await attachTrainerProfile(u);setUser(hydrated); return hydrated;
   } finally {setLoading(false)}
 };
 const registerParent=async(input:RegisterParentInput)=>{
   if(!isSupabaseConfigured||!supabase){const u:User={id:`parent-${Date.now()}`,name:`${input.firstName} ${input.lastName}`,role:'parent',email:input.email,phone:input.phone,zone:input.zone,latitude:input.latitude,longitude:input.longitude,children:input.children.map((c,i)=>({id:`child-${Date.now()}-${i}`,...c})),};setUser(u);return u;}
   setLoading(true);try{
     const {data,error}=await supabase.auth.signUp({email:input.email,password:input.password,options:{data:{first_name:input.firstName,last_name:input.lastName,phone:input.phone,role:'parent'}}}); if(error)throw error;
     if(!data.user)throw new Error('Le compte n’a pas pu être créé.');
     await supabase.from('profiles').upsert({id:data.user.id,email:input.email,first_name:input.firstName,last_name:input.lastName,name:`${input.firstName} ${input.lastName}`,phone:input.phone,role:'parent',zone:input.zone,latitude:input.latitude,longitude:input.longitude});
     const rows=input.children.map(c=>({parent_id:data.user!.id,first_name:c.firstName,last_name:c.lastName,birth_date:c.birthDate||null,school:c.school,grade:c.grade,support_needs:c.supportNeeds,need_types:c.needTypes||[],support_level:c.supportLevel,languages:c.languages||[],max_distance_km:c.maxDistanceKm,zone:c.zone,latitude:c.latitude,longitude:c.longitude}));
     if(rows.length){const {error:ce}=await supabase.from('children').insert(rows);if(ce)throw ce;}
     const u:User={id:data.user.id,name:`${input.firstName} ${input.lastName}`,role:'parent',email:input.email,phone:input.phone,zone:input.zone,latitude:input.latitude,longitude:input.longitude,children:input.children.map((c,i)=>({id:`pending-${i}`,...c}))};setUser(u);return u;
   }finally{setLoading(false)}
 };
 const registerUser=async(input:RegisterUserInput)=>{
   if(!isSupabaseConfigured||!supabase){const u:User={id:`user-${Date.now()}`,name:`${input.firstName} ${input.lastName}`,role:'user',email:input.email,phone:input.phone};setUser(u);return u;}
   setLoading(true);try{const {data,error}=await supabase.auth.signUp({email:input.email,password:input.password,options:{data:{first_name:input.firstName,last_name:input.lastName,phone:input.phone,role:'user'}}});if(error)throw error;if(!data.user)throw new Error('Le compte n’a pas pu être créé.');await supabase.from('profiles').upsert({id:data.user.id,email:input.email,first_name:input.firstName,last_name:input.lastName,name:`${input.firstName} ${input.lastName}`,phone:input.phone,role:'user'});const u:User={id:data.user.id,name:`${input.firstName} ${input.lastName}`,role:'user',email:input.email,phone:input.phone};setUser(u);return u;}finally{setLoading(false)}
 };
 const registerAVS=async(input:RegisterUserInput)=>{
   if(!isSupabaseConfigured||!supabase){const u:User={id:`avs-${Date.now()}`,name:`${input.firstName} ${input.lastName}`,role:'avs',email:input.email,phone:input.phone,level:'Starter'};setUser(u);return u;}
   setLoading(true);try{
     const {data,error}=await supabase.auth.signUp({email:input.email,password:input.password,options:{data:{first_name:input.firstName,last_name:input.lastName,phone:input.phone,role:'avs'}}});
     if(error)throw error;if(!data.user)throw new Error('Le compte n’a pas pu être créé.');
     await supabase.from('profiles').upsert({id:data.user.id,email:input.email,first_name:input.firstName,last_name:input.lastName,name:`${input.firstName} ${input.lastName}`,phone:input.phone,role:'avs',level:'Starter'});
     const u:User={id:data.user.id,name:`${input.firstName} ${input.lastName}`,role:'avs',email:input.email,phone:input.phone,level:'Starter'};setUser(u);return u;
   }finally{setLoading(false)}
 };

 const registerTrainer=async(input:RegisterUserInput & {specialty:string; bio:string; experienceYears:number; qualifications:string[]})=>{
   if(!isSupabaseConfigured||!supabase){const id=`trainer-${Date.now()}`;const u:User={id,name:`${input.firstName} ${input.lastName}`,role:'trainer',email:input.email,phone:input.phone,trainerProfile:{id:`trainer-profile-${Date.now()}`,userId:id,specialty:input.specialty,bio:input.bio,experienceYears:input.experienceYears,qualifications:input.qualifications,status:'pending'}};saveLocalTrainer({id,name:u.name,email:u.email,specialty:input.specialty,bio:input.bio,experienceYears:input.experienceYears,qualifications:input.qualifications,status:'pending'});setUser(u);return u;}
   setLoading(true);try{
     const {data,error}=await supabase.auth.signUp({email:input.email,password:input.password,options:{data:{first_name:input.firstName,last_name:input.lastName,phone:input.phone,role:'trainer'}}});
     if(error)throw error;if(!data.user)throw new Error('Le compte n’a pas pu être créé.');
     const {error:profileError}=await supabase.from('profiles').upsert({id:data.user.id,email:input.email,first_name:input.firstName,last_name:input.lastName,name:`${input.firstName} ${input.lastName}`,phone:input.phone,role:'trainer'});if(profileError)throw profileError;
     const {data:tp,error:trainerError}=await supabase.from('trainer_profiles').insert({user_id:data.user.id,specialty:input.specialty,bio:input.bio,experience_years:input.experienceYears,qualifications:input.qualifications,status:'pending'}).select().single();if(trainerError)throw trainerError;
     const u:User={id:data.user.id,name:`${input.firstName} ${input.lastName}`,role:'trainer',email:input.email,phone:input.phone,trainerProfile:{id:tp.id,userId:data.user.id,specialty:tp.specialty,bio:tp.bio,experienceYears:tp.experience_years,qualifications:tp.qualifications,status:tp.status}};setUser(u);return u;
   }finally{setLoading(false)}
 };
 const logout=async()=>{if(isSupabaseConfigured&&supabase)await supabase.auth.signOut();setUser(null)};
 return <AuthContext.Provider value={{user,loading,login,registerParent,registerUser,registerAVS,registerTrainer,logout}}>{children}</AuthContext.Provider>;
}
export function useAuth(){const c=useContext(AuthContext);if(!c)throw new Error('useAuth must be used within an AuthProvider');return c;}
