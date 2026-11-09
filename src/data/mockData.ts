import { Course, User, Enrollment } from '../types';

export const mockUsers: User[] = [
  { id: 'u1', name: 'Amina B.', role: 'parent', children: [{ id: 'child-demo-1', firstName: 'Youssef', lastName: 'B.', birthDate: '2018-04-12', school: 'École Démo', grade: 'CP', supportNeeds: 'Accompagnement TSA', needTypes: ['TSA / Autisme'], supportLevel: 'Modéré', languages: ['Français', 'Arabe'], maxDistanceKm: 15, zone: 'Tunis Centre' }] },
    { id: 'u3', name: 'Sami K.', role: 'avs', level: 'Certified' },
  { id: 'u4', name: 'Admin', role: 'admin' },
  { id: 'u5', name: 'Participant Pro', role: 'user' },
  { id: 'trainer-demo-1', name: 'Formateur Démo', role: 'trainer', email: 'formateur@demo.local', trainerProfile: { id: 'trainer-profile-demo-1', userId: 'trainer-demo-1', specialty: 'Coaching & communication', bio: 'Formateur de démonstration Non, Mais Pro.', experienceYears: 5, qualifications: ['Coaching professionnel'], status: 'verified' } },
];

export const mockCourses: Course[] = [
  // Parent Courses
  {
    id: 'c1',
    title: 'Comprendre le rôle de l\'AVS',
    description: 'Découvrez comment collaborer efficacement avec l\'AVS de votre enfant.',
    theme: 'Collaboration',
    duration: '1h 30m',
    level: 'Débutant',
    audience: ['parent'],
    thumbnail: 'https://images.unsplash.com/photo-1543269865-cbf427effbad?auto=format&fit=crop&q=80&w=800',
    objectives: ['Comprendre les missions de l\'AVS', 'Établir une communication saine', 'Suivre les progrès de l\'enfant'],
    modules: [
      {
        id: 'm1',
        title: 'Introduction aux missions',
        content: 'L\'AVS (Auxiliaire de Vie Scolaire) accompagne les élèves en situation de handicap...',
        quiz: {
          id: 'q1',
          questions: [
            { id: 'qq1', question: 'Quelle est la mission principale de l\'AVS ?', options: ['Faire les devoirs', 'Accompagner l\'élève en classe', 'Remplacer le professeur'], correctAnswerIndex: 1 }
          ]
        }
      }
    ]
  },
  {
    id: 'c2',
    title: 'Accompagner son enfant à la maison',
    description: 'Méthodes et astuces pour le soutien scolaire à domicile.',
    theme: 'Soutien',
    duration: '2h',
    level: 'Intermédiaire',
    audience: ['parent'],
    thumbnail: 'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?auto=format&fit=crop&q=80&w=800',
    objectives: ['Créer un environnement propice', 'Gérer le temps', 'Encourager l\'autonomie'],
    modules: []
  },
  // Parent resources
  {
    id: 'c3',
    title: 'Comprendre les émotions de son enfant',
    description: 'Des repères pour aider son enfant à reconnaître et mieux exprimer ses émotions.',
    theme: 'Émotions',
    duration: '30m',
    level: 'Débutant',
    audience: ['parent'],
    thumbnail: 'https://images.unsplash.com/photo-1512196650993-9c5950a4980a?auto=format&fit=crop&q=80&w=800',
    objectives: ['Reconnaître la joie', 'Exprimer la colère calmement'],
    modules: [
      {
        id: 'm2',
        title: 'La roue des émotions',
        content: 'Aujourd\'hui, comment te sens-tu ? Regarde ces visages...',
        quiz: {
          id: 'q2',
          questions: [
            { id: 'qq2', question: 'Si je suis fâché, que puis-je faire ?', options: ['Crier très fort', 'Respirer lentement', 'Casser un jouet'], correctAnswerIndex: 1 }
          ]
        }
      }
    ]
  },
  // AVS Courses
  {
    id: 'c4',
    title: 'Formation initiale AVS',
    description: 'Les bases indispensables pour démarrer votre mission d\'accompagnement.',
    theme: 'Fondamentaux',
    duration: '10h',
    level: 'Starter',
    audience: ['avs'],
    thumbnail: 'https://images.unsplash.com/photo-1577896851231-70ef18881754?auto=format&fit=crop&q=80&w=800',
    objectives: ['Cadre légal', 'Psychologie de l\'enfant', 'Gestes de premiers secours'],
    modules: []
  },
  {
    id: 'c5',
    title: 'Accompagnement TSA',
    description: 'Spécialisation : Troubles du Spectre de l\'Autisme.',
    theme: 'Spécialisation',
    duration: '5h',
    level: 'Certified',
    prerequisiteId: 'c4',
    audience: ['avs'],
    thumbnail: 'https://images.unsplash.com/photo-1606092195730-5d6b4aaaf411?auto=format&fit=crop&q=80&w=800',
    objectives: ['Comprendre les particularités sensorielles', 'Communication alternative (PECS)', 'Gestion des crises'],
    modules: []
  }
];


