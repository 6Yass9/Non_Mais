import React, { createContext, useContext, useEffect, useState, ReactNode, useCallback } from 'react';
import { ChildProfile, Role, User } from '../types';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

interface RegisterParentInput { firstName:string; lastName:string; email:string; phone:string; password:string; children:Omit<ChildProfile,'id'>[]; zone?:string; latitude?:number; longitude?:number; }
interface RegisterUserInput { firstName:string; lastName:string; email:string; phone:string; password:string; }
interface AuthContextType {
  user: User|null; loading:boolean;
  login: (email:string,password:string)=>Promise<User|null>;
  registerParent: (input:RegisterParentInput)=>Promise<User|null>;
  registerUser: (input:RegisterUserInput)=>Promise<User|null>;
  registerAVS: (input:RegisterUserInput)=>Promise<User|null>;
  registerTrainer: (input:RegisterUserInput & {specialty:string; bio:string; experienceYears:number; qualifications:string[]})=>Promise<User|null>;
  requestPasswordReset:(email:string)=>Promise<void>;
  updatePassword:(password:string)=>Promise<void>;
  logout: ()=>Promise<void>;
}
const AuthContext=createContext<AuthContextType|undefined>(undefined);
const requireBackend=()=>{if(!isSupabaseConfigured||!supabase)throw new Error('La plateforme n’est pas encore configurée. Veuillez réessayer plus tard.');return supabase;};
const mapProfile=(p:any,children:ChildProfile[]=[]):User=>({id:p.id,name:p.name||`${p.first_name||''} ${p.last_name||''}`.trim(),role:p.role,email:p.email,phone:p.phone,level:p.level,zone:p.zone,latitude:p.latitude,longitude:p.longitude,children});
const mapChild=(c:any):ChildProfile=>({id:c.id,firstName:c.first_name,lastName:c.last_name,birthDate:c.birth_date||'',school:c.school||'',grade:c.grade||'',supportNeeds:c.support_needs||'',needTypes:c.need_types||[],supportLevel:c.support_level,languages:c.languages||[],maxDistanceKm:c.max_distance_km,zone:c.zone,latitude:c.latitude,longitude:c.longitude});

