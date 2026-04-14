import { useEffect, useState } from 'react';
import { Layout } from '@/components/layout/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabaseClient';
import type { MetricasSemáforo, DocumentoConEstado, EstadoDocumento } from '@/types';
import { 
  AlertCircle, 
  CheckCircle2, 
  Clock, 
  FileText,
  Users,
  Car,
  Calendar
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { format, differenceInDays, isPast } from 'date-fns';
import { es } from 'date-fns/locale';

export const Dashboard: React.FC = () => {
  const { user, empresa } = useAuth();
  const [metricas, setMetricas] = useState<MetricasSemáforo>({
    vencidos: 0,
    proximos: 0,
    aldia: 0,
    total: 0
  });
  const [documentosRecientes, setDocumentosRecientes] = useState<DocumentoConEstado[]>([]);
  const [stats, setStats] = useState({
    totalEmpleados: 0,
    totalVehiculos: 0
  });
  const [filtroActivo, setFiltroActivo] = useState<EstadoDocumento | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user?.empresa_id) {
      fetchData();
    }
  }, [user]);

  const fetchData = async () => {
    try {
      // Obtener documentos con relaciones
      const { data: docs } = await supabase
        .from('documentos')
        .select('*, empleado:empleados(nombre, dni), vehiculo:vehiculos(patente, modelo, marca)')
        .eq('empresa_id', user?.empresa_id)
        .order('fecha_vencimiento', { ascending: true });

      // Procesar documentos con estado
      const documentosProcesados: DocumentoConEstado[] = (docs || []).map((doc: any) => {
        const fechaVenc = new Date(doc.fecha_vencimiento);
        const hoy = new Date();
        const diasRestantes = differenceInDays(fechaVenc, hoy);
        
        let estado: EstadoDocumento;
        if (isPast(fechaVenc) && diasRestantes < 0) {
          estado = 'vencido';
        } else if (diasRestantes <= 30) {
          estado = 'proximo';
        } else {
          estado = 'aldia';
        }

        return { ...doc, estado, diasRestantes };
      });

      const vencidos = documentosProcesados.filter((d: any) => d.estado === 'vencido').length;
      const proximos = documentosProcesados.filter((d: any) => d.estado === 'proximo').length;
      const aldia = documentosProcesados.filter((d: any) => d.estado === 'aldia').length;

      setMetricas({
        vencidos,
        proximos,
        aldia,
        total: documentosProcesados.length
      });

      setDocumentosRecientes(documentosProcesados.slice(0, 5));

      // Contar empleados
      const { count: empleadosCount } = await supabase
        .from('empleados')
        .select('*', { count: 'exact', head: true })
        .eq('empresa_id', user?.empresa_id);

      // Contar vehículos
      const { count: vehiculosCount } = await supabase
        .from('vehiculos')
        .select('*', { count: 'exact', head: true })
        .eq('empresa_id', user?.empresa_id);

      setStats({
        totalEmpleados: empleadosCount || 0,
        totalVehiculos: vehiculosCount || 0
      });

    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const semaforoCards = [
    {
      key: 'vencido' as const,
      title: 'Vencidos',
      value: metricas.vencidos,
      icon: AlertCircle,
      color: 'bg-red-500',
      bgColor: 'bg-red-50',
      textColor: 'text-red-700',
      borderColor: 'border-red-200',
      description: 'Requieren atención inmediata'
    },
    {
      key: 'proximo' as const,
      title: 'Próximos a Vencer',
      value: metricas.proximos,
      icon: Clock,
      color: 'bg-amber-500',
      bgColor: 'bg-amber-50',
      textColor: 'text-amber-700',
      borderColor: 'border-amber-200',
      description: 'Vencen en los próximos 30 días'
    },
    {
      key: 'aldia' as const,
      title: 'Al Día',
      value: metricas.aldia,
      icon: CheckCircle2,
      color: 'bg-green-500',
      bgColor: 'bg-green-50',
      textColor: 'text-green-700',
      borderColor: 'border-green-200',
      description: 'Vigentes por más de 30 días'
    }
  ];

  const documentosFiltrados = filtroActivo 
    ? documentosRecientes.filter((d: any) => d.estado === filtroActivo)
    : documentosRecientes;

  return (
    <Layout requireAuth>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#1e293b]">Dashboard</h1>
            <p className="text-slate-500">
              Bienvenido, {empresa?.nombre}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-slate-500">Plan:</span>
            <span className="px-3 py-1 bg-[#1e293b] text-white text-sm font-medium rounded-full">
              {empresa?.plan_id === 'inicial' ? 'Inicial' : 
               empresa?.plan_id === 'profesional' ? 'Profesional' : 'Corporativo'}
            </span>
          </div>
        </div>

        {/* Semáforo - Cards de Métricas */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {semaforoCards.map((card) => {
            const Icon = card.icon;
            const isActive = filtroActivo === card.key;
            
            return (
              <button
                key={card.key}
                onClick={() => setFiltroActivo(isActive ? null : card.key)}
                className={cn(
                  "text-left rounded-xl border-2 p-5 transition-all duration-200 hover:shadow-md",
                  isActive 
                    ? `${card.bgColor} ${card.borderColor} shadow-md` 
                    : 'bg-white border-slate-200 hover:border-slate-300'
                )}
              >
                <div className="flex items-start justify-between">
                  <div>
                    <p className={cn("text-sm font-medium", card.textColor)}>
                      {card.title}
                    </p>
                    <p className="text-3xl font-bold text-[#1e293b] mt-1">
                      {loading ? '-' : card.value}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      {card.description}
                    </p>
                  </div>
                  <div className={cn(`${card.color} p-2.5 rounded-lg`)}>
                    <Icon className="w-5 h-5 text-white" />
                  </div>
                </div>
                {isActive && (
                  <div className="mt-3 pt-3 border-t border-current border-opacity-20">
                    <span className="text-xs font-medium">Toque para quitar filtro</span>
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="border-slate-200 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                  <FileText className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-sm text-slate-500">Total Docs</p>
                  <p className="text-xl font-bold text-[#1e293b]">{metricas.total}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="border-slate-200 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                  <Users className="w-5 h-5 text-purple-600" />
                </div>
                <div>
                  <p className="text-sm text-slate-500">Empleados</p>
                  <p className="text-xl font-bold text-[#1e293b]">{stats.totalEmpleados}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="border-slate-200 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
                  <Car className="w-5 h-5 text-orange-600" />
                </div>
                <div>
                  <p className="text-sm text-slate-500">Vehículos</p>
                  <p className="text-xl font-bold text-[#1e293b]">{stats.totalVehiculos}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="border-slate-200 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                  <Calendar className="w-5 h-5 text-green-600" />
                </div>
                <div>
                  <p className="text-sm text-slate-500">Este Mes</p>
                  <p className="text-xl font-bold text-[#1e293b]">
                    {documentosRecientes.filter((d: any) => d.estado === 'proximo').length}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Documentos Recientes */}
        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg text-[#1e293b]">
                {filtroActivo 
                  ? `Documentos ${filtroActivo === 'vencido' ? 'Vencidos' : filtroActivo === 'proximo' ? 'Próximos a Vencer' : 'Al Día'}`
                  : 'Documentos Recientes'
                }
              </CardTitle>
              {filtroActivo && (
                <button 
                  onClick={() => setFiltroActivo(null)}
                  className="text-sm text-slate-500 hover:text-[#1e293b]"
                >
                  Ver todos
                </button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">Documento</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">Asignado a</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">Vencimiento</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-slate-500">
                        Cargando documentos...
                      </td>
                    </tr>
                  ) : documentosFiltrados.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-slate-500">
                        No hay documentos para mostrar
                      </td>
                    </tr>
                  ) : (
                    documentosFiltrados.map((doc: any) => (
                      <tr key={doc.id} className="hover:bg-slate-50">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <FileText className="w-4 h-4 text-slate-400" />
                            <span className="text-sm text-[#1e293b]">{doc.tipo_documento}</span>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <span className="text-sm text-slate-600">
                            {doc.empleado?.nombre || doc.vehiculo?.patente || '—'}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <span className="text-sm text-slate-600">
                            {format(new Date(doc.fecha_vencimiento), 'dd/MM/yyyy', { locale: es })}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <span className={cn(
                            "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium",
                            doc.estado === 'vencido' && "bg-red-100 text-red-700",
                            doc.estado === 'proximo' && "bg-amber-100 text-amber-700",
                            doc.estado === 'aldia' && "bg-green-100 text-green-700"
                          )}>
                            {doc.estado === 'vencido' && <AlertCircle className="w-3 h-3" />}
                            {doc.estado === 'proximo' && <Clock className="w-3 h-3" />}
                            {doc.estado === 'aldia' && <CheckCircle2 className="w-3 h-3" />}
                            {doc.estado === 'vencido' ? 'Vencido' : 
                             doc.estado === 'proximo' ? `En ${doc.diasRestantes} días` : 'Al día'}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden space-y-3">
              {loading ? (
                <p className="text-center text-slate-500 py-4">Cargando documentos...</p>
              ) : documentosFiltrados.length === 0 ? (
                <p className="text-center text-slate-500 py-4">No hay documentos para mostrar</p>
              ) : (
                documentosFiltrados.map((doc: any) => (
                  <div 
                    key={doc.id} 
                    className="p-4 bg-slate-50 rounded-lg border border-slate-100"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2">
                        <FileText className="w-4 h-4 text-slate-400" />
                        <span className="font-medium text-[#1e293b]">{doc.tipo_documento}</span>
                      </div>
                      <span className={cn(
                        "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium",
                        doc.estado === 'vencido' && "bg-red-100 text-red-700",
                        doc.estado === 'proximo' && "bg-amber-100 text-amber-700",
                        doc.estado === 'aldia' && "bg-green-100 text-green-700"
                      )}>
                        {doc.estado === 'vencido' ? 'Vencido' : 
                         doc.estado === 'proximo' ? `En ${doc.diasRestantes}d` : 'Al día'}
                      </span>
                    </div>
                    <div className="mt-2 text-sm text-slate-500">
                      <p>{doc.empleado?.nombre || doc.vehiculo?.patente || 'Sin asignar'}</p>
                      <p className="flex items-center gap-1 mt-1">
                        <Calendar className="w-3 h-3" />
                        Vence: {format(new Date(doc.fecha_vencimiento), 'dd/MM/yyyy', { locale: es })}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};
