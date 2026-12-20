import { createContext, useContext, useState } from 'react';
import { ROLES } from '@/lib/constants';

const AuthContext = createContext(null);
const STORAGE_KEY = 'bhoomi_shield_user';

export const DEMO_USERS = {
  [ROLES.FARMER]: {
    id: 'USR-F-101',
    name: 'Ramesh Patil',
    role: ROLES.FARMER,
    phone: '+91-98230-41102',
    village: 'Shirol',
    district: 'Kolhapur',
    state: 'Maharashtra',
    designation: 'Smallholder Farmer',
  },
  [ROLES.WITNESS]: {
    id: 'USR-W-201',
    name: 'Savita Deshmukh',
    role: ROLES.WITNESS,
    phone: '+91-98231-55210',
    village: 'Shirol',
    district: 'Kolhapur',
    state: 'Maharashtra',
    designation: 'Neighbouring Farmer (Witness)',
  },
  [ROLES.OFFICIAL]: {
    id: 'USR-V-301',
    name: 'Prakash Kulkarni',
    role: ROLES.OFFICIAL,
    phone: '+91-94220-77145',
    village: 'Shirol',
    district: 'Kolhapur',
    state: 'Maharashtra',
    designation: 'Village Talathi / Patwari',
  },
  [ROLES.OFFICER]: {
    id: 'USR-G-401',
    name: 'Ananya Verma, IAS',
    role: ROLES.OFFICER,
    phone: '+91-231-2654100',
    village: 'Collectorate HQ',
    district: 'Kolhapur',
    state: 'Maharashtra',
    designation: 'Disaster Relief Review Officer',
  },
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore
    }
    return null;
  });

  const loginAs = (role, customOverrides = {}) => {
    const template = DEMO_USERS[role] || DEMO_USERS[ROLES.FARMER];
    const nextUser = { ...template, ...customOverrides, loggedInAt: new Date().toISOString() };
    setUser(nextUser);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextUser));
    } catch {
      // ignore
    }
    return nextUser;
  };

  const logout = () => {
    setUser(null);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: Boolean(user), loginAs, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
