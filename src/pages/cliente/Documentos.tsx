import { useEffect, useState, useRef } from 'react';
import { Layout } from '@/components/layout/Layout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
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
import type { Empleado, Vehiculo, DocumentoConEstado, EstadoDocumento } from '@/types';
import { 
  FileText, 
  Plus, 
  Search, 
  Trash2, 
  AlertCircle,
  CheckCircle2,
  Clock,
  Upload,
  Eye,
  User,
  Car,
  Calendar
} from 'lucide-react';
import { format, differenceInDays, isPast } from 'date-fns';
import { es } from 'date-fns/locale';

export const Documentos: React.FC = () => {
  const { user } = useAuth();
  const [documentos, setDocumentos] = useState<DocumentoConEstado[]>([]);
  const [empleados, setEmpleados] = useState<Empleado[]>([]);
  const [vehiculos, setVehiculos] = useState<Vehiculo[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filtroEstado, setFiltroEstado] = useState<EstadoDocumento | 'todos'>('todos');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [documentoToDelete, setDocumentoToDelete] = useState<DocumentoConEstado | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Form state
  const [formData, setFormData] = useState({
    tipo_documento: '',
    empleado_id: '',
    vehiculo_id: '',
    fecha_vencimiento: '',
    archivo: null as File | null
  });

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

      setDocumentos(documentosProcesados);

      // Obtener empleados y vehículos para el select
      const { data: emps } = await supabase
        .from('empleados')
        .select('id, nombre, dni')
        .eq('empresa_id', user?.empresa_id)
        .order('nombre');
      
      const { data: vehs } = await supabase
        .from('vehiculos')
        .select('id, patente, modelo, marca')
        .eq('empresa_id', user?.empresa_id)
        .order('patente');

      setEmpleados((emps || []) as Empleado[]);
      setVehiculos((vehs || []) as Vehiculo[]);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validar tipo de archivo
      const tiposPermitidos = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'];
      if (!tiposPermitidos.includes(file.type)) {
        alert('Solo se permiten archivos PDF o imágenes (JPG, PNG)');
        return;
      }
      // Validar tamaño (10MB máximo)
      if (file.size > 10 * 1024 * 1024) {
        alert('El archivo no debe superar los 10MB');
        return;
      }
      setFormData({ ...formData, archivo: file });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.archivo && !formData.empleado_id && !formData.vehiculo_id) {
      alert('Debes seleccionar un archivo y asignarlo a un empleado o vehículo');
      return;
    }

    setUploading(true);
    
    try {
      let urlArchivo = '';
      
      // Subir archivo a Supabase Storage (simulado - en producción usar storage)
      if (formData.archivo) {
        const fileName = `${Date.now()}_${formData.archivo.name}`;
        // Simulamos la URL del archivo
        urlArchivo = `https://storage.prevantis.pro/${user?.empresa_id}/${fileName}`;
      }

      // Crear registro en la base de datos
      const { error } = await supabase
        .from('documentos')
        .insert([{
          empresa_id: user?.empresa_id,
          empleado_id: formData.empleado_id || null,
          vehiculo_id: formData.vehiculo_id || null,
          nombre_archivo: formData.archivo?.name || 'documento.pdf',
          url_storage: urlArchivo,
          fecha_vencimiento: formData.fecha_vencimiento,
          tipo_documento: formData.tipo_documento
        }]);

      if (error) throw error;

      setDialogOpen(false);
      resetForm();
      fetchData();
    } catch (error: any) {
      console.error('Error saving documento:', error);
      alert(error.message || 'Error al guardar el documento');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async () => {
    if (!documentoToDelete) return;
    
    try {
      const { error } = await supabase
        .from('documentos')
        .delete()
        .eq('id', documentoToDelete.id);
      
      if (error) throw error;
      setDeleteDialogOpen(false);
      setDocumentoToDelete(null);
      fetchData();
    } catch (error) {
      console.error('Error deleting documento:', error);
    }
  };

  const resetForm = () => {
    setFormData({
      tipo_documento: '',
      empleado_id: '',
      vehiculo_id: '',
      fecha_vencimiento: '',
      archivo: null
    });
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const openDeleteDialog = (documento: DocumentoConEstado) => {
    setDocumentoToDelete(documento);
    setDeleteDialogOpen(true);
  };

  const getEstadoBadge = (estado: EstadoDocumento, diasRestantes: number) => {
    switch (estado) {
      case 'vencido':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-red-100 text-red-700">
            <AlertCircle className="w-3 h-3" />
            Vencido
          </span>
        );
      case 'proximo':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-700">
            <Clock className="w-3 h-3" />
            En {diasRestantes} días
          </span>
        );
      case 'aldia':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700">
            <CheckCircle2 className="w-3 h-3" />
            Al día
          </span>
        );
    }
  };

  const filteredDocumentos = documentos.filter((doc: any) => {
    const matchesSearch = 
      doc.tipo_documento.toLowerCase().includes(searchTerm.toLowerCase()) ||
      doc.empleado?.nombre?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      doc.empleado?.dni?.includes(searchTerm) ||
      doc.vehiculo?.patente?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesEstado = filtroEstado === 'todos' || doc.estado === filtroEstado;
    
    return matchesSearch && matchesEstado;
  });

  const tiposDocumento = [
    'Licencia de Conducir',
    'Certificado Médico',
    'Carnet de Manipulación',
    'Seguro Vehicular',
    'Revisión Técnica',
    'Permiso de Circulación',
    'Certificado de Capacitación',
    'EPP Entregado',
    'Otro'
  ];

  return (
    <Layout requireAuth>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#1e293b]">Documentos</h1>
            <p className="text-slate-500">
              Gestiona los documentos de empleados y vehículos
            </p>
          </div>
          <Button 
            className="bg-[#1e293b] hover:bg-slate-800"
            onClick={() => {
              resetForm();
              setDialogOpen(true);
            }}
          >
            <Plus className="w-4 h-4 mr-2" />
            Nuevo Documento
          </Button>
        </div>

        {/* Filtros */}
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input
              placeholder="Buscar por tipo, nombre, DNI o patente..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={filtroEstado} onValueChange={(v) => setFiltroEstado(v as EstadoDocumento | 'todos')}>
            <SelectTrigger className="w-full sm:w-48">
              <SelectValue placeholder="Filtrar por estado" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos los estados</SelectItem>
              <SelectItem value="vencido">Vencidos</SelectItem>
              <SelectItem value="proximo">Próximos a vencer</SelectItem>
              <SelectItem value="aldia">Al día</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Desktop Table */}
        <Card className="hidden md:block border-slate-200 shadow-sm">
          <CardContent className="p-0">
            <table className="w-full">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">Documento</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">Asignado a</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">Vencimiento</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">Estado</th>
                  <th className="text-right py-3 px-4 text-sm font-medium text-slate-600">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-500">
                      Cargando documentos...
                    </td>
                  </tr>
                ) : filteredDocumentos.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-500">
                      No se encontraron documentos
                    </td>
                  </tr>
                ) : (
                  filteredDocumentos.map((doc: any) => (
                    <tr key={doc.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 bg-slate-100 rounded-lg flex items-center justify-center">
                            <FileText className="w-4 h-4 text-slate-500" />
                          </div>
                          <span className="font-medium text-[#1e293b]">{doc.tipo_documento}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          {doc.empleado ? (
                            <>
                              <User className="w-4 h-4 text-slate-400" />
                              <span className="text-sm text-slate-600">{doc.empleado.nombre}</span>
                            </>
                          ) : doc.vehiculo ? (
                            <>
                              <Car className="w-4 h-4 text-slate-400" />
                              <span className="text-sm text-slate-600">{doc.vehiculo.patente}</span>
                            </>
                          ) : (
                            <span className="text-sm text-slate-400">—</span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-slate-400" />
                          <span className="text-sm text-slate-600">
                            {format(new Date(doc.fecha_vencimiento), 'dd/MM/yyyy', { locale: es })}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        {getEstadoBadge(doc.estado, doc.diasRestantes)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => window.open(doc.url_storage, '_blank')}
                          >
                            <Eye className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
                            onClick={() => openDeleteDialog(doc)}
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
                Cargando documentos...
              </CardContent>
            </Card>
          ) : filteredDocumentos.length === 0 ? (
            <Card className="border-slate-200">
              <CardContent className="py-8 text-center text-slate-500">
                No se encontraron documentos
              </CardContent>
            </Card>
          ) : (
            filteredDocumentos.map((doc: any) => (
              <Card key={doc.id} className="border-slate-200 shadow-sm">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-slate-100 rounded-lg flex items-center justify-center">
                        <FileText className="w-5 h-5 text-slate-500" />
                      </div>
                      <div>
                        <p className="font-medium text-[#1e293b]">{doc.tipo_documento}</p>
                        <p className="text-sm text-slate-500">
                          {doc.empleado?.nombre || doc.vehiculo?.patente || 'Sin asignar'}
                        </p>
                      </div>
                    </div>
                    {getEstadoBadge(doc.estado, doc.diasRestantes)}
                  </div>
                  <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between">
                    <p className="text-sm text-slate-500 flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      Vence: {format(new Date(doc.fecha_vencimiento), 'dd/MM/yyyy', { locale: es })}
                    </p>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => window.open(doc.url_storage, '_blank')}
                      >
                        <Eye className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-red-600"
                        onClick={() => openDeleteDialog(doc)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>

        {/* New Document Dialog */}
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Nuevo Documento</DialogTitle>
              <DialogDescription>
                Sube un documento y asígnalo a un empleado o vehículo
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit}>
              <div className="space-y-4 py-4">
                {/* Tipo de Documento */}
                <div className="space-y-2">
                  <Label htmlFor="tipo">Tipo de Documento</Label>
                  <Select 
                    value={formData.tipo_documento} 
                    onValueChange={(v) => setFormData({ ...formData, tipo_documento: v })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecciona el tipo" />
                    </SelectTrigger>
                    <SelectContent>
                      {tiposDocumento.map((tipo) => (
                        <SelectItem key={tipo} value={tipo}>{tipo}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Asignar a Empleado */}
                <div className="space-y-2">
                  <Label htmlFor="empleado">Asignar a Empleado (opcional)</Label>
                  <Select 
                    value={formData.empleado_id} 
                    onValueChange={(v) => setFormData({ ...formData, empleado_id: v, vehiculo_id: '' })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecciona un empleado" />
                    </SelectTrigger>
                    <SelectContent>
                      {empleados.map((emp) => (
                        <SelectItem key={emp.id} value={emp.id}>
                          {emp.nombre} - {emp.dni}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* O Vehículo */}
                <div className="space-y-2">
                  <Label htmlFor="vehiculo">O asignar a Vehículo (opcional)</Label>
                  <Select 
                    value={formData.vehiculo_id} 
                    onValueChange={(v) => setFormData({ ...formData, vehiculo_id: v, empleado_id: '' })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecciona un vehículo" />
                    </SelectTrigger>
                    <SelectContent>
                      {vehiculos.map((veh) => (
                        <SelectItem key={veh.id} value={veh.id}>
                          {veh.patente} - {veh.marca} {veh.modelo}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Fecha de Vencimiento */}
                <div className="space-y-2">
                  <Label htmlFor="vencimiento">Fecha de Vencimiento</Label>
                  <Input
                    id="vencimiento"
                    type="date"
                    value={formData.fecha_vencimiento}
                    onChange={(e) => setFormData({ ...formData, fecha_vencimiento: e.target.value })}
                    required
                  />
                </div>

                {/* Archivo */}
                <div className="space-y-2">
                  <Label htmlFor="archivo">Archivo (PDF o Imagen)</Label>
                  <div className="border-2 border-dashed border-slate-200 rounded-lg p-4 text-center hover:border-slate-300 transition-colors">
                    <input
                      ref={fileInputRef}
                      id="archivo"
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                    <label htmlFor="archivo" className="cursor-pointer">
                      <Upload className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                      <p className="text-sm text-slate-600">
                        {formData.archivo ? formData.archivo.name : 'Haz clic para seleccionar archivo'}
                      </p>
                      <p className="text-xs text-slate-400 mt-1">
                        PDF, JPG o PNG (máx. 10MB)
                      </p>
                    </label>
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                  Cancelar
                </Button>
                <Button 
                  type="submit" 
                  className="bg-[#1e293b] hover:bg-slate-800"
                  disabled={uploading}
                >
                  {uploading ? 'Subiendo...' : 'Guardar Documento'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation Dialog */}
        <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Confirmar Eliminación</DialogTitle>
              <DialogDescription>
                ¿Estás seguro de que deseas eliminar el documento {documentoToDelete?.tipo_documento}? 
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
