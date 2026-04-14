import { useEffect, useState } from 'react';
import { Layout } from '@/components/layout/Layout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { supabase } from '@/lib/supabaseClient';
import type { Empresa, PlanType } from '@/types';
import { PLANES } from '@/types';
import { 
  Building2, 
  Plus, 
  Search, 
  Edit2, 
  Users,
  Car
} from 'lucide-react';
import { cn } from '@/lib/utils';

export const Empresas: React.FC = () => {
  const [empresas, setEmpresas] = useState<Empresa[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingEmpresa, setEditingEmpresa] = useState<Empresa | null>(null);
  
  // Form state
  const [formData, setFormData] = useState({
    nombre: '',
    email: '',
    password: '',
    plan_id: 'inicial' as PlanType,
    estado: 'activo' as 'activo' | 'suspendido'
  });

  useEffect(() => {
    fetchEmpresas();
  }, []);

  const fetchEmpresas = async () => {
    try {
      const { data, error } = await supabase
        .from('empresas')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      setEmpresas((data || []) as Empresa[]);
    } catch (error) {
      console.error('Error fetching empresas:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      if (editingEmpresa) {
        const updateData: any = {
          nombre: formData.nombre,
          email: formData.email,
          plan_id: formData.plan_id,
          estado: formData.estado,
        };
        if (formData.password) {
          updateData.password = formData.password;
        }
        
        const { error } = await supabase
          .from('empresas')
          .update(updateData)
          .eq('id', editingEmpresa.id);
        
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('empresas')
          .insert([{
            nombre: formData.nombre,
            email: formData.email,
            password: formData.password,
            plan_id: formData.plan_id,
            estado: formData.estado
          }]);
        
        if (error) throw error;
      }
      
      setDialogOpen(false);
      resetForm();
      fetchEmpresas();
    } catch (error) {
      console.error('Error saving empresa:', error);
      alert('Error al guardar la empresa');
    }
  };

  const toggleEstado = async (empresa: Empresa) => {
    const nuevoEstado = empresa.estado === 'activo' ? 'suspendido' : 'activo';
    
    try {
      const { error } = await supabase
        .from('empresas')
        .update({ estado: nuevoEstado })
        .eq('id', empresa.id);
      
      if (error) throw error;
      fetchEmpresas();
    } catch (error) {
      console.error('Error toggling estado:', error);
    }
  };

  const resetForm = () => {
    setFormData({
      nombre: '',
      email: '',
      password: '',
      plan_id: 'inicial',
      estado: 'activo'
    });
    setEditingEmpresa(null);
  };

  const openEditDialog = (empresa: Empresa) => {
    setEditingEmpresa(empresa);
    setFormData({
      nombre: empresa.nombre,
      email: empresa.email,
      password: '',
      plan_id: empresa.plan_id,
      estado: empresa.estado
    });
    setDialogOpen(true);
  };

  const filteredEmpresas = empresas.filter(empresa =>
    empresa.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
    empresa.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getPlanBadgeColor = (plan: PlanType) => {
    switch (plan) {
      case 'inicial': return 'bg-slate-100 text-slate-700';
      case 'profesional': return 'bg-blue-100 text-blue-700';
      case 'corporativo': return 'bg-purple-100 text-purple-700';
    }
  };

  return (
    <Layout requireAuth requireSuperAdmin>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#1e293b]">Gestión de Empresas</h1>
            <p className="text-slate-500">Administrar clientes y sus planes</p>
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button 
                className="bg-[#1e293b] hover:bg-slate-800"
                onClick={resetForm}
              >
                <Plus className="w-4 h-4 mr-2" />
                Nueva Empresa
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>
                  {editingEmpresa ? 'Editar Empresa' : 'Nueva Empresa'}
                </DialogTitle>
                <DialogDescription>
                  {editingEmpresa 
                    ? 'Modifica los datos de la empresa' 
                    : 'Completa los datos para crear una nueva empresa'}
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit}>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="nombre">Nombre de la Empresa</Label>
                    <Input
                      id="nombre"
                      value={formData.nombre}
                      onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                      placeholder="Empresa S.A."
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">Correo Electrónico</Label>
                    <Input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="empresa@ejemplo.com"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="password">
                      Contraseña {editingEmpresa && '(dejar en blanco para mantener)'}
                    </Label>
                    <Input
                      id="password"
                      type="password"
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      placeholder="••••••••"
                      required={!editingEmpresa}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="plan">Plan</Label>
                    <Select 
                      value={formData.plan_id} 
                      onValueChange={(v) => setFormData({ ...formData, plan_id: v as PlanType })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="inicial">Inicial (10 emp / 2 veh)</SelectItem>
                        <SelectItem value="profesional">Profesional (50 emp / 15 veh)</SelectItem>
                        <SelectItem value="corporativo">Corporativo (Ilimitado)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  {editingEmpresa && (
                    <div className="flex items-center justify-between">
                      <Label htmlFor="estado">Estado de la Cuenta</Label>
                      <div className="flex items-center gap-2">
                        <Switch
                          id="estado"
                          checked={formData.estado === 'activo'}
                          onCheckedChange={(checked) => 
                            setFormData({ ...formData, estado: checked ? 'activo' : 'suspendido' })
                          }
                        />
                        <span className={cn(
                          "text-sm font-medium",
                          formData.estado === 'activo' ? 'text-green-600' : 'text-red-600'
                        )}>
                          {formData.estado === 'activo' ? 'Activo' : 'Suspendido'}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                    Cancelar
                  </Button>
                  <Button type="submit" className="bg-[#1e293b] hover:bg-slate-800">
                    {editingEmpresa ? 'Guardar Cambios' : 'Crear Empresa'}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input
            placeholder="Buscar por nombre o email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>

        {/* Desktop Table */}
        <Card className="hidden md:block border-slate-200 shadow-sm">
          <CardContent className="p-0">
            <table className="w-full">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">Empresa</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">Plan</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">Estado</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">Límites</th>
                  <th className="text-right py-3 px-4 text-sm font-medium text-slate-600">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-500">
                      Cargando empresas...
                    </td>
                  </tr>
                ) : filteredEmpresas.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-500">
                      No se encontraron empresas
                    </td>
                  </tr>
                ) : (
                  filteredEmpresas.map((empresa) => (
                    <tr key={empresa.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 bg-slate-100 rounded-lg flex items-center justify-center">
                            <Building2 className="w-4 h-4 text-slate-500" />
                          </div>
                          <div>
                            <p className="font-medium text-[#1e293b]">{empresa.nombre}</p>
                            <p className="text-sm text-slate-500">{empresa.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className={cn("px-2.5 py-1 rounded-full text-xs font-medium", getPlanBadgeColor(empresa.plan_id))}>
                          {PLANES[empresa.plan_id].nombre}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={empresa.estado === 'activo'}
                            onCheckedChange={() => toggleEstado(empresa)}
                          />
                          <span className={cn(
                            "text-sm",
                            empresa.estado === 'activo' ? 'text-green-600' : 'text-red-600'
                          )}>
                            {empresa.estado === 'activo' ? 'Activo' : 'Suspendido'}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3 text-sm text-slate-500">
                          <span className="flex items-center gap-1">
                            <Users className="w-3.5 h-3.5" />
                            {PLANES[empresa.plan_id].maxEmpleados === Infinity 
                              ? '∞' 
                              : PLANES[empresa.plan_id].maxEmpleados}
                          </span>
                          <span className="flex items-center gap-1">
                            <Car className="w-3.5 h-3.5" />
                            {PLANES[empresa.plan_id].maxVehiculos === Infinity 
                              ? '∞' 
                              : PLANES[empresa.plan_id].maxVehiculos}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openEditDialog(empresa)}
                        >
                          <Edit2 className="w-4 h-4" />
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </CardContent>
        </Card>

        {/* Mobile Cards */}
        <div className="md:hidden space-y-3">
          {loading ? (
            <Card className="border-slate-200">
              <CardContent className="py-8 text-center text-slate-500">
                Cargando empresas...
              </CardContent>
            </Card>
          ) : filteredEmpresas.length === 0 ? (
            <Card className="border-slate-200">
              <CardContent className="py-8 text-center text-slate-500">
                No se encontraron empresas
              </CardContent>
            </Card>
          ) : (
            filteredEmpresas.map((empresa) => (
              <Card key={empresa.id} className="border-slate-200 shadow-sm">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-slate-100 rounded-lg flex items-center justify-center">
                        <Building2 className="w-5 h-5 text-slate-500" />
                      </div>
                      <div>
                        <p className="font-medium text-[#1e293b]">{empresa.nombre}</p>
                        <p className="text-sm text-slate-500">{empresa.email}</p>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => openEditDialog(empresa)}
                    >
                      <Edit2 className="w-4 h-4" />
                    </Button>
                  </div>
                  
                  <div className="mt-4 flex items-center justify-between">
                    <span className={cn("px-2.5 py-1 rounded-full text-xs font-medium", getPlanBadgeColor(empresa.plan_id))}>
                      {PLANES[empresa.plan_id].nombre}
                    </span>
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={empresa.estado === 'activo'}
                        onCheckedChange={() => toggleEstado(empresa)}
                      />
                      <span className={cn(
                        "text-sm",
                        empresa.estado === 'activo' ? 'text-green-600' : 'text-red-600'
                      )}>
                        {empresa.estado === 'activo' ? 'Activo' : 'Suspendido'}
                      </span>
                    </div>
                  </div>
                  
                  <div className="mt-3 pt-3 border-t border-slate-100 flex items-center gap-4 text-sm text-slate-500">
                    <span className="flex items-center gap-1">
                      <Users className="w-4 h-4" />
                      {PLANES[empresa.plan_id].maxEmpleados === Infinity 
                        ? '∞ empleados' 
                        : `${PLANES[empresa.plan_id].maxEmpleados} emp`}
                    </span>
                    <span className="flex items-center gap-1">
                      <Car className="w-4 h-4" />
                      {PLANES[empresa.plan_id].maxVehiculos === Infinity 
                        ? '∞ vehículos' 
                        : `${PLANES[empresa.plan_id].maxVehiculos} veh`}
                    </span>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
    </Layout>
  );
};
