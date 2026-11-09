export type Role = 'parent' | 'avs' | 'user' | 'trainer' | 'admin';
export type DeliveryMode = 'online' | 'video' | 'in-person';

export type ChildNeed =
  | 'TSA / Autisme'
  | 'TDAH'
  | 'Troubles DYS'
  | 'Déficience intellectuelle'
  | 'Handicap moteur'
  | 'Handicap sensoriel'
  | 'Autre';

export interface ChildProfile {
  id: string;
  firstName: string;
  lastName: string;
  birthDate: string;
  school: string;
  grade: string;
  supportNeeds: string;
  needTypes?: ChildNeed[];
  supportLevel?: 'Léger' | 'Modéré' | 'Important';
  languages?: string[];
  maxDistanceKm?: number;
  zone?: string;
  latitude?: number;
  longitude?: number;
}

export interface AVSProfile {
  id: string;
  userId: string;
  displayName?: string;
  bio: string;
  zone: string;
  latitude?: number;
  longitude?: number;
  specializations: string[];
  experienceYears: number;
  ageGroups: string[];
  languages: string[];
  availability: string;
  certifications: string[];
  verified: boolean;
}

export interface TrainingSession {
  id: string;
  backendId?: string;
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
  zone?: string;
  latitude?: number;
  longitude?: number;
  avsProfile?: AVSProfile;
  trainerProfile?: TrainerProfile;
}

export interface TrainerProfile {
  id: string;
  userId: string;
  specialty: string;
  bio: string;
  experienceYears: number;
  qualifications: string[];
  status: 'pending' | 'verified' | 'suspended';
}

export interface Course {
  id: string;
  backendId?: string;
  title: string;
  description: string;
  theme: string;
  duration: string;
  level: string;
  audience: Role[];
  thumbnail: string;
  objectives?: string[];
  prerequisiteId?: string;
  modules: CourseModule[];
  platform?: 'non-mais' | 'pro';
  deliveryModes?: DeliveryMode[];
  videoUrl?: string;
  inPersonAddress?: string;
  zoomLink?: string;
  sessions?: TrainingSession[];
  trainerIds?: string[];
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

export interface AVSConnection {
  id: string;
  parentId: string;
  avsId: string;
  childId: string;
  status: 'suggested' | 'requested' | 'accepted' | 'active' | 'completed' | 'ended' | 'rejected';
  requestedAt: string;
  acceptedAt?: string;
  startedAt?: string;
  endedAt?: string;
  childName?: string;
  avs?: User;
  matchScore?: number;
  matchReasons?: string[];
}

export interface CommunityPost {
  id: string;
  authorId: string;
  authorName: string;
  authorRole: Role;
  title?: string;
  content: string;
  category: 'experience' | 'question' | 'educational' | 'announcement';
  pinned: boolean;
  createdAt: string;
  commentsCount?: number;
  reactionsCount?: number;
}

export interface CommunityComment {
  id: string;
  postId: string;
  authorId: string;
  authorName: string;
  authorRole: Role;
  content: string;
  createdAt: string;
}

export interface AVSReview {
  id: string;
  connectionId: string;
  parentId: string;
  avsId: string;
  stars: number;
  comment: string;
  createdAt: string;
  verified: boolean;
  parentName?: string;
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
