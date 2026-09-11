export type Role = 'parent' | 'avs' | 'user' | 'admin';
export type DeliveryMode = 'online' | 'video' | 'in-person';

export interface ChildProfile {
  id: string;
  firstName: string;
  lastName: string;
  birthDate: string;
  school: string;
  grade: string;
  supportNeeds: string;
}

export interface TrainingSession {
  id: string;
  date: string;
  time: string;
  capacity: number;
  booked: number;
}

export interface User {
  id: string;
  name: string;
  role: Role;
  avatar?: string;
  email?: string;
  phone?: string;
  children?: ChildProfile[];
  level?: 'Starter' | 'Certified' | 'Expert' | 'Premium';
}

export interface Course {
  id: string;
  title: string;
  description: string;
  theme: string;
  duration: string;
  level: string;
  audience: Role[];
  thumbnail: string;
  prerequisiteId?: string;
  modules: CourseModule[];
  platform?: 'non-mais' | 'pro';
  deliveryModes?: DeliveryMode[];
  videoUrl?: string;
  inPersonAddress?: string;
  zoomLink?: string;
  sessions?: TrainingSession[];
}

export interface CourseModule {
  id: string;
  title: string;
  videoUrl?: string;
  content: string;
  quiz: Quiz;
}

export interface Quiz {
  id: string;
  questions: QuizQuestion[];
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctAnswerIndex: number;
}

export interface Enrollment {
  id: string;
  userId: string;
  courseId: string;
  status: 'in-progress' | 'completed';
  progress: number;
  certificateIssued: boolean;
}

export interface Reservation {
  id: string;
  userId: string;
  courseId: string;
  sessionId: string;
  reservedAt: string;
}

export interface DemoAppointment {
  id: string;
  establishment: string;
  contactName: string;
  email: string;
  phone: string;
  preferredDate: string;
  preferredTime: string;
  message?: string;
  status: 'pending' | 'confirmed';
}

export interface GalleryItem {
  id: string;
  type: 'image' | 'video';
  url: string;
  name: string;
}
