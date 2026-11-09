import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Logo } from './Logo';

export default function RouteLoadingScreen() {
  const location = useLocation();
  const [visible, setVisible] = useState(false);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    setVisible(true);
    const timer = window.setTimeout(() => setVisible(false), 1050);
    return () => window.clearTimeout(timer);
  }, [location.pathname, location.search]);
  if (!visible) return null;
  const pro = location.pathname === '/pro' || new URLSearchParams(location.search).get('platform') === 'pro';
  return <div className="fixed inset-0 z-[9998] flex items-center justify-center bg-white/95 px-6 text-center backdrop-blur-sm" role="status" aria-label="Chargement de l’espace">
    <div className="absolute left-6 top-5"><Logo className="h-10 w-auto"/></div>
    <div className="loading-center"><p className="text-xs font-bold uppercase tracking-[.35em] text-brand-blue">Bienvenue dans</p><h1 className="mt-4 text-5xl font-black tracking-tight text-brand-navy">{pro ? <>Non, Mais <span className="text-brand-blue">Pro</span></> : <>Non, <span className="text-brand-accent">Mais</span></>}</h1><div className="mx-auto mt-8 h-1 w-40 overflow-hidden rounded-full bg-brand-soft"><div className="loading-progress h-full bg-brand-blue"/></div></div>
  </div>;
}
