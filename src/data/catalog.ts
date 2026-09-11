import { Course, Reservation } from '../types';
import { mockCourses, mockProCourses } from './mockData';

const KEY = 'non-mais-admin-courses';
const RESERVATIONS_KEY = 'non-mais-reservations';

export function getAdminCourses(): Course[] {
  try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; }
}
export function getAllCourses(): Course[] {
  return [...mockCourses, ...getAdminCourses().filter(c => c.platform !== 'pro')];
}
export function getAllProCourses(): Course[] {
  return [...mockProCourses, ...getAdminCourses().filter(c => c.platform === 'pro')];
}
export function addCourse(course: Course) {
  localStorage.setItem(KEY, JSON.stringify([...getAdminCourses(), course]));
}
export function getReservations(): Reservation[] {
  try { return JSON.parse(localStorage.getItem(RESERVATIONS_KEY) || '[]'); } catch { return []; }
}
export function getSessionBookingCount(courseId: string, sessionId: string) {
  return getReservations().filter(r => r.courseId === courseId && r.sessionId === sessionId).length;
}
export function reserveSession(reservation: Reservation) {
  const existing = getReservations();
  if (existing.some(r => r.userId === reservation.userId && r.sessionId === reservation.sessionId)) {
    return { ok: false, reason: 'already-booked' as const };
  }
  const course = getAllProCourses().find(c => c.id === reservation.courseId);
  const session = course?.sessions?.find(s => s.id === reservation.sessionId);
  if (!session) return { ok: false, reason: 'not-found' as const };
  if (getSessionBookingCount(reservation.courseId, reservation.sessionId) >= session.capacity) {
    return { ok: false, reason: 'full' as const };
  }
  localStorage.setItem(RESERVATIONS_KEY, JSON.stringify([...existing, reservation]));
  return { ok: true as const };
}
