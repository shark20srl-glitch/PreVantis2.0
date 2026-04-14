import { useEffect, useState } from 'react';
import { Layout } from '@/components/layout/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { supabase } from '@/lib/supabaseClient';
import { 
  Building2, 
  Users, 
  Car, 
  FileText, 
  TrendingUp,
  AlertCircle,
  CheckCircle2
} from 'lucide-react';

interface Stats {
  totalEmpresas: number;
  empresasActivas: number;
  empresasSuspendidas: number;
  totalEmpleados: number;
  totalVehiculos: number;
  totalDocumentos: number;
}

export const AdminDashboard: React.FC = () => {
  const [stats, setStats] = useState<Stats>({
    totalEmpresas: 0,
    empresasActivas: 0,
    empresasSuspendidas: 0,
    totalEmpleados: 0,
    totalVehiculos: 0,
    totalDocumentos: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      // Contar empresas
      const { data: empresas } = await supabase
        .from('empresas')
        .select('estado');
      
      const empresasData = empresas || [];
      const totalEmpresas = empresasData.length;
      const empresasActivas = empresasData.filter((e: any) => e.estado === 'activo').length;
      const empresasSuspendidas = empresasData.filter((e: any) => e.estado === 'suspendido').length;

      // Contar empleados
      const { count: totalEmpleados } = await supabase
        .from('empleados')
        .select('*', { count: 'exact', head: true });

      // Contar vehículos
      const { count: totalVehiculos } = await supabase
        .from('vehiculos')
        .select('*', { count: 'exact', head: true });

      // Contar documentos
      const { count: totalDocumentos } = await supabase
        .from('documentos')
        .select('*', { count: 'exact', head: true });

      setStats({
        totalEmpresas,
        empresasActivas,
        empresasSuspendidas,
        totalEmpleados: totalEmpleados || 0,
        totalVehiculos: totalVehiculos || 0,
        totalDocumentos: totalDocumentos || 0
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    {
      title: 'Total Empresas',
      value: stats.totalEmpresas,
      icon: Building2,
      color: 'bg-blue-500',
      trend: '+12%'
    },
    {
      title: 'Empresas Activas',
      value: stats.empresasActivas,
      icon: CheckCircle2,
      color: 'bg-green-500',
      subtitle: `${stats.empresasSuspendidas} suspendidas`
    },
    {
      title: 'Total Empleados',
      value: stats.totalEmpleados,
      icon: Users,
      color: 'bg-purple-500'
    },
    {
      title: 'Total Vehículos',
      value: stats.totalVehiculos,
      icon: Car,
      color: 'bg-orange-500'
    },
    {
      title: 'Documentos',
      value: stats.totalDocumentos,
      icon: FileText,
      color: 'bg-cyan-500'
    }
  ];

  return (
    <Layout requireAuth requireSuperAdmin>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#1e293b]">Panel de Administración</h1>
            <p className="text-slate-500">Gestión centralizada de la plataforma</p>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
          {statCards.map((stat, index) => {
            const Icon = stat.icon;
            return (
              <Card key={index} className="border-slate-200 shadow-sm hover:shadow-md transition-shadow">
                <CardContent className="p-5">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm text-slate-500">{stat.title}</p>
                      <p className="text-2xl font-bold text-[#1e293b] mt-1">
                        {loading ? '-' : stat.value}
                      </p>
                      {stat.subtitle && (
                        <p className="text-xs text-slate-400 mt-1">{stat.subtitle}</p>
                      )}
                      {stat.trend && (
                        <div className="flex items-center gap-1 mt-1">
                          <TrendingUp className="w-3 h-3 text-green-500" />
                          <span className="text-xs text-green-500">{stat.trend}</span>
                        </div>
                      )}
                    </div>
                    <div className={`${stat.color} p-2.5 rounded-lg`}>
                      <Icon className="w-5 h-5 text-white" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="border-slate-200 shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg text-[#1e293b]">Acciones Rápidas</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <a 
                href="/admin/empresas" 
                className="flex items-center gap-3 p-3 rounded-lg bg-slate-50 hover:bg-slate-100 transition-colors"
              >
                <div className="w-10 h-10 bg-[#1e293b] rounded-lg flex items-center justify-center">
                  <Building2 className="w-5 h-5 text-white" />
                </div>
                <div className="flex-1">
                  <p className="font-medium text-[#1e293b]">Gestionar Empresas</p>
                  <p className="text-sm text-slate-500">Crear, editar y suspender empresas</p>
                </div>
              </a>
              <a 
                href="/admin/planes" 
                className="flex items-center gap-3 p-3 rounded-lg bg-slate-50 hover:bg-slate-100 transition-colors"
              >
                <div className="w-10 h-10 bg-green-600 rounded-lg flex items-center justify-center">
                  <TrendingUp className="w-5 h-5 text-white" />
                </div>
                <div className="flex-1">
                  <p className="font-medium text-[#1e293b]">Ver Planes</p>
                  <p className="text-sm text-slate-500">Información de planes y límites</p>
                </div>
              </a>
            </CardContent>
          </Card>

          <Card className="border-slate-200 shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg text-[#1e293b]">Estado del Sistema</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="w-5 h-5 text-green-600" />
                    <span className="text-sm font-medium text-green-800">Base de Datos</span>
                  </div>
                  <span className="text-xs text-green-600 font-medium">Operativa</span>
                </div>
                <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="w-5 h-5 text-green-600" />
                    <span className="text-sm font-medium text-green-800">API</span>
                  </div>
                  <span className="text-xs text-green-600 font-medium">Operativa</span>
                </div>
                <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <AlertCircle className="w-5 h-5 text-blue-600" />
                    <span className="text-sm font-medium text-blue-800">Versión</span>
                  </div>
                  <span className="text-xs text-blue-600 font-medium">v1.0.0</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
};
