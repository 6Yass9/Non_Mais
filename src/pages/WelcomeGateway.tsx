import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, HeartHandshake, Sparkles, Users, GraduationCap } from 'lucide-react';
import { Logo } from '../components/Logo';

export default function WelcomeGateway() {
  return <main className="min-h-screen bg-slate-950 text-white">
    <header className="absolute left-0 right-0 top-0 z-10 flex items-center justify-between px-6 py-5 md:px-12">
      <Link to="/"><Logo className="h-12 w-auto brightness-0 invert" /></Link>
      <span className="text-xs font-semibold uppercase tracking-[.25em] text-white/50">Choisissez votre espace</span>
    </header>
    <div className="grid min-h-screen md:grid-cols-2">
      <section className="relative flex min-h-[50vh] flex-col justify-center overflow-hidden bg-gradient-to-br from-[#0D2B5E] via-[#123d78] to-[#071a38] px-7 pb-12 pt-28 md:min-h-screen md:px-14 lg:px-20">
        <div className="pointer-events-none absolute -right-28 top-1/4 h-80 w-80 rounded-full bg-sky-400/15 blur-3xl"/>
        <div className="relative max-w-xl">
          <div className="mb-8 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 text-sky-300"><HeartHandshake size={30}/></div>
          <p className="text-xs font-bold uppercase tracking-[.28em] text-sky-300">Inclusion scolaire</p>
          <h1 className="mt-4 text-5xl font-black tracking-tight sm:text-6xl">Non, <span className="text-sky-300">Mais</span></h1>
          <p className="mt-6 max-w-lg text-lg leading-relaxed text-blue-100/85">L’espace dédié aux familles, aux enfants et aux auxiliaires de vie scolaire. Trouvez un accompagnement adapté, suivez les mises en relation et partagez vos expériences au sein de la communauté.</p>
          <div className="mt-8 flex flex-wrap gap-3 text-sm text-blue-100/75"><span className="rounded-full border border-white/15 px-3 py-1.5">Parents</span><span className="rounded-full border border-white/15 px-3 py-1.5">AVS</span><span className="rounded-full border border-white/15 px-3 py-1.5">Matching</span><span className="rounded-full border border-white/15 px-3 py-1.5">Communauté</span></div>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link to="/login?platform=non-mais&mode=login" className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 font-bold text-[#0D2B5E] hover:bg-sky-100">Se connecter <ArrowRight size={17}/></Link>
            <Link to="/login?platform=non-mais&mode=signup" className="rounded-xl border border-white/35 px-5 py-3 font-bold text-white hover:bg-white/10">Créer un compte</Link>
            <Link to="/non-mais" className="w-full pt-2 text-sm font-semibold text-sky-200 underline-offset-4 hover:underline">Découvrir le site vitrine Non, Mais →</Link>
          </div>
        </div>
      </section>
      <section className="relative flex min-h-[50vh] flex-col justify-center overflow-hidden bg-gradient-to-br from-[#101b35] via-[#182b50] to-[#0a1021] px-7 pb-12 pt-12 md:min-h-screen md:px-14 lg:px-20">
        <div className="pointer-events-none absolute -left-28 bottom-1/4 h-80 w-80 rounded-full bg-indigo-400/15 blur-3xl"/>
        <div className="relative max-w-xl">
          <div className="mb-8 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 text-indigo-300"><Sparkles size={30}/></div>
          <p className="text-xs font-bold uppercase tracking-[.28em] text-indigo-300">Coaching & formation</p>
          <h2 className="mt-4 text-5xl font-black tracking-tight sm:text-6xl">Non, Mais <span className="text-indigo-300">Pro</span></h2>
          <p className="mt-6 max-w-lg text-lg leading-relaxed text-slate-200/85">Un espace distinct pour développer ses compétences, suivre des formations et bénéficier de coaching. Choisissez un parcours, réservez une session et progressez à votre rythme.</p>
          <div className="mt-8 flex flex-wrap gap-3 text-sm text-slate-200/75"><span className="rounded-full border border-white/15 px-3 py-1.5">Formations</span><span className="rounded-full border border-white/15 px-3 py-1.5">Coaching</span><span className="rounded-full border border-white/15 px-3 py-1.5">Sessions</span><span className="rounded-full border border-white/15 px-3 py-1.5">Progression</span></div>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link to="/login?platform=pro&mode=login" className="inline-flex items-center gap-2 rounded-xl bg-indigo-300 px-5 py-3 font-bold text-slate-950 hover:bg-indigo-200">Se connecter <ArrowRight size={17}/></Link>
            <Link to="/login?platform=pro&mode=signup" className="rounded-xl border border-white/35 px-5 py-3 font-bold text-white hover:bg-white/10">Créer un compte</Link>
            <Link to="/pro" className="w-full pt-2 text-sm font-semibold text-indigo-200 underline-offset-4 hover:underline">Découvrir le site vitrine Non, Mais Pro →</Link>
          </div>
        </div>
      </section>
    </div>
    <footer className="bg-slate-950 px-6 py-4 text-center text-xs text-white/35">Non, Mais · Une plateforme, deux espaces complémentaires</footer>
  </main>;
}