export function AuthProvider({children}:{children:ReactNode}){
 const [user,setUser]=useState<User|null>(null);
 const [loading,setLoading]=useState(true);
 const hydrateUser=useCallback(async(userId:string):Promise<User|null>=>{
   const client=requireBackend();
   const {data:p,error}=await client.from('profiles').select('*').eq('id',userId).single();
   if(error)throw error;
   const {data:cs,error:childError}=p.role==='parent'?await client.from('children').select('*').eq('parent_id',userId):{data:[],error:null};
   if(childError)throw childError;
   const mapped=mapProfile(p,(cs||[]).map(mapChild));
   if(mapped.role==='trainer'){
     const {data:tp,error:trainerError}=await client.from('trainer_profiles').select('*').eq('user_id',userId).maybeSingle();
     if(trainerError)throw trainerError;
     if(tp)mapped.trainerProfile={id:tp.id,userId,specialty:tp.specialty,bio:tp.bio||'',experienceYears:tp.experience_years||0,qualifications:tp.qualifications||[],status:tp.status};
   }
   return mapped;
 },[]);

 useEffect(()=>{
   let mounted=true;
   const client=isSupabaseConfigured?supabase:null;
   if(!client){setLoading(false);return;}
   client.auth.getSession().then(async({data,error})=>{
     if(error)throw error;
     if(data.session){const hydrated=await hydrateUser(data.session.user.id);if(mounted)setUser(hydrated);}
   }).catch(()=>{if(mounted)setUser(null);}).finally(()=>{if(mounted)setLoading(false);});
   const {data:{subscription}}=client.auth.onAuthStateChange((event,session)=>{
     if(event==='SIGNED_OUT'||!session){if(mounted){setUser(null);setLoading(false);}return;}
     if(event==='SIGNED_IN'||event==='TOKEN_REFRESHED'||event==='USER_UPDATED'||event==='PASSWORD_RECOVERY'){
       // Defer profile reads until Supabase has released its auth event lock.
       Promise.resolve().then(()=>hydrateUser(session.user.id)).then(u=>{if(mounted)setUser(u);}).catch(()=>{if(mounted)setUser(null);}).finally(()=>{if(mounted)setLoading(false);});
     }
   });
   return()=>{mounted=false;subscription.unsubscribe();};
 },[hydrateUser]);

 const login=async(email:string,password:string)=>{
   const client=requireBackend();setLoading(true);
   try{const {data,error}=await client.auth.signInWithPassword({email:email.trim(),password});if(error)throw error;const hydrated=await hydrateUser(data.user.id);setUser(hydrated);return hydrated;}
   finally{setLoading(false);}
 };
 const createAccount=async(input:RegisterUserInput,role:Role)=>{
   const client=requireBackend();setLoading(true);
   try{
     const {data,error}=await client.auth.signUp({email:input.email.trim(),password:input.password,options:{data:{first_name:input.firstName.trim(),last_name:input.lastName.trim(),phone:input.phone,role}}});
     if(error)throw error;if(!data.user)throw new Error('Le compte n’a pas pu être créé.');
     // The database auth trigger creates the profile. Never trust a client-side role update.
     if(data.session){const hydrated=await hydrateUser(data.user.id);setUser(hydrated);return hydrated;}
     return null;
   }finally{setLoading(false);}
 };
 const registerParent=async(input:RegisterParentInput)=>{
   const client=requireBackend();setLoading(true);
   try{
     const {data,error}=await client.auth.signUp({email:input.email.trim(),password:input.password,options:{data:{first_name:input.firstName.trim(),last_name:input.lastName.trim(),phone:input.phone,role:'parent',zone:input.zone,children:input.children}}});
     if(error)throw error;if(!data.user)throw new Error('Le compte n’a pas pu être créé.');
     if(!data.session)return null;
     const hydrated=await hydrateUser(data.user.id);setUser(hydrated);return hydrated;
   }finally{setLoading(false);}
 };
 const registerAVS=(input:RegisterUserInput)=>createAccount(input,'avs');
 const registerUser=(input:RegisterUserInput)=>createAccount(input,'user');
 const registerTrainer=async(input:RegisterUserInput & {specialty:string; bio:string; experienceYears:number; qualifications:string[]})=>{
   const client=requireBackend();setLoading(true);
   try{
     const {data,error}=await client.auth.signUp({email:input.email.trim(),password:input.password,options:{data:{first_name:input.firstName.trim(),last_name:input.lastName.trim(),phone:input.phone,role:'trainer',trainer_specialty:input.specialty,trainer_bio:input.bio,trainer_experience_years:input.experienceYears,trainer_qualifications:input.qualifications}}});
     if(error)throw error;if(!data.user)throw new Error('Le compte n’a pas pu être créé.');
     if(data.session){const hydrated=await hydrateUser(data.user.id);setUser(hydrated);return hydrated;}
     return null;
   }finally{setLoading(false);}
 };
 const requestPasswordReset=async(email:string)=>{const client=requireBackend();const {error}=await client.auth.resetPasswordForEmail(email.trim(),{redirectTo:`${window.location.origin}/login?mode=recovery`});if(error)throw error;};
 const updatePassword=async(password:string)=>{const client=requireBackend();const {error}=await client.auth.updateUser({password});if(error)throw error;};
 const logout=async()=>{const client=requireBackend();const {error}=await client.auth.signOut();if(error)throw error;setUser(null);};
 return <AuthContext.Provider value={{user,loading,login,registerParent,registerUser,registerAVS,registerTrainer,requestPasswordReset,updatePassword,logout}}>{children}</AuthContext.Provider>;
}
export function useAuth(){const c=useContext(AuthContext);if(!c)throw new Error('useAuth must be used within an AuthProvider');return c;}
