import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import type { UserSession, Empresa } from '@/types';
import { supabase } from '@/lib/supabaseClient';

interface AuthContextType {
  user: UserSession | null;
  empresa: Empresa | null;
  loading: boolean;
  login: (email: string, password: string, tipo: 'superadmin' | 'empresa') => Promise<{ error: string | null }>;
  logout: () => void;
  isSuperAdmin: boolean;
  isEmpresa: boolean;
  refreshEmpresa: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserSession | null>(null);
  const [empresa, setEmpresa] = useState<Empresa | null>(null);
  const [loading, setLoading] = useState(true);

  // Cargar sesión desde localStorage al iniciar
  useEffect(() => {
    const storedUser = localStorage.getItem('prevantis_user');
    if (storedUser) {
      try {
        const parsedUser = JSON.parse(storedUser) as UserSession;
        setUser(parsedUser);
        if (parsedUser.tipo === 'empresa' && parsedUser.empresa_id) {
          fetchEmpresa(parsedUser.empresa_id);
        }
      } catch (e) {
        localStorage.removeItem('prevantis_user');
      }
    }
    setLoading(false);
  }, []);

  const fetchEmpresa = async (empresaId: string) => {
    try {
      const { data, error } = await supabase
        .from('empresas')
        .select('*')
        .eq('id', empresaId)
        .single();
      
      if (error) throw error;
      if (data) {
        setEmpresa(data as Empresa);
      }
    } catch (error) {
      console.error('Error fetching empresa:', error);
    }
  };

  const login = async (email: string, password: string, tipo: 'superadmin' | 'empresa'): Promise<{ error: string | null }> => {
    try {
      if (tipo === 'superadmin') {
        // Login de super admin
        if (email === 'admin@prevantis.pro' && password === 'Admin123!') {
          const userSession: UserSession = {
            id: 'superadmin',
            email: 'admin@prevantis.pro',
            tipo: 'superadmin',
            nombre: 'Super Administrador'
          };
          setUser(userSession);
          localStorage.setItem('prevantis_user', JSON.stringify(userSession));
          return { error: null };
        }
        return { error: 'Credenciales inválidas' };
      } else {
        // Login de empresa
        const { data, error } = await supabase
          .from('empresas')
          .select('*')
          .eq('email', email)
          .eq('password', password)
          .single();
        
        if (error || !data) {
          return { error: 'Credenciales inválidas' };
        }
        
        const empresaData = data as any;
        
        if (empresaData.estado === 'suspendido') {
          return { error: 'Cuenta suspendida. Contacte al administrador.' };
        }
        
        const userSession: UserSession = {
          id: empresaData.id,
          email: empresaData.email,
          tipo: 'empresa',
          empresa_id: empresaData.id,
          nombre: empresaData.nombre
        };
        
        setUser(userSession);
        setEmpresa(empresaData as Empresa);
        localStorage.setItem('prevantis_user', JSON.stringify(userSession));
        
        return { error: null };
      }
    } catch (error: any) {
      return { error: error.message || 'Error de autenticación' };
    }
  };

  const logout = () => {
    setUser(null);
    setEmpresa(null);
    localStorage.removeItem('prevantis_user');
  };

  const refreshEmpresa = async () => {
    if (user?.empresa_id) {
      await fetchEmpresa(user.empresa_id);
    }
  };

  const value: AuthContextType = {
    user,
    empresa,
    loading,
    login,
    logout,
    isSuperAdmin: user?.tipo === 'superadmin',
    isEmpresa: user?.tipo === 'empresa',
    refreshEmpresa
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth debe usarse dentro de un AuthProvider');
  }
  return context;
};
