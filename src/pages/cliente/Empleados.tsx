import { useEffect, useState } from 'react';
import { Layout } from '@/components/layout/Layout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabaseClient';
import type { Empleado } from '@/types';
import { PLANES } from '@/types';
import { 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  AlertCircle,
  Briefcase,
  CreditCard
} from 'lucide-react';

export const Empleados: React.FC = () => {
  const { user, empresa } = useAuth();
  const [empleados, setEmpleados] = useState<Empleado[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingEmpleado, setEditingEmpleado] = useState<Empleado | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [empleadoToDelete, setEmpleadoToDelete] = useState<Empleado | null>(null);
  const [error, setError] = useState('');
  
  // Form state
  const [formData, setFormData] = useState({
    nombre: '',
    dni: '',
    puesto: ''
  });

  const maxEmpleados = empresa ? PLANES[empresa.plan_id].maxEmpleados : 0;
  const puedeAgregar = maxEmpleados === Infinity || empleados.length < maxEmpleados;

  useEffect(() => {
    if (user?.empresa_id) {
      fetchEmpleados();
    }
  }, [user]);

  const fetchEmpleados = async () => {
    try {
      const { data, error } = await supabase
        .from('empleados')
        .select('*')
        .eq('empresa_id', user?.empresa_id)
        .order('nombre', { ascending: true });
      
      if (error) throw error;
      setEmpleados((data || []) as Empleado[]);
    } catch (error) {
      console.error('Error fetching empleados:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    if (!puedeAgregar && !editingEmpleado) {
      setError('Has alcanzado el límite de empleados de tu plan');
      return;
    }
    
    try {
      if (editingEmpleado) {
        const { error } = await supabase
          .from('empleados')
          .update({
            nombre: formData.nombre,
            dni: formData.dni,
            puesto: formData.puesto
          })
          .eq('id', editingEmpleado.id);
        
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('empleados')
          .insert([{
            empresa_id: user?.empresa_id,
            nombre: formData.nombre,
            dni: formData.dni,
            puesto: formData.puesto
          }]);
        
        if (error) throw error;
      }
      
      setDialogOpen(false);
      resetForm();
      fetchEmpleados();
    } catch (error: any) {
      console.error('Error saving empleado:', error);
      setError(error.message || 'Error al guardar el empleado');
    }
  };

  const handleDelete = async () => {
    if (!empleadoToDelete) return;
    
    try {
      const { error } = await supabase
        .from('empleados')
        .delete()
        .eq('id', empleadoToDelete.id);
      
      if (error) throw error;
      setDeleteDialogOpen(false);
      setEmpleadoToDelete(null);
      fetchEmpleados();
    } catch (error) {
      console.error('Error deleting empleado:', error);
    }
  };

  const resetForm = () => {
    setFormData({ nombre: '', dni: '', puesto: '' });
    setEditingEmpleado(null);
    setError('');
  };

  const openEditDialog = (empleado: Empleado) => {
    setEditingEmpleado(empleado);
    setFormData({
      nombre: empleado.nombre,
      dni: empleado.dni,
      puesto: empleado.puesto
    });
    setDialogOpen(true);
  };

  const openDeleteDialog = (empleado: Empleado) => {
    setEmpleadoToDelete(empleado);
    setDeleteDialogOpen(true);
  };

  const filteredEmpleados = empleados.filter(emp =>
    emp.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
    emp.dni.includes(searchTerm) ||
    emp.puesto.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <Layout requireAuth>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#1e293b]">Empleados</h1>
            <p className="text-slate-500">
              {empleados.length} de {maxEmpleados === Infinity ? '∞' : maxEmpleados} empleados
            </p>
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <Button 
              className="bg-[#1e293b] hover:bg-slate-800"
              onClick={() => {
                resetForm();
                setDialogOpen(true);
              }}
              disabled={!puedeAgregar}
            >
              <Plus className="w-4 h-4 mr-2" />
              Nuevo Empleado
            </Button>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>
                  {editingEmpleado ? 'Editar Empleado' : 'Nuevo Empleado'}
                </DialogTitle>
                <DialogDescription>
                  {editingEmpleado 
                    ? 'Modifica los datos del empleado' 
                    : 'Completa los datos del nuevo empleado'}
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit}>
                <div className="space-y-4 py-4">
                  {error && (
                    <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-sm text-red-700">
                      <AlertCircle className="w-4 h-4" />
                      {error}
                    </div>
                  )}
                  <div className="space-y-2">
                    <Label htmlFor="nombre">Nombre Completo</Label>
                    <Input
                      id="nombre"
                      value={formData.nombre}
                      onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                      placeholder="Juan Pérez"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="dni">DNI / Documento</Label>
                    <Input
                      id="dni"
                      value={formData.dni}
                      onChange={(e) => setFormData({ ...formData, dni: e.target.value })}
                      placeholder="12345678"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="puesto">Puesto / Cargo</Label>
                    <Input
                      id="puesto"
                      value={formData.puesto}
                      onChange={(e) => setFormData({ ...formData, puesto: e.target.value })}
                      placeholder="Operario"
                      required
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                    Cancelar
                  </Button>
                  <Button type="submit" className="bg-[#1e293b] hover:bg-slate-800">
                    {editingEmpleado ? 'Guardar Cambios' : 'Crear Empleado'}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Plan Limit Warning */}
        {!puedeAgregar && (
          <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0" />
            <div className="flex-1">
              <p className="text-sm font-medium text-amber-800">
                Límite de empleados alcanzado
              </p>
              <p className="text-sm text-amber-700">
                Tu plan {empresa?.plan_id} permite máximo {maxEmpleados} empleados. 
                Actualiza tu plan para agregar más.
              </p>
            </div>
          </div>
        )}

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input
            placeholder="Buscar por nombre, DNI o puesto..."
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
                  <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">Empleado</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">DNI</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">Puesto</th>
                  <th className="text-right py-3 px-4 text-sm font-medium text-slate-600">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-slate-500">
                      Cargando empleados...
                    </td>
                  </tr>
                ) : filteredEmpleados.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-slate-500">
                      No se encontraron empleados
                    </td>
                  </tr>
                ) : (
                  filteredEmpleados.map((empleado) => (
                    <tr key={empleado.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 bg-slate-100 rounded-full flex items-center justify-center">
                            <span className="text-sm font-medium text-[#1e293b]">
                              {empleado.nombre.charAt(0).toUpperCase()}
                            </span>
                          </div>
                          <span className="font-medium text-[#1e293b]">{empleado.nombre}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <CreditCard className="w-4 h-4 text-slate-400" />
                          <span className="text-sm text-slate-600">{empleado.dni}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <Briefcase className="w-4 h-4 text-slate-400" />
                          <span className="text-sm text-slate-600">{empleado.puesto}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openEditDialog(empleado)}
                          >
                            <Edit2 className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
                            onClick={() => openDeleteDialog(empleado)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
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
                Cargando empleados...
              </CardContent>
            </Card>
          ) : filteredEmpleados.length === 0 ? (
            <Card className="border-slate-200">
              <CardContent className="py-8 text-center text-slate-500">
                No se encontraron empleados
              </CardContent>
            </Card>
          ) : (
            filteredEmpleados.map((empleado) => (
              <Card key={empleado.id} className="border-slate-200 shadow-sm">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center">
                        <span className="font-medium text-[#1e293b]">
                          {empleado.nombre.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <div>
                        <p className="font-medium text-[#1e293b]">{empleado.nombre}</p>
                        <p className="text-sm text-slate-500 flex items-center gap-1">
                          <Briefcase className="w-3 h-3" />
                          {empleado.puesto}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openEditDialog(empleado)}
                      >
                        <Edit2 className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-red-600"
                        onClick={() => openDeleteDialog(empleado)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                  <div className="mt-3 pt-3 border-t border-slate-100">
                    <p className="text-sm text-slate-500 flex items-center gap-2">
                      <CreditCard className="w-4 h-4" />
                      DNI: {empleado.dni}
                    </p>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>

        {/* Delete Confirmation Dialog */}
        <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Confirmar Eliminación</DialogTitle>
              <DialogDescription>
                ¿Estás seguro de que deseas eliminar a {empleadoToDelete?.nombre}? 
                Esta acción no se puede deshacer.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDeleteDialogOpen(false)}>
                Cancelar
              </Button>
              <Button 
                type="button" 
                variant="destructive"
                onClick={handleDelete}
              >
                Eliminar
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </Layout>
  );
};
