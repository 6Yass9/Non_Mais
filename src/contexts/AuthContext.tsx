import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { ChildProfile, Role, User } from '../types';
import { mockUsers } from '../data/mockData';

interface RegisterParentInput {
  firstName: string; lastName: string; email: string; phone: string; password: string;
  children: Omit<ChildProfile, 'id'>[];
}
interface RegisterUserInput {
  firstName: string; lastName: string; email: string; phone: string; password: string;
}
interface AuthContextType {
  user: User | null;
  login: (role: Role) => void;
  registerParent: (input: RegisterParentInput) => void;
  registerUser: (input: RegisterUserInput) => void;
  logout: () => void;
}
const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    try { const saved = localStorage.getItem('non-mais-user'); return saved ? JSON.parse(saved) : null; }
    catch { return null; }
  });
  useEffect(() => {
    if (user) localStorage.setItem('non-mais-user', JSON.stringify(user));
    else localStorage.removeItem('non-mais-user');
  }, [user]);

  const login = (role: Role) => {
    const foundUser = mockUsers.find(u => u.role === role);
    if (foundUser) setUser(foundUser);
  };
  const registerParent = (input: RegisterParentInput) => {
    setUser({
      id: `parent-${Date.now()}`, name: `${input.firstName} ${input.lastName}`, role: 'parent',
      email: input.email, phone: input.phone,
      children: input.children.map((child, index) => ({ id: `child-${Date.now()}-${index}`, ...child })),
    });
  };
  const registerUser = (input: RegisterUserInput) => {
    setUser({ id: `user-${Date.now()}`, name: `${input.firstName} ${input.lastName}`, role: 'user', email: input.email, phone: input.phone });
  };
  return <AuthContext.Provider value={{ user, login, registerParent, registerUser, logout: () => setUser(null) }}>{children}</AuthContext.Provider>;
}
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
}
