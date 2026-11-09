import React,{useEffect,useState} from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { getAllCourses,getEnrollments } from '../../data/catalog';
import { PlayCircle, CheckCircle, Award, HeartHandshake, MessageCircle } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function ParentDashboard() {
  const { user } = useAuth(); const [courses,setCourses]=useState<any[]>([]); const [userEnrollments,setUserEnrollments]=useState<any[]>([]);
  useEffect(()=>{if(user)Promise.all([getAllCourses(),getEnrollments(user.id)]).then(([cs,es])=>{setCourses(cs);setUserEnrollments(es)})},[user]);
  if (!user) return null;

  const inProgress = userEnrollments.filter(e => e.status === 'in-progress');
  const completed = userEnrollments.filter(e => e.status === 'completed');

  return (
    <div className="max-w-5xl mx-auto">
      <h1 className="text-3xl font-bold text-brand-navy mb-2">Bonjour, {user.name}</h1>
      <p className="text-slate-600 mb-10">Suivez votre progression et accédez à vos formations.</p>


      <div className="mb-12 rounded-3xl border border-brand-blue/10 bg-white p-6 shadow-sm md:p-8">
        <div className="mb-5 flex items-center justify-between"><div><p className="text-xs font-bold uppercase tracking-widest text-brand-blue">Profil famille</p><h2 className="mt-1 text-2xl font-black text-brand-navy">Vos enfants</h2></div><span className="rounded-full bg-brand-soft px-3 py-1 text-xs font-bold text-brand-navy">{user.children?.length || 0} profil(s)</span></div>
        <div className="grid gap-4 md:grid-cols-2">
          {(user.children || [{id:'demo-child',firstName:'Youssef',lastName:'B.',birthDate:'',school:'Établissement scolaire',grade:'',supportNeeds:'À compléter'}]).map(child => <div key={child.id} className="rounded-2xl border border-slate-100 bg-brand-cream p-5"><p className="text-lg font-bold text-brand-navy">{child.firstName} {child.lastName}</p><p className="mt-1 text-sm text-slate-500">{child.school || 'Établissement non renseigné'} {child.grade ? `· ${child.grade}` : ''}</p><p className="mt-3 text-sm text-slate-600">{child.supportNeeds || 'Aucun besoin renseigné pour le moment.'}</p></div>)}
        </div>
      </div>

      <div className="mb-12 grid gap-5 md:grid-cols-2">
        <Link to="/dashboard/parent/matching" className="group rounded-3xl bg-brand-navy p-6 text-white shadow-sm transition hover:-translate-y-1 hover:bg-brand-blue">
          <HeartHandshake className="mb-4 h-8 w-8 text-brand-accent"/>
          <h2 className="text-xl font-black">Trouver un AVS</h2>
          <p className="mt-2 text-sm text-slate-300">Recevez des recommandations adaptées aux besoins de chaque enfant.</p>
          <span className="mt-4 inline-block font-bold text-brand-accent">Voir mes recommandations →</span>
        </Link>
        <Link to="/dashboard/parent/community" className="group rounded-3xl border border-brand-blue/10 bg-white p-6 shadow-sm transition hover:-translate-y-1">
          <MessageCircle className="mb-4 h-8 w-8 text-brand-blue"/>
          <h2 className="text-xl font-black text-brand-navy">Communauté</h2>
          <p className="mt-2 text-sm text-slate-500">Échangez avec d’autres parents et découvrez les ressources de l’équipe.</p>
          <span className="mt-4 inline-block font-bold text-brand-blue">Accéder au forum →</span>
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-4">
          <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center">
            <PlayCircle className="w-6 h-6" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-800">{inProgress.length}</p>
            <p className="text-sm text-slate-500">Formations en cours</p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-4">
          <div className="w-12 h-12 bg-green-100 text-green-600 rounded-full flex items-center justify-center">
            <CheckCircle className="w-6 h-6" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-800">{completed.length}</p>
            <p className="text-sm text-slate-500">Terminées</p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-4">
          <div className="w-12 h-12 bg-brand-accent/20 text-brand-accent rounded-full flex items-center justify-center">
            <Award className="w-6 h-6" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-800">{userEnrollments.filter(e => e.certificateIssued).length}</p>
            <p className="text-sm text-slate-500">Certificats obtenus</p>
          </div>
        </div>
      </div>

      <h2 className="text-2xl font-bold text-brand-navy mb-6">Reprendre la formation</h2>
      <div className="grid gap-6 mb-12">
        {inProgress.length === 0 ? (
          <div className="text-slate-500 italic bg-white p-8 rounded-2xl text-center border border-dashed border-slate-300">
            Aucune formation en cours. <Link to="/dashboard/parent/catalogue" className="text-brand-blue underline">Explorer le catalogue</Link>
          </div>
        ) : (
          inProgress.map(enrollment => {
            const course = courses.find(c => c.id === enrollment.courseId);
            if (!course) return null;
            return (
              <div key={enrollment.id} className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col md:flex-row items-center gap-6">
                <img src={course.thumbnail} alt={course.title} className="w-full md:w-48 h-32 object-cover rounded-xl" />
                <div className="flex-1 w-full">
                  <div className="text-xs font-bold text-brand-blue mb-2 uppercase tracking-wider">{course.theme}</div>
                  <h3 className="text-xl font-bold text-brand-navy mb-2">{course.title}</h3>
                  
                  <div className="mt-4">
                    <div className="flex justify-between text-sm text-slate-500 mb-1">
                      <span>Progression</span>
                      <span>{enrollment.progress}%</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2">
                      <div className="bg-brand-blue h-2 rounded-full" style={{ width: `${enrollment.progress}%` }}></div>
                    </div>
                  </div>
                </div>
                <Link 
                  to={`/dashboard/parent/course/${course.id}`}
                  className="w-full md:w-auto px-6 py-3 bg-brand-navy text-white rounded-xl font-medium hover:bg-brand-blue transition-colors text-center whitespace-nowrap"
                >
                  Continuer
                </Link>
              </div>
            );
          })
        )}
      </div>

      <h2 className="text-2xl font-bold text-brand-navy mb-6">Récemment terminées</h2>
      <div className="grid md:grid-cols-2 gap-6">
        {completed.length === 0 ? (
          <div className="text-slate-500 italic col-span-2">Aucune formation terminée pour le moment.</div>
        ) : (
          completed.map(enrollment => {
            const course = courses.find(c => c.id === enrollment.courseId);
            if (!course) return null;
            return (
              <div key={enrollment.id} className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex gap-4">
                <div className="w-16 h-16 bg-green-50 rounded-xl flex items-center justify-center flex-shrink-0 text-green-600">
                  <Award className="w-8 h-8" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-800">{course.title}</h4>
                  <p className="text-sm text-slate-500 mt-1">Certificat obtenu</p>
                  <button className="text-sm text-brand-blue font-medium mt-2 flex items-center gap-1">
                    Télécharger
                  </button>
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  );
}
