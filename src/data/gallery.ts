import { GalleryItem } from '../types';
import { supabase,isSupabaseConfigured } from '../lib/supabase';
const backend=()=>{if(!isSupabaseConfigured||!supabase)throw new Error('La galerie nécessite une connexion au serveur.');return supabase;};

export async function getGallery():Promise<GalleryItem[]>{
  if(!isSupabaseConfigured||!supabase)return [];
  const client=backend();
  const {data,error}=await client.from('gallery_items').select('*').order('created_at',{ascending:false});
  if(error)throw error;
  return (data||[]).map((x:any)=>({id:x.id,type:x.type,url:x.public_url||client.storage.from('gallery').getPublicUrl(x.path).data.publicUrl,name:x.name}));
}
export async function addGalleryFile(file:File,type:'image'|'video'){
  const client=backend();
  const safe=file.name.replace(/[^a-zA-Z0-9._-]/g,'-');
  const path=`${crypto.randomUUID()}-${safe}`;
  const {error:uploadError}=await client.storage.from('gallery').upload(path,file,{upsert:false,contentType:file.type});
  if(uploadError)throw uploadError;
  const {data:pub}=client.storage.from('gallery').getPublicUrl(path);
  const {data,error}=await client.from('gallery_items').insert({type,path,public_url:pub.publicUrl,name:file.name}).select().single();
  if(error){await client.storage.from('gallery').remove([path]);throw error;}
  return {id:data.id,type:data.type,url:pub.publicUrl,name:data.name} as GalleryItem;
}
export async function removeGalleryItem(id:string){
  const client=backend();
  const {data,error}=await client.from('gallery_items').select('path').eq('id',id).single();
  if(error)throw error;
  const {error:storageError}=await client.storage.from('gallery').remove([data.path]);
  if(storageError)throw storageError;
  const {error:deleteError}=await client.from('gallery_items').delete().eq('id',id);
  if(deleteError)throw deleteError;
}
