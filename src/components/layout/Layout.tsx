import React from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Navigate } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { MobileNav } from './MobileNav';
import { Loader2 } from 'lucide-react';

interface LayoutProps {
  children: React.ReactNode;
  requireAuth?: boolean;
  requireSuperAdmin?: boolean;
}

export const Layout: React.FC<LayoutProps> = ({ 
  children, 
  requireAuth = true,
  requireSuperAdmin = false 
}) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f8fafc]">
        <Loader2 className="w-8 h-8 animate-spin text-[#1e293b]" />
      </div>
    );
  }

  if (requireAuth && !user) {
    return <Navigate to="/login" replace />;
  }

  if (requireSuperAdmin && user?.tipo !== 'superadmin') {
    return <Navigate to="/dashboard" replace />;
  }

  if (requireAuth && user?.tipo === 'empresa') {
    // Verificar si la empresa está suspendida
    // Esto se maneja en el contexto de auth
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] flex">
      {/* Sidebar Desktop */}
      <div className="hidden lg:block">
        <Sidebar />
      </div>

      {/* Contenido Principal */}
      <div className="flex-1 flex flex-col min-h-screen lg:ml-64">
        {/* Header Mobile */}
        <header className="lg:hidden bg-white border-b border-slate-200 sticky top-0 z-40">
          <div className="flex items-center justify-between px-4 h-14">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-[#1e293b] rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">P</span>
              </div>
              <span className="font-semibold text-[#1e293b]">PrevantisPro</span>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 p-4 lg:p-8 pb-24 lg:pb-8">
          {children}
        </main>

        {/* Navegación Mobile */}
        <div className="lg:hidden fixed bottom-0 left-0 right-0 z-50">
          <MobileNav />
        </div>
      </div>
    </div>
  );
};
