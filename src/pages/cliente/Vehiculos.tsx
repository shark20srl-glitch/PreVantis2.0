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
import type { Vehiculo } from '@/types';
import { PLANES } from '@/types';
import { 
  Car, 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  AlertCircle,
  Calendar,
  Hash
} from 'lucide-react';

export const Vehiculos: React.FC = () => {
  const { user, empresa } = useAuth();
  const [vehiculos, setVehiculos] = useState<Vehiculo[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingVehiculo, setEditingVehiculo] = useState<Vehiculo | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [vehiculoToDelete, setVehiculoToDelete] = useState<Vehiculo | null>(null);
  const [error, setError] = useState('');
  
  // Form state
  const [formData, setFormData] = useState({
    patente: '',
    modelo: '',
    marca: '',
    anio: new Date().getFullYear()
  });

  const maxVehiculos = empresa ? PLANES[empresa.plan_id].maxVehiculos : 0;
  const puedeAgregar = maxVehiculos === Infinity || vehiculos.length < maxVehiculos;

  useEffect(() => {
    if (user?.empresa_id) {
      fetchVehiculos();
    }
  }, [user]);

  const fetchVehiculos = async () => {
    try {
      const { data, error } = await supabase
        .from('vehiculos')
        .select('*')
        .eq('empresa_id', user?.empresa_id)
        .order('patente', { ascending: true });
      
      if (error) throw error;
      setVehiculos((data || []) as Vehiculo[]);
    } catch (error) {
      console.error('Error fetching vehiculos:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    if (!puedeAgregar && !editingVehiculo) {
      setError('Has alcanzado el límite de vehículos de tu plan');
      return;
    }
    
    try {
      if (editingVehiculo) {
        const { error } = await supabase
          .from('vehiculos')
          .update({
            patente: formData.patente.toUpperCase(),
            modelo: formData.modelo,
            marca: formData.marca,
            anio: formData.anio
          })
          .eq('id', editingVehiculo.id);
        
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('vehiculos')
          .insert([{
            empresa_id: user?.empresa_id,
            patente: formData.patente.toUpperCase(),
            modelo: formData.modelo,
            marca: formData.marca,
            anio: formData.anio
          }]);
        
        if (error) throw error;
      }
      
      setDialogOpen(false);
      resetForm();
      fetchVehiculos();
    } catch (error: any) {
      console.error('Error saving vehiculo:', error);
      setError(error.message || 'Error al guardar el vehículo');
    }
  };

  const handleDelete = async () => {
    if (!vehiculoToDelete) return;
    
    try {
      const { error } = await supabase
        .from('vehiculos')
        .delete()
        .eq('id', vehiculoToDelete.id);
      
      if (error) throw error;
      setDeleteDialogOpen(false);
      setVehiculoToDelete(null);
      fetchVehiculos();
    } catch (error) {
      console.error('Error deleting vehiculo:', error);
    }
  };

  const resetForm = () => {
    setFormData({ patente: '', modelo: '', marca: '', anio: new Date().getFullYear() });
    setEditingVehiculo(null);
    setError('');
  };

  const openEditDialog = (vehiculo: Vehiculo) => {
    setEditingVehiculo(vehiculo);
    setFormData({
      patente: vehiculo.patente,
      modelo: vehiculo.modelo,
      marca: vehiculo.marca || '',
      anio: vehiculo.anio || new Date().getFullYear()
    });
    setDialogOpen(true);
  };

  const openDeleteDialog = (vehiculo: Vehiculo) => {
    setVehiculoToDelete(vehiculo);
    setDeleteDialogOpen(true);
  };

  const filteredVehiculos = vehiculos.filter(v =>
    v.patente.toLowerCase().includes(searchTerm.toLowerCase()) ||
    v.modelo.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (v.marca && v.marca.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <Layout requireAuth>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#1e293b]">Vehículos</h1>
            <p className="text-slate-500">
              {vehiculos.length} de {maxVehiculos === Infinity ? '∞' : maxVehiculos} vehículos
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
              Nuevo Vehículo
            </Button>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>
                  {editingVehiculo ? 'Editar Vehículo' : 'Nuevo Vehículo'}
                </DialogTitle>
                <DialogDescription>
                  {editingVehiculo 
                    ? 'Modifica los datos del vehículo' 
                    : 'Completa los datos del nuevo vehículo'}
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
                    <Label htmlFor="patente">Patente</Label>
                    <Input
                      id="patente"
                      value={formData.patente}
                      onChange={(e) => setFormData({ ...formData, patente: e.target.value.toUpperCase() })}
                      placeholder="ABC123"
                      required
                      className="uppercase"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="marca">Marca</Label>
                    <Input
                      id="marca"
                      value={formData.marca}
                      onChange={(e) => setFormData({ ...formData, marca: e.target.value })}
                      placeholder="Toyota"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="modelo">Modelo</Label>
                    <Input
                      id="modelo"
                      value={formData.modelo}
                      onChange={(e) => setFormData({ ...formData, modelo: e.target.value })}
                      placeholder="Hilux"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="anio">Año</Label>
                    <Input
                      id="anio"
                      type="number"
                      value={formData.anio}
                      onChange={(e) => setFormData({ ...formData, anio: parseInt(e.target.value) })}
                      min="1900"
                      max={new Date().getFullYear() + 1}
                      required
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                    Cancelar
                  </Button>
                  <Button type="submit" className="bg-[#1e293b] hover:bg-slate-800">
                    {editingVehiculo ? 'Guardar Cambios' : 'Crear Vehículo'}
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
                Límite de vehículos alcanzado
              </p>
              <p className="text-sm text-amber-700">
                Tu plan {empresa?.plan_id} permite máximo {maxVehiculos} vehículos. 
                Actualiza tu plan para agregar más.
              </p>
            </div>
          </div>
        )}

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input
            placeholder="Buscar por patente, modelo o marca..."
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
                  <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">Patente</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">Vehículo</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">Año</th>
                  <th className="text-right py-3 px-4 text-sm font-medium text-slate-600">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-slate-500">
                      Cargando vehículos...
                    </td>
                  </tr>
                ) : filteredVehiculos.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-slate-500">
                      No se encontraron vehículos
                    </td>
                  </tr>
                ) : (
                  filteredVehiculos.map((vehiculo) => (
                    <tr key={vehiculo.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <Hash className="w-4 h-4 text-slate-400" />
                          <span className="font-mono font-medium text-[#1e293b]">
                            {vehiculo.patente}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 bg-slate-100 rounded-lg flex items-center justify-center">
                            <Car className="w-4 h-4 text-slate-500" />
                          </div>
                          <div>
                            <p className="font-medium text-[#1e293b]">
                              {vehiculo.marca} {vehiculo.modelo}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-slate-400" />
                          <span className="text-sm text-slate-600">{vehiculo.anio}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openEditDialog(vehiculo)}
                          >
                            <Edit2 className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
                            onClick={() => openDeleteDialog(vehiculo)}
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
                Cargando vehículos...
              </CardContent>
            </Card>
          ) : filteredVehiculos.length === 0 ? (
            <Card className="border-slate-200">
              <CardContent className="py-8 text-center text-slate-500">
                No se encontraron vehículos
              </CardContent>
            </Card>
          ) : (
            filteredVehiculos.map((vehiculo) => (
              <Card key={vehiculo.id} className="border-slate-200 shadow-sm">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-slate-100 rounded-lg flex items-center justify-center">
                        <Car className="w-5 h-5 text-slate-500" />
                      </div>
                      <div>
                        <p className="font-mono font-medium text-[#1e293b]">{vehiculo.patente}</p>
                        <p className="text-sm text-slate-500">
                          {vehiculo.marca} {vehiculo.modelo}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openEditDialog(vehiculo)}
                      >
                        <Edit2 className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-red-600"
                        onClick={() => openDeleteDialog(vehiculo)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                  <div className="mt-3 pt-3 border-t border-slate-100 flex items-center gap-4">
                    <p className="text-sm text-slate-500 flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      Año: {vehiculo.anio}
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
                ¿Estás seguro de que deseas eliminar el vehículo {vehiculoToDelete?.patente}? 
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
