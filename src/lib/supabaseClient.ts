import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Helper para verificar conexión
export const checkSupabaseConnection = async () => {
  try {
    const { error } = await supabase.from('empresas').select('count');
    if (error) throw error;
    return { connected: true, error: null };
  } catch (error) {
    return { connected: false, error };
  }
};

// Helpers para autenticación personalizada (fuera de Auth de Supabase)
export const loginEmpresa = async (email: string, password: string) => {
  const { data, error } = await supabase
    .from('empresas')
    .select('*')
    .eq('email', email)
    .eq('password', password)
    .single();
  
  if (error || !data) {
    return { user: null, error: 'Credenciales inválidas' };
  }
  
  const empresa = data as any;
  
  if (empresa.estado === 'suspendido') {
    return { user: null, error: 'Cuenta suspendida. Contacte al administrador.' };
  }
  
  return { 
    user: { 
      id: empresa.id, 
      email: empresa.email, 
      tipo: 'empresa' as const,
      empresa_id: empresa.id,
      nombre: empresa.nombre
    }, 
    error: null 
  };
};

export const loginSuperAdmin = async (email: string, password: string) => {
  // Super admin hardcoded para demo (en producción usar tabla de admins)
  if (email === 'admin@prevantis.pro' && password === 'Admin123!') {
    return {
      user: {
        id: 'superadmin',
        email: 'admin@prevantis.pro',
        tipo: 'superadmin' as const,
        nombre: 'Super Administrador'
      },
      error: null
    };
  }
  return { user: null, error: 'Credenciales inválidas' };
};
