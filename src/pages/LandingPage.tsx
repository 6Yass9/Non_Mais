import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Logo } from '../components/Logo';
import { CalendarDays, Users, GraduationCap, ShieldCheck, HeartHandshake, Search, ArrowRight, Star, ChevronDown, CheckCircle, Building2, Sparkles, Instagram, Facebook, Music2, MessageCircle, Phone, ExternalLink, PlayCircle } from 'lucide-react';
import { getGallery } from '../data/gallery';
import { motion } from 'motion/react';
import { useAuth } from '../contexts/AuthContext';

export default function LandingPage() {
  const { user } = useAuth();
  const platformEntry = user?.role === 'admin' ? '/dashboard/admin' : user?.role === 'avs' ? '/dashboard/avs' : user?.role === 'parent' ? '/dashboard/parent' : '/login?platform=non-mais';
  const [howStep, setHowStep] = useState(0);
  const [contactOpen, setContactOpen] = useState(false);
  const [gallery,setGallery] = useState<any[]>([]); useEffect(()=>{getGallery().then(setGallery).catch(()=>setGallery([]))},[]);
  const social = {
    instagram: import.meta.env.VITE_INSTAGRAM_URL || '#',
    facebook: import.meta.env.VITE_FACEBOOK_URL || '#',
    tiktok: import.meta.env.VITE_TIKTOK_URL || '#',
    whatsapp: import.meta.env.VITE_WHATSAPP_URL || ''
  };
  const howSteps = [
    {title:'Choisissez votre espace', text:'Parent et AVS créent un compte complet pour accéder à Non, Mais et Non, Mais Pro. Un participant qui veut uniquement se former crée un compte Pro.', icon:Users},
    {title:'Découvrez les formations', text:'Dans Non, Mais, parents et AVS trouvent leurs parcours. Dans Non, Mais Pro, chacun peut choisir une formation ou un coaching en ligne, en vidéo ou en présentiel.', icon:GraduationCap},
    {title:'Réservez une session', text:'Pour les sessions en direct, choisissez une date avec des places disponibles. Le nombre de places restantes est affiché avant la réservation.', icon:CalendarDays},
    {title:'Apprenez et progressez', text:'Après réservation, retrouvez les informations utiles : lien Zoom pour le direct, adresse pour le présentiel ou vidéo à la demande.', icon:PlayCircle}
  ];
  return (
    <div className="min-h-screen bg-brand-cream font-sans">
      {/* Navigation */}
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <div className="w-40 sm:w-44 h-16 flex items-center shrink-0 overflow-hidden">
            <Logo className="h-16 w-auto max-w-full" />
          </div>
          
          <nav className="hidden md:flex items-center gap-8">
            <a href="#comment-ca-marche" className="text-slate-600 hover:text-brand-blue transition-colors">Comment ça marche</a><a href="#services" className="text-slate-600 hover:text-brand-blue transition-colors">Services</a>
            <a href="#temoignages" className="text-slate-600 hover:text-brand-blue transition-colors">Témoignages</a>
            <a href="#galerie" className="text-slate-600 hover:text-brand-blue transition-colors">Galerie</a>
            <a href="#faq" className="text-slate-600 hover:text-brand-blue transition-colors">FAQ</a>
            <Link to="/pro" className="font-semibold text-brand-blue hover:text-brand-navy transition-colors">Non, Mais Pro</Link>
          </nav>

          <div className="flex items-center gap-2">
            <Link to="/" className="hidden rounded-full border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:border-brand-blue md:inline-flex">Changer d’espace</Link>
            <Link to={platformEntry} className="bg-brand-navy text-white px-6 py-2.5 rounded-full font-medium hover:bg-brand-blue transition-colors">{user ? 'Accéder à la plateforme' : 'Connexion'}</Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <motion.section initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: .6 }} className="relative pt-24 pb-32 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
          <h1 className="text-5xl md:text-6xl font-extrabold text-brand-navy tracking-tight mb-6 max-w-4xl mx-auto leading-tight">
            Votre enfant mérite le <span className="text-brand-blue relative whitespace-nowrap">bon accompagnement<svg className="absolute -bottom-2 left-0 w-full h-3 text-brand-accent" viewBox="0 0 100 20" preserveAspectRatio="none"><path d="M0 10 Q 50 20 100 10" stroke="currentColor" strokeWidth="4" fill="none"/></svg></span>
          </h1>
          <p className="text-xl text-slate-600 mb-10 max-w-2xl mx-auto">
            La première plateforme tunisienne dédiée à l'inclusion scolaire. Trouvez la bonne AVS, formez-vous et aidez votre enfant à s'épanouir.
          </p>
          <div className="flex flex-col sm:flex-row flex-wrap items-center justify-center gap-4">
            <Link to="/login?platform=non-mais" className="w-full sm:w-auto bg-brand-accent text-brand-navy px-8 py-4 rounded-full font-bold text-lg hover:bg-blue-500 transition-colors shadow-lg shadow-brand-accent/20 flex items-center justify-center gap-2">
              Je suis parent <ArrowRight className="w-5 h-5" />
            </Link>
            <Link to="/login?platform=non-mais" className="w-full sm:w-auto bg-white text-brand-navy border-2 border-brand-navy px-8 py-4 rounded-full font-bold text-lg hover:bg-slate-50 transition-colors flex items-center justify-center gap-2">
              Je suis AVS <ArrowRight className="w-5 h-5" />
            </Link>
            <Link to="/demo" className="w-full sm:w-auto bg-brand-navy text-white px-8 py-4 rounded-full font-bold text-lg hover:bg-brand-blue transition-colors flex items-center justify-center gap-2">
              <Building2 className="w-5 h-5" /> Je suis un établissement <ArrowRight className="w-5 h-5" />
            </Link>
          </div>
        </div>
        
        {/* Decorative background elements */}
        <div className="absolute top-1/2 left-0 -translate-y-1/2 -translate-x-1/4 w-96 h-96 bg-brand-blue/10 rounded-full blur-3xl"></div>
        <div className="absolute top-1/2 right-0 -translate-y-1/2 translate-x-1/4 w-96 h-96 bg-brand-accent/10 rounded-full blur-3xl"></div>
      </motion.section>

      <section className="bg-white py-8 border-y border-slate-100">
        <div className="max-w-6xl mx-auto px-4 flex flex-col md:flex-row items-center justify-between gap-5">
          <div className="flex items-center gap-3"><Sparkles className="h-6 w-6 text-brand-accent"/><div><p className="font-bold text-brand-navy">Découvrez Non, Mais Pro</p><p className="text-sm text-slate-500">Coaching et formations sur mesure : stress, temps, communication et plus.</p></div></div>
          <Link to="/pro" className="inline-flex items-center gap-2 rounded-full border-2 border-brand-navy px-5 py-2.5 font-bold text-brand-navy hover:bg-brand-navy hover:text-white transition">Explorer Pro <ArrowRight className="h-4 w-4"/></Link>
        </div>
      </section>

      {/* Présentation */}
      <motion.section initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: .6 }} className="bg-brand-navy text-white py-20">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <HeartHandshake className="w-16 h-16 text-brand-accent mx-auto mb-6" />
          <h2 className="text-3xl font-bold mb-6">Qui sommes-nous ?</h2>
          <p className="text-xl text-slate-200 leading-relaxed">
            Non, Mais est la première initiative en Tunisie dédiée à rendre l'éducation véritablement inclusive. Notre mission est de créer des ponts de confiance entre les familles, les AVS (Auxiliaires de Vie Scolaire) et les établissements scolaires.
          </p>
        </div>
      </motion.section>

      {/* Comment ça marche */}
      <section id="comment-ca-marche" className="bg-white py-24 border-y border-slate-100">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <p className="font-bold uppercase tracking-widest text-brand-blue">Simple, guidé, visuel</p>
            <h2 className="mt-2 text-3xl font-black text-brand-navy md:text-4xl">Comment ça marche ?</h2>
            <p className="mt-4 text-lg text-slate-600">Une petite simulation pour comprendre le parcours avant même de créer votre compte.</p>
          </div>
          <div className="mt-12 grid gap-8 lg:grid-cols-[.8fr_1.2fr]">
            <div className="space-y-3">{howSteps.map((step,i)=>{const Icon=step.icon;return <button key={i} onClick={()=>setHowStep(i)} className={`w-full rounded-2xl border-2 p-5 text-left transition ${howStep===i?'border-brand-blue bg-brand-soft shadow-md':'border-slate-200 bg-white hover:border-brand-blue/40'}`}><div className="flex gap-4"><div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${howStep===i?'bg-brand-blue text-white':'bg-slate-100 text-brand-blue'}`}><Icon className="h-5 w-5"/></div><div><p className="font-black text-brand-navy">{i+1}. {step.title}</p><p className="mt-1 text-sm text-slate-500">{step.text}</p></div></div></button>})}</div>
            <motion.div key={howStep} initial={{opacity:0,y:15}} animate={{opacity:1,y:0}} className="min-h-[360px] rounded-3xl bg-brand-navy p-7 text-white shadow-xl md:p-10">
              <div className="flex items-center justify-between"><span className="rounded-full bg-white/10 px-3 py-1 text-xs font-bold">Simulation — étape {howStep+1}/4</span><span className="text-brand-accent">Non, Mais</span></div>
              <div className="mt-8 rounded-2xl bg-white p-5 text-slate-800 shadow-lg">
                <div className="mb-5 flex items-center justify-between border-b border-slate-100 pb-4"><div className="h-7 w-28 rounded-lg bg-brand-soft"></div><div className="h-8 w-20 rounded-full bg-brand-navy"></div></div>
                <div className="grid gap-3 md:grid-cols-2">{[0,1,2].map(i=><div key={i} className={`rounded-2xl border p-4 ${i===howStep%3?'border-brand-blue bg-brand-soft':'border-slate-100'}`}><div className="h-3 w-20 rounded bg-slate-200"></div><div className="mt-3 h-3 w-full rounded bg-slate-100"></div><div className="mt-4 h-8 w-24 rounded-lg bg-brand-navy/10"></div></div>)}</div>
              </div>
              <h3 className="mt-7 text-2xl font-black">{howSteps[howStep].title}</h3><p className="mt-2 text-slate-300">{howSteps[howStep].text}</p>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Services */}
      <section id="services" className="py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-3xl font-bold text-brand-navy text-center mb-16">Nos Services</h2>
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
          {[
            { icon: Search, title: "Trouver un AVS", desc: "Recommandations intelligentes selon les besoins de votre enfant, la zone et la spécialité." },
            { icon: GraduationCap, title: "Devenir AVS", desc: "Parcours de formation complet et certifiant." },
            { icon: MessageCircle, title: "Communauté", desc: "Un forum parent pour partager les expériences et les ressources éducatives." },
            { icon: ShieldCheck, title: "Écoles & institutions", desc: "Partenariats pour une inclusion réussie." }
          ].map((service, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i*.07 }} className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
              <div className="w-14 h-14 bg-brand-cream rounded-2xl flex items-center justify-center mb-6 text-brand-blue">
                <service.icon className="w-7 h-7" />
              </div>
              <h3 className="text-xl font-bold text-brand-navy mb-3">{service.title}</h3>
              <p className="text-slate-600">{service.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Pourquoi nous choisir */}
      <section className="bg-slate-50 py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row gap-16 items-center">
            <div className="lg:w-1/2">
              <h2 className="text-3xl font-bold text-brand-navy mb-8">Pourquoi choisir Non, Mais ?</h2>
              <div className="space-y-6">
                {[
                  { title: "Profils vérifiés", desc: "Nous contrôlons rigoureusement les références de chaque intervenant." },
                  { title: "Accompagnement humain", desc: "Une équipe à votre écoute pour un suivi personnalisé." },
                  { title: "Réseau Tunisien", desc: "Une communauté active présente dans les principales régions du pays." }
                ].map((item, i) => (
                  <div key={i} className="flex gap-4">
                    <div className="mt-1">
                      <CheckCircle className="w-6 h-6 text-brand-accent" />
                    </div>
                    <div>
                      <h4 className="text-lg font-bold text-brand-navy">{item.title}</h4>
                      <p className="text-slate-600">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="lg:w-1/2 w-full">
              <div className="aspect-square bg-slate-200 rounded-3xl overflow-hidden relative border-8 border-white shadow-xl">
                 <img src="https://images.unsplash.com/photo-1543269664-7eef42226a21?auto=format&fit=crop&q=80&w=1000" alt="Soutien éducatif" className="object-cover w-full h-full" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Témoignages */}
      <section id="temoignages" className="py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-3xl font-bold text-brand-navy mb-4">Ce qu'ils disent de nous</h2>
          <p className="text-slate-500 italic">Attention : Les témoignages ci-dessous sont des exemples fictifs générés pour cette maquette.</p>
        </div>
        <div className="grid md:grid-cols-3 gap-8">
          {[
            { name: "Fatma S.", role: "Maman de Yassine", text: "[Contenu généré] Grâce à la plateforme, nous avons trouvé une AVS extraordinaire qui a changé le quotidien de notre fils à l'école." },
            { name: "Ahmed B.", role: "AVS Certifié", text: "[Contenu généré] Les formations proposées m'ont permis de mieux comprendre les besoins spécifiques et d'adapter mon accompagnement." },
            { name: "Mme. Trabelsi", role: "Directrice d'école", text: "[Contenu généré] Un partenaire de confiance pour structurer l'inclusion dans notre établissement." }
          ].map((t, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i*.07 }} className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100">
              <div className="flex text-brand-accent mb-6">
                {[...Array(5)].map((_, j) => <Star key={j} className="w-5 h-5 fill-current" />)}
              </div>
              <p className="text-slate-700 italic mb-6">"{t.text}"</p>
              <div>
                <p className="font-bold text-brand-navy">{t.name}</p>
                <p className="text-sm text-slate-500">{t.role}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Galerie photos */}
      <section id="galerie" className="bg-brand-navy py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-white text-center mb-4">Notre communauté en action</h2>
          <p className="mx-auto mb-12 max-w-2xl text-center text-slate-300">Les contenus ajoutés par l’équipe apparaissent automatiquement ici.</p>
          {gallery.length===0?<div className="grid grid-cols-2 md:grid-cols-4 gap-4">{[1,2,3,4,5,6,7,8].map(i=><div key={i} className="aspect-square bg-slate-800 rounded-2xl flex items-center justify-center text-slate-500 text-sm border-2 border-dashed border-slate-700">Photo à venir {i}</div>)}</div>:
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">{gallery.map(item=><div key={item.id} className="aspect-square overflow-hidden rounded-2xl bg-slate-800">{item.type==='image'?<img src={item.url} alt={item.name} className="h-full w-full object-cover"/>:<video src={item.url} controls className="h-full w-full object-cover"/>}</div>)}</div>}
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="py-24 max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-3xl font-bold text-brand-navy text-center mb-12">Questions fréquentes</h2>
        <div className="space-y-4">
          {[
            { q: "Comment fonctionne la mise en relation ?", a: "Le parent renseigne les besoins de son enfant. Non, Mais compare les spécialisations, la zone géographique, la distance, les langues et l’expérience des profils vérifiés. Le parent choisit ensuite un profil et envoie une demande." },
            { q: "Quand puis-je laisser un avis sur un AVS ?", a: "Après 7 jours d’accompagnement actif, le parent peut laisser une note de 1 à 5 étoiles et un commentaire. L’avis est rattaché à la relation afin de préserver son caractère vérifié." },
            { q: "Les formations sont-elles reconnues ?", a: "Nos certificats attestent des compétences acquises sur la plateforme et sont valorisés par notre réseau d'établissements partenaires." },
            { q: "Quels sont les tarifs de la plateforme ?", a: "L'inscription initiale est gratuite. L'accès aux modules de formation avancés et au service de mise en relation premium fait l'objet d'abonnements spécifiques." }
          ].map((faq, i) => (
            <details key={i} className="group bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <summary className="flex justify-between items-center font-bold cursor-pointer list-none p-6 text-brand-navy hover:text-brand-blue transition-colors">
                {faq.q}
                <span className="transition group-open:rotate-180">
                  <ChevronDown className="w-5 h-5" />
                </span>
              </summary>
              <div className="text-slate-600 p-6 pt-0 leading-relaxed">
                {faq.a}
              </div>
            </details>
          ))}
        </div>
      </section>

      {/* CTA Final */}
      <section className="bg-brand-blue py-24 text-center px-4">
        <h2 className="text-4xl font-bold text-white mb-8">Prêt à commencer ?</h2>
        <Link to="/login?platform=non-mais" className="inline-block bg-brand-accent text-brand-navy px-10 py-4 rounded-full font-bold text-xl hover:bg-blue-500 transition-colors shadow-lg">
          Créer mon compte
        </Link>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 text-slate-400 py-12 text-sm text-center">
        <div className="max-w-7xl mx-auto px-4 flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="w-36 h-16 rounded-lg bg-white px-3 py-2 flex items-center justify-center overflow-hidden">
            <Logo className="h-12 w-auto max-w-full" />
          </div>
          <div>
            &copy; {new Date().getFullYear()} Non, Mais - La Plateforme. Tous droits réservés.
          </div>
          <div className="relative flex flex-wrap items-center justify-center gap-3">
            <button onClick={()=>setContactOpen(v=>!v)} className="inline-flex items-center gap-2 rounded-full border border-slate-700 px-4 py-2 hover:border-white hover:text-white transition-colors"><MessageCircle className="h-4 w-4"/>Contact</button>
            {[
              ['Instagram',Instagram,social.instagram],
              ['Facebook',Facebook,social.facebook],
              ['TikTok',Music2,social.tiktok]
            ].map(([label,Icon,url])=><a key={String(label)} href={String(url)} target={String(url)!=='#'?'_blank':undefined} rel="noreferrer" className="inline-flex items-center gap-2 rounded-full border border-slate-700 px-4 py-2 hover:border-white hover:text-white transition-colors"><Icon className="h-4 w-4"/>{label}</a>)}
            {contactOpen&&<div className="absolute bottom-14 right-0 w-72 rounded-2xl border border-slate-700 bg-slate-800 p-5 text-left text-slate-200 shadow-xl">
              <p className="font-black text-white">Nous contacter</p><p className="mt-2 text-sm text-slate-400">Pour WhatsApp, utilisez le bouton ci-dessous.</p>
              {social.whatsapp?<a href={social.whatsapp} target="_blank" rel="noreferrer" className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-3 font-bold text-white"><Phone className="h-4 w-4"/>WhatsApp <ExternalLink className="h-4 w-4"/></a>:<p className="mt-4 rounded-xl bg-white/5 p-3 text-xs text-slate-400">Le lien WhatsApp sera configuré par l’administrateur.</p>}
            </div>}
          </div>
        </div>
      </footer>
    </div>
  );
}
