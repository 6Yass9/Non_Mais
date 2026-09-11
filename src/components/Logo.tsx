import React from 'react';
export function Logo({ className = 'w-40 h-auto' }: { className?: string }) {
  return <img src="/non-mais-logo.png" alt="N-M — Non, Mais" className={`block object-contain ${className}`} />;
}
