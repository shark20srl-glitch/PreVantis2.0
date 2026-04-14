// Tipos para PrevantisPro

export type PlanType = 'inicial' | 'profesional' | 'corporativo';
export type EstadoEmpresa = 'activo' | 'suspendido';

export interface Plan {
  id: PlanType;
  nombre: string;
  maxEmpleados: number;
  maxVehiculos: number;
  precio: number;
}

export interface Empresa {
  id: string;
  nombre: string;
  email: string;
  plan_id: PlanType;
  estado: EstadoEmpresa;
  created_at: string;
  updated_at: string;
}

export interface Empleado {
  id: string;
  empresa_id: string;
  nombre: string;
  dni: string;
  puesto: string;
  created_at: string;
}

export interface Vehiculo {
  id: string;
  empresa_id: string;
  patente: string;
  modelo: string;
  marca?: string;
  anio?: number;
  created_at: string;
}

export interface Documento {
  id: string;
  empresa_id: string;
  empleado_id?: string;
  vehiculo_id?: string;
  nombre_archivo: string;
  url_storage: string;
  fecha_vencimiento: string;
  tipo_documento: string;
  created_at: string;
  empleado?: Empleado;
  vehiculo?: Vehiculo;
}

export type EstadoDocumento = 'vencido' | 'proximo' | 'aldia';

export interface DocumentoConEstado extends Documento {
  estado: EstadoDocumento;
  diasRestantes: number;
}

export interface MetricasSemáforo {
  vencidos: number;
  proximos: number;
  aldia: number;
  total: number;
}

export interface UserSession {
  id: string;
  email: string;
  tipo: 'superadmin' | 'empresa';
  empresa_id?: string;
  nombre?: string;
}

export const PLANES: Record<PlanType, Plan> = {
  inicial: {
    id: 'inicial',
    nombre: 'Inicial',
    maxEmpleados: 10,
    maxVehiculos: 2,
    precio: 29
  },
  profesional: {
    id: 'profesional',
    nombre: 'Profesional',
    maxEmpleados: 50,
    maxVehiculos: 15,
    precio: 99
  },
  corporativo: {
    id: 'corporativo',
    nombre: 'Corporativo',
    maxEmpleados: Infinity,
    maxVehiculos: Infinity,
    precio: 299
  }
};
