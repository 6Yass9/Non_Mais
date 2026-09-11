import React, { useEffect, useState } from 'react';
import { Logo } from './Logo';

export default function LoadingScreen() {
  const [visible, setVisible] = useState(true);
  const [exiting, setExiting] = useState(false);
  useEffect(() => {
    const exitTimer = window.setTimeout(() => setExiting(true), 1450);
    const removeTimer = window.setTimeout(() => setVisible(false), 1900);
    return () => { window.clearTimeout(exitTimer); window.clearTimeout(removeTimer); };
  }, []);
  if (!visible) return null;
  return (
    <div className={`fixed inset-0 z-[9999] bg-white transition-opacity duration-500 ${exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'}`} role="status" aria-label="Chargement de Non, Mais">
      <div className="absolute -left-24 -top-24 h-72 w-72 rounded-full bg-brand-soft loading-orb-one" />
      <div className="absolute -right-24 -bottom-28 h-80 w-80 rounded-full bg-brand-soft loading-orb-two" />
      <div className="absolute left-6 top-5 sm:left-10 sm:top-7 loading-corner-logo"><Logo className="h-auto w-[130px] sm:w-[150px]" /></div>
      <div className="absolute inset-0 flex items-center justify-center px-6 text-center">
        <div className="loading-center">
          <h1 className="font-black tracking-tight leading-none text-[clamp(3.4rem,10vw,8rem)]">
            <span className="text-brand-navy">Non,</span>{' '}
            <span className="text-brand-accent">Mais</span>
          </h1>
          <p className="mt-5 text-xs sm:text-sm uppercase tracking-[0.42em] text-brand-blue">Accompagner · Connecter · Transformer</p>
          <div className="mx-auto mt-8 h-1 w-24 overflow-hidden rounded-full bg-brand-soft"><div className="loading-progress h-full bg-brand-blue" /></div>
        </div>
      </div>
    </div>
  );
}
