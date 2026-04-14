import { Layout } from '@/components/layout/Layout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Check, Users, Car, Zap, Building2, Infinity as InfinityIcon } from 'lucide-react';
import { PLANES } from '@/types';
import { cn } from '@/lib/utils';

const planDetails = [
  {
    key: 'inicial' as const,
    icon: Zap,
    color: 'bg-slate-500',
    features: [
      'Hasta 10 empleados',
      'Hasta 2 vehículos',
      'Almacenamiento 5GB',
      'Soporte por email',
      'Reportes básicos'
    ],
    notIncluded: [
      'API access',
      'Soporte prioritario',
      'Personalización'
    ]
  },
  {
    key: 'profesional' as const,
    icon: Building2,
    color: 'bg-blue-500',
    popular: true,
    features: [
      'Hasta 50 empleados',
      'Hasta 15 vehículos',
      'Almacenamiento 25GB',
      'Soporte prioritario',
      'Reportes avanzados',
      'Notificaciones automáticas'
    ],
    notIncluded: [
      'API access',
      'Personalización completa'
    ]
  },
  {
    key: 'corporativo' as const,
    icon: InfinityIcon,
    color: 'bg-purple-500',
    features: [
      'Empleados ilimitados',
      'Vehículos ilimitados',
      'Almacenamiento ilimitado',
      'Soporte 24/7 dedicado',
      'Reportes personalizados',
      'API access completo',
      'Personalización de marca',
      'SLA garantizado'
    ],
    notIncluded: []
  }
];

export const Planes: React.FC = () => {
  return (
    <Layout requireAuth requireSuperAdmin>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-[#1e293b]">Planes y Precios</h1>
          <p className="text-slate-500">Información de los planes disponibles</p>
        </div>

        {/* Plans Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {planDetails.map((plan) => {
            const Icon = plan.icon;
            const planInfo = PLANES[plan.key];
            
            return (
              <Card 
                key={plan.key} 
                className={cn(
                  "border-slate-200 shadow-sm relative overflow-hidden",
                  plan.popular && "border-blue-300 shadow-md"
                )}
              >
                {plan.popular && (
                  <div className="absolute top-0 right-0 bg-blue-500 text-white text-xs font-medium px-3 py-1 rounded-bl-lg">
                    Más Popular
                  </div>
                )}
                
                <CardHeader className="pb-4">
                  <div className={cn("w-12 h-12 rounded-lg flex items-center justify-center mb-4", plan.color)}>
                    <Icon className="w-6 h-6 text-white" />
                  </div>
                  <CardTitle className="text-xl text-[#1e293b]">{planInfo.nombre}</CardTitle>
                  <CardDescription>
                    <span className="text-3xl font-bold text-[#1e293b]">${planInfo.precio}</span>
                    <span className="text-slate-500">/mes</span>
                  </CardDescription>
                </CardHeader>
                
                <CardContent className="space-y-4">
                  {/* Limits */}
                  <div className="flex items-center gap-4 py-3 border-y border-slate-100">
                    <div className="flex items-center gap-2">
                      <Users className="w-4 h-4 text-slate-400" />
                      <span className="text-sm">
                        {planInfo.maxEmpleados === Infinity 
                          ? 'Ilimitados' 
                          : `${planInfo.maxEmpleados} emp`}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Car className="w-4 h-4 text-slate-400" />
                      <span className="text-sm">
                        {planInfo.maxVehiculos === Infinity 
                          ? 'Ilimitados' 
                          : `${planInfo.maxVehiculos} veh`}
                      </span>
                    </div>
                  </div>
                  
                  {/* Features */}
                  <ul className="space-y-2">
                    {plan.features.map((feature, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <Check className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                        <span className="text-sm text-slate-600">{feature}</span>
                      </li>
                    ))}
                    {plan.notIncluded.map((feature, idx) => (
                      <li key={idx} className="flex items-start gap-2 opacity-50">
                        <span className="w-4 h-4 rounded-full border border-slate-300 flex-shrink-0 mt-0.5" />
                        <span className="text-sm text-slate-400">{feature}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Comparison Table */}
        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg text-[#1e293b]">Comparación de Planes</CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full min-w-[600px]">
              <thead>
                <tr className="border-b border-slate-200">
                  <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">Característica</th>
                  <th className="text-center py-3 px-4 text-sm font-medium text-slate-600">Inicial</th>
                  <th className="text-center py-3 px-4 text-sm font-medium text-slate-600">Profesional</th>
                  <th className="text-center py-3 px-4 text-sm font-medium text-slate-600">Corporativo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="py-3 px-4 text-sm text-slate-600">Empleados</td>
                  <td className="py-3 px-4 text-center text-sm">10</td>
                  <td className="py-3 px-4 text-center text-sm">50</td>
                  <td className="py-3 px-4 text-center text-sm font-medium text-green-600">Ilimitado</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 text-sm text-slate-600">Vehículos</td>
                  <td className="py-3 px-4 text-center text-sm">2</td>
                  <td className="py-3 px-4 text-center text-sm">15</td>
                  <td className="py-3 px-4 text-center text-sm font-medium text-green-600">Ilimitado</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 text-sm text-slate-600">Almacenamiento</td>
                  <td className="py-3 px-4 text-center text-sm">5 GB</td>
                  <td className="py-3 px-4 text-center text-sm">25 GB</td>
                  <td className="py-3 px-4 text-center text-sm font-medium text-green-600">Ilimitado</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 text-sm text-slate-600">Soporte</td>
                  <td className="py-3 px-4 text-center text-sm">Email</td>
                  <td className="py-3 px-4 text-center text-sm">Prioritario</td>
                  <td className="py-3 px-4 text-center text-sm font-medium text-green-600">24/7 Dedicado</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 text-sm text-slate-600">API Access</td>
                  <td className="py-3 px-4 text-center text-sm">
                    <span className="text-slate-400">—</span>
                  </td>
                  <td className="py-3 px-4 text-center text-sm">
                    <span className="text-slate-400">—</span>
                  </td>
                  <td className="py-3 px-4 text-center text-sm">
                    <Check className="w-4 h-4 text-green-500 mx-auto" />
                  </td>
                </tr>
                <tr>
                  <td className="py-3 px-4 text-sm text-slate-600">Personalización</td>
                  <td className="py-3 px-4 text-center text-sm">
                    <span className="text-slate-400">—</span>
                  </td>
                  <td className="py-3 px-4 text-center text-sm">
                    <span className="text-slate-400">Básica</span>
                  </td>
                  <td className="py-3 px-4 text-center text-sm">
                    <Check className="w-4 h-4 text-green-500 mx-auto" />
                  </td>
                </tr>
              </tbody>
            </table>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};
