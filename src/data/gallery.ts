import { GalleryItem } from '../types';

const KEY = 'non-mais-gallery';

export function getGallery(): GalleryItem[] {
  try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; }
}
export function addGalleryItem(item: GalleryItem) {
  localStorage.setItem(KEY, JSON.stringify([...getGallery(), item]));
}
export function removeGalleryItem(id: string) {
  localStorage.setItem(KEY, JSON.stringify(getGallery().filter(item => item.id !== id)));
}
