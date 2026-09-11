import React from 'react';
import { Outlet, Link, useNavigate, Navigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { Logo } from '../Logo';
import { LogOut, Home, BookOpen, Award, BarChart, Sparkles } from 'lucide-react';

export default function DashboardLayout() {
  const { user, logout } = useAuth(); const navigate = useNavigate();
  if (!user) return <Navigate to="/login" replace />;
  const base = `/dashboard/${user.role}`;
  const getNavItems = () => {
    if (user.role === 'parent') return [{label:'Tableau de bord',path:base,icon:Home},{label:'Catalogue de formations',path:`${base}/catalogue`,icon:BookOpen}];
    if (user.role === 'avs') return [{label:'Tableau de bord',path:base,icon:Home},{label:'Catalogue',path:`${base}/catalogue`,icon:BookOpen},{label:'Mes Certificats',path:`${base}/certificats`,icon:Award}];
    if (user.role === 'user') return [{label:'Non, Mais Pro',path:'/pro',icon:Sparkles}];
    return [{label:'Statistiques',path:base,icon:BarChart},{label:'Gestion Catalogue',path:`${base}/catalogue`,icon:BookOpen}];
  };
  return <div className="min-h-screen flex bg-slate-50"><aside className="hidden w-72 flex-shrink-0 bg-brand-navy text-white md:flex md:flex-col"><div className="p-5"><div className="flex h-16 w-full items-center justify-center rounded-xl bg-white px-3 py-2 shadow-sm"><Logo className="h-12 w-auto max-w-full"/></div></div><div className="border-b border-white/10 px-6 py-4"><p className="text-sm opacity-70">Connecté en tant que</p><p className="font-bold">{user.name}</p>{user.level&&<span className="mt-2 inline-block rounded-full bg-brand-accent px-2 py-1 text-xs font-bold text-brand-navy">{user.level}</span>}</div><nav className="flex-1 space-y-2 px-4 py-6">{getNavItems().map(item=><Link key={item.path} to={item.path} className="flex items-center gap-3 rounded-xl px-4 py-3 text-slate-300 transition hover:bg-white/10 hover:text-white"><item.icon className="h-5 w-5"/>{item.label}</Link>)} {user.role !== 'user' && <Link to="/pro" className="mt-6 flex items-center gap-3 rounded-xl border border-brand-accent/30 bg-white/5 px-4 py-3 font-semibold text-brand-accent transition hover:bg-white/10"><Sparkles className="h-5 w-5"/>Non, Mais Pro</Link>}</nav><div className="p-4"><button onClick={()=>{logout();navigate('/')}} className="flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-slate-300 hover:bg-white/10 hover:text-white"><LogOut className="h-5 w-5"/>Déconnexion</button></div></aside><div className="flex min-w-0 flex-1 flex-col"><div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 md:hidden"><Logo className="h-10 w-auto"/><button onClick={()=>{logout();navigate('/')}} className="text-sm font-semibold text-slate-500">Déconnexion</button></div><main className="flex-1 overflow-y-auto p-5 md:p-10"><Outlet/></main></div></div>;
}