export const mockProCourses: Course[] = [
  {
    id: 'p1', title: 'Gérer son stress au quotidien',
    description: 'Des outils pratiques pour comprendre, réduire et mieux gérer le stress.',
    theme: 'Stress management', duration: '2h', level: 'Tous niveaux', audience: ['parent', 'avs'],
    thumbnail: 'https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&q=80&w=900',
    modules: [], platform: 'pro', deliveryModes: ['online', 'video', 'in-person'],
    zoomLink: 'https://zoom.us/j/00000000001',
    inPersonAddress: 'Centre Non, Mais — Tunis',
    sessions: [
      { id: 'p1-s1', date: '2026-09-15', time: '18:00', capacity: 12, booked: 0 },
      { id: 'p1-s2', date: '2026-09-20', time: '10:00', capacity: 10, booked: 0 }
    ]
  },
  {
    id: 'p2', title: 'Maîtriser son temps et ses priorités',
    description: 'Méthodes simples pour organiser ses journées, ses priorités et sa charge mentale.',
    theme: 'Time management', duration: '1h 30m', level: 'Débutant', audience: ['parent', 'avs'],
    thumbnail: 'https://images.unsplash.com/photo-1506784983877-45594efa4cbe?auto=format&fit=crop&q=80&w=900',
    modules: [], platform: 'pro', deliveryModes: ['online', 'video'],
    zoomLink: 'https://zoom.us/j/00000000002',
    sessions: [
      { id: 'p2-s1', date: '2026-09-17', time: '18:00', capacity: 15, booked: 0 }
    ]
  },
  {
    id: 'p3', title: 'Communication professionnelle',
    description: 'Développer une communication claire, sereine et constructive dans son environnement professionnel.',
    theme: 'Communication', duration: '2h 30m', level: 'Intermédiaire', audience: ['parent', 'avs'],
    thumbnail: 'https://images.unsplash.com/photo-1551836022-d5d88e9218df?auto=format&fit=crop&q=80&w=900',
    modules: [], platform: 'pro', deliveryModes: ['online', 'in-person'],
    zoomLink: 'https://zoom.us/j/00000000003',
    inPersonAddress: 'Centre Non, Mais — Tunis',
    sessions: [
      { id: 'p3-s1', date: '2026-09-19', time: '14:00', capacity: 10, booked: 0 }
    ]
  }
];

export const mockEnrollments: Enrollment[] = [
  { id: 'e1', userId: 'u1', courseId: 'c1', status: 'completed', progress: 100, certificateIssued: true },
  { id: 'e2', userId: 'u1', courseId: 'c2', status: 'in-progress', progress: 45, certificateIssued: false },
  { id: 'e4', userId: 'u3', courseId: 'c4', status: 'completed', progress: 100, certificateIssued: true },
  { id: 'e5', userId: 'u3', courseId: 'c5', status: 'in-progress', progress: 10, certificateIssued: false },
];

// Démonstration uniquement : les vrais profils formateurs seront gérés après validation du workflow métier.
export const mockTrainers = [
  { id: 'trainer-demo-1', name: 'Formateur Démo', specialty: 'Coaching & communication', status: 'Compte de démonstration' }
];
