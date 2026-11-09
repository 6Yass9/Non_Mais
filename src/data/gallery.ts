import { GalleryItem } from '../types';
import { supabase,isSupabaseConfigured } from '../lib/supabase';
const KEY='non-mais-gallery';
const local=():GalleryItem[]=>{try{return JSON.parse(localStorage.getItem(KEY)||'[]')}catch{return []}};

export async function getGallery():Promise<GalleryItem[]>{
  if(isSupabaseConfigured&&supabase){
    const {data,error}=await supabase.from('gallery_items').select('*').order('created_at',{ascending:false});
    if(!error&&data)return data.map((x:any)=>({id:x.id,type:x.type,url:x.public_url||supabase.storage.from('gallery').getPublicUrl(x.path).data.publicUrl,name:x.name}));
  }
  return local();
}
export async function addGalleryFile(file:File,type:'image'|'video'){
  if(isSupabaseConfigured&&supabase){
    const safe=file.name.replace(/[^a-zA-Z0-9._-]/g,'-');
    const path=`${crypto.randomUUID()}-${safe}`;
    const {error:uploadError}=await supabase.storage.from('gallery').upload(path,file,{upsert:false,contentType:file.type});
    if(uploadError)throw uploadError;
    const {data:pub}=supabase.storage.from('gallery').getPublicUrl(path);
    const {data,error}=await supabase.from('gallery_items').insert({type,path,public_url:pub.publicUrl,name:file.name}).select().single();
    if(error){await supabase.storage.from('gallery').remove([path]);throw error;}
    return {id:data.id,type:data.type,url:pub.publicUrl,name:data.name} as GalleryItem;
  }
  return new Promise<GalleryItem>((resolve,reject)=>{const r=new FileReader();r.onload=()=>{const item={id:`gallery-${Date.now()}`,type,url:String(r.result),name:file.name};const all=local();localStorage.setItem(KEY,JSON.stringify([item,...all]));resolve(item)};r.onerror=()=>reject(r.error);r.readAsDataURL(file)});
}
export async function removeGalleryItem(id:string){
  if(isSupabaseConfigured&&supabase){
    const {data,error}=await supabase.from('gallery_items').select('path').eq('id',id).single();if(error)throw error;
    await supabase.storage.from('gallery').remove([data.path]);
    const {error:de}=await supabase.from('gallery_items').delete().eq('id',id);if(de)throw de;return;
  }
  localStorage.setItem(KEY,JSON.stringify(local().filter(x=>x.id!==id)));
}
