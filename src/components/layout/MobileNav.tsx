import React from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { NavLink, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Building2, 
  Users, 
  Car, 
  FileText, 
  Shield 
} from 'lucide-react';
import { cn } from '@/lib/utils';

export const MobileNav: React.FC = () => {
  const { isSuperAdmin } = useAuth();
  const location = useLocation();

  const adminLinks = [
    { to: '/admin', icon: LayoutDashboard, label: 'Inicio' },
    { to: '/admin/empresas', icon: Building2, label: 'Empresas' },
    { to: '/admin/planes', icon: Shield, label: 'Planes' },
  ];

  const empresaLinks = [
    { to: '/dashboard', icon: LayoutDashboard, label: 'Inicio' },
    { to: '/empleados', icon: Users, label: 'Empleados' },
    { to: '/vehiculos', icon: Car, label: 'Vehículos' },
    { to: '/documentos', icon: FileText, label: 'Docs' },
  ];

  const links = isSuperAdmin ? adminLinks : empresaLinks;

  return (
    <nav className="bg-white border-t border-slate-200 px-2 py-2">
      <div className="flex justify-around items-center">
        {links.map((link) => {
          const Icon = link.icon;
          const isActive = location.pathname === link.to;
          
          return (
            <NavLink
              key={link.to}
              to={link.to}
              className={cn(
                'flex flex-col items-center gap-1 px-3 py-2 rounded-lg transition-all duration-200',
                isActive
                  ? 'text-[#1e293b]'
                  : 'text-slate-400 hover:text-slate-600'
              )}
            >
              <Icon className={cn('w-5 h-5', isActive && 'stroke-[2.5px]')} />
              <span className="text-[10px] font-medium">{link.label}</span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
};
