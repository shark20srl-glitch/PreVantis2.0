export interface Database {
  public: {
    Tables: {
      empresas: {
        Row: {
          id: string;
          nombre: string;
          email: string;
          password: string;
          plan_id: 'inicial' | 'profesional' | 'corporativo';
          estado: 'activo' | 'suspendido';
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          nombre: string;
          email: string;
          password: string;
          plan_id?: 'inicial' | 'profesional' | 'corporativo';
          estado?: 'activo' | 'suspendido';
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          nombre?: string;
          email?: string;
          password?: string;
          plan_id?: 'inicial' | 'profesional' | 'corporativo';
          estado?: 'activo' | 'suspendido';
          created_at?: string;
          updated_at?: string;
        };
      };
      empleados: {
        Row: {
          id: string;
          empresa_id: string;
          nombre: string;
          dni: string;
          puesto: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          empresa_id: string;
          nombre: string;
          dni: string;
          puesto: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          empresa_id?: string;
          nombre?: string;
          dni?: string;
          puesto?: string;
          created_at?: string;
        };
      };
      vehiculos: {
        Row: {
          id: string;
          empresa_id: string;
          patente: string;
          modelo: string;
          marca: string;
          anio: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          empresa_id: string;
          patente: string;
          modelo: string;
          marca?: string;
          anio?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          empresa_id?: string;
          patente?: string;
          modelo?: string;
          marca?: string;
          anio?: number;
          created_at?: string;
        };
      };
      documentos: {
        Row: {
          id: string;
          empresa_id: string;
          empleado_id: string | null;
          vehiculo_id: string | null;
          nombre_archivo: string;
          url_storage: string;
          fecha_vencimiento: string;
          tipo_documento: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          empresa_id: string;
          empleado_id?: string | null;
          vehiculo_id?: string | null;
          nombre_archivo: string;
          url_storage: string;
          fecha_vencimiento: string;
          tipo_documento: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          empresa_id?: string;
          empleado_id?: string | null;
          vehiculo_id?: string | null;
          nombre_archivo?: string;
          url_storage?: string;
          fecha_vencimiento?: string;
          tipo_documento?: string;
          created_at?: string;
        };
      };
    };
  };
}
