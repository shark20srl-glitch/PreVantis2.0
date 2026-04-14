-- =====================================================
-- PREVANTISPRO - Esquema Completo de Base de Datos
-- Supabase con Row Level Security (RLS)
-- =====================================================

-- =====================================================
-- 1. TABLAS PRINCIPALES
-- =====================================================

-- Tabla de Empresas (Clientes del SaaS)
CREATE TABLE empresas (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    nombre VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    plan_id VARCHAR(20) DEFAULT 'inicial' CHECK (plan_id IN ('inicial', 'profesional', 'corporativo')),
    estado VARCHAR(20) DEFAULT 'activo' CHECK (estado IN ('activo', 'suspendido')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabla de Empleados
CREATE TABLE empleados (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    empresa_id UUID NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
    nombre VARCHAR(255) NOT NULL,
    dni VARCHAR(50) NOT NULL,
    puesto VARCHAR(100) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(empresa_id, dni)
);

-- Tabla de Vehículos
CREATE TABLE vehiculos (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    empresa_id UUID NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
    patente VARCHAR(20) NOT NULL,
    modelo VARCHAR(100) NOT NULL,
    marca VARCHAR(100),
    anio INTEGER,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(empresa_id, patente)
);

-- Tabla de Documentos
CREATE TABLE documentos (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    empresa_id UUID NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
    empleado_id UUID REFERENCES empleados(id) ON DELETE CASCADE,
    vehiculo_id UUID REFERENCES vehiculos(id) ON DELETE CASCADE,
    nombre_archivo VARCHAR(255) NOT NULL,
    url_storage TEXT NOT NULL,
    fecha_vencimiento DATE NOT NULL,
    tipo_documento VARCHAR(100) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    CONSTRAINT chk_documento_asignado CHECK (
        (empleado_id IS NOT NULL AND vehiculo_id IS NULL) OR
        (empleado_id IS NULL AND vehiculo_id IS NOT NULL)
    )
);

-- =====================================================
-- 2. ÍNDICES PARA OPTIMIZACIÓN
-- =====================================================

CREATE INDEX idx_empleados_empresa ON empleados(empresa_id);
CREATE INDEX idx_empleados_dni ON empleados(dni);
CREATE INDEX idx_vehiculos_empresa ON vehiculos(empresa_id);
CREATE INDEX idx_vehiculos_patente ON vehiculos(patente);
CREATE INDEX idx_documentos_empresa ON documentos(empresa_id);
CREATE INDEX idx_documentos_empleado ON documentos(empleado_id);
CREATE INDEX idx_documentos_vehiculo ON documentos(vehiculo_id);
CREATE INDEX idx_documentos_vencimiento ON documentos(fecha_vencimiento);

-- =====================================================
-- 3. FUNCIONES AUXILIARES
-- =====================================================

-- Función para actualizar updated_at automáticamente
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Trigger para empresas
CREATE TRIGGER update_empresas_updated_at
    BEFORE UPDATE ON empresas
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Función para contar documentos por estado
CREATE OR REPLACE FUNCTION get_metricas_documentos(p_empresa_id UUID)
RETURNS TABLE (
    vencidos BIGINT,
    proximos BIGINT,
    aldia BIGINT,
    total BIGINT
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        COUNT(*) FILTER (WHERE fecha_vencimiento < CURRENT_DATE)::BIGINT as vencidos,
        COUNT(*) FILTER (WHERE fecha_vencimiento BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '30 days')::BIGINT as proximos,
        COUNT(*) FILTER (WHERE fecha_vencimiento > CURRENT_DATE + INTERVAL '30 days')::BIGINT as aldia,
        COUNT(*)::BIGINT as total
    FROM documentos
    WHERE empresa_id = p_empresa_id;
END;
$$ LANGUAGE plpgsql;

-- Función para verificar límites del plan
CREATE OR REPLACE FUNCTION check_plan_limits()
RETURNS TRIGGER AS $$
DECLARE
    v_plan_id VARCHAR(20);
    v_max_empleados INTEGER;
    v_max_vehiculos INTEGER;
    v_count_empleados INTEGER;
    v_count_vehiculos INTEGER;
BEGIN
    -- Obtener plan de la empresa
    SELECT plan_id INTO v_plan_id FROM empresas WHERE id = NEW.empresa_id;
    
    -- Definir límites según plan
    v_max_empleados := CASE v_plan_id
        WHEN 'inicial' THEN 10
        WHEN 'profesional' THEN 50
        ELSE NULL  -- corporativo = ilimitado
    END;
    
    v_max_vehiculos := CASE v_plan_id
        WHEN 'inicial' THEN 2
        WHEN 'profesional' THEN 15
        ELSE NULL  -- corporativo = ilimitado
    END;
    
    -- Verificar límites según la tabla
    IF TG_TABLE_NAME = 'empleados' THEN
        SELECT COUNT(*) INTO v_count_empleados FROM empleados WHERE empresa_id = NEW.empresa_id;
        IF v_max_empleados IS NOT NULL AND v_count_empleados >= v_max_empleados THEN
            RAISE EXCEPTION 'Límite de empleados alcanzado para el plan %', v_plan_id;
        END IF;
    ELSIF TG_TABLE_NAME = 'vehiculos' THEN
        SELECT COUNT(*) INTO v_count_vehiculos FROM vehiculos WHERE empresa_id = NEW.empresa_id;
        IF v_max_vehiculos IS NOT NULL AND v_count_vehiculos >= v_max_vehiculos THEN
            RAISE EXCEPTION 'Límite de vehículos alcanzado para el plan %', v_plan_id;
        END IF;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers para verificar límites
CREATE TRIGGER check_empleados_limit
    BEFORE INSERT ON empleados
    FOR EACH ROW
    EXECUTE FUNCTION check_plan_limits();

CREATE TRIGGER check_vehiculos_limit
    BEFORE INSERT ON vehiculos
    FOR EACH ROW
    EXECUTE FUNCTION check_plan_limits();

-- =====================================================
-- 4. ROW LEVEL SECURITY (RLS) - POLÍTICAS DE SEGURIDAD
-- =====================================================

-- Habilitar RLS en todas las tablas
ALTER TABLE empresas ENABLE ROW LEVEL SECURITY;
ALTER TABLE empleados ENABLE ROW LEVEL SECURITY;
ALTER TABLE vehiculos ENABLE ROW LEVEL SECURITY;
ALTER TABLE documentos ENABLE ROW LEVEL SECURITY;

-- Política para empresas: Solo pueden ver/editar su propio registro
CREATE POLICY empresas_select_own ON empresas
    FOR SELECT USING (
        id = current_setting('app.current_empresa_id', true)::UUID OR
        current_setting('app.is_superadmin', true)::BOOLEAN = true
    );

CREATE POLICY empresas_update_own ON empresas
    FOR UPDATE USING (
        id = current_setting('app.current_empresa_id', true)::UUID OR
        current_setting('app.is_superadmin', true)::BOOLEAN = true
    );

-- Políticas para empleados: Solo pueden ver empleados de su empresa
CREATE POLICY empleados_select_empresa ON empleados
    FOR SELECT USING (
        empresa_id = current_setting('app.current_empresa_id', true)::UUID OR
        current_setting('app.is_superadmin', true)::BOOLEAN = true
    );

CREATE POLICY empleados_insert_empresa ON empleados
    FOR INSERT WITH CHECK (
        empresa_id = current_setting('app.current_empresa_id', true)::UUID OR
        current_setting('app.is_superadmin', true)::BOOLEAN = true
    );

CREATE POLICY empleados_update_empresa ON empleados
    FOR UPDATE USING (
        empresa_id = current_setting('app.current_empresa_id', true)::UUID OR
        current_setting('app.is_superadmin', true)::BOOLEAN = true
    );

CREATE POLICY empleados_delete_empresa ON empleados
    FOR DELETE USING (
        empresa_id = current_setting('app.current_empresa_id', true)::UUID OR
        current_setting('app.is_superadmin', true)::BOOLEAN = true
    );

-- Políticas para vehículos: Solo pueden ver vehículos de su empresa
CREATE POLICY vehiculos_select_empresa ON vehiculos
    FOR SELECT USING (
        empresa_id = current_setting('app.current_empresa_id', true)::UUID OR
        current_setting('app.is_superadmin', true)::BOOLEAN = true
    );

CREATE POLICY vehiculos_insert_empresa ON vehiculos
    FOR INSERT WITH CHECK (
        empresa_id = current_setting('app.current_empresa_id', true)::UUID OR
        current_setting('app.is_superadmin', true)::BOOLEAN = true
    );

CREATE POLICY vehiculos_update_empresa ON vehiculos
    FOR UPDATE USING (
        empresa_id = current_setting('app.current_empresa_id', true)::UUID OR
        current_setting('app.is_superadmin', true)::BOOLEAN = true
    );

CREATE POLICY vehiculos_delete_empresa ON vehiculos
    FOR DELETE USING (
        empresa_id = current_setting('app.current_empresa_id', true)::UUID OR
        current_setting('app.is_superadmin', true)::BOOLEAN = true
    );

-- Políticas para documentos: Solo pueden ver documentos de su empresa
CREATE POLICY documentos_select_empresa ON documentos
    FOR SELECT USING (
        empresa_id = current_setting('app.current_empresa_id', true)::UUID OR
        current_setting('app.is_superadmin', true)::BOOLEAN = true
    );

CREATE POLICY documentos_insert_empresa ON documentos
    FOR INSERT WITH CHECK (
        empresa_id = current_setting('app.current_empresa_id', true)::UUID OR
        current_setting('app.is_superadmin', true)::BOOLEAN = true
    );

CREATE POLICY documentos_update_empresa ON documentos
    FOR UPDATE USING (
        empresa_id = current_setting('app.current_empresa_id', true)::UUID OR
        current_setting('app.is_superadmin', true)::BOOLEAN = true
    );

CREATE POLICY documentos_delete_empresa ON documentos
    FOR DELETE USING (
        empresa_id = current_setting('app.current_empresa_id', true)::UUID OR
        current_setting('app.is_superadmin', true)::BOOLEAN = true
    );

-- =====================================================
-- 5. DATOS INICIALES (Opcional - para desarrollo)
-- =====================================================

-- Insertar empresa de prueba
INSERT INTO empresas (nombre, email, password, plan_id, estado) VALUES
    ('Empresa Demo S.A.', 'demo@empresa.com', 'Demo123!', 'profesional', 'activo');

-- Insertar empleados de prueba
INSERT INTO empleados (empresa_id, nombre, dni, puesto) VALUES
    ((SELECT id FROM empresas WHERE email = 'demo@empresa.com'), 'Juan Pérez', '12345678', 'Operario'),
    ((SELECT id FROM empresas WHERE email = 'demo@empresa.com'), 'María García', '87654321', 'Supervisora'),
    ((SELECT id FROM empresas WHERE email = 'demo@empresa.com'), 'Carlos López', '45678912', 'Conductor');

-- Insertar vehículos de prueba
INSERT INTO vehiculos (empresa_id, patente, modelo, marca, anio) VALUES
    ((SELECT id FROM empresas WHERE email = 'demo@empresa.com'), 'ABC123', 'Hilux', 'Toyota', 2022),
    ((SELECT id FROM empresas WHERE email = 'demo@empresa.com'), 'XYZ789', 'Sprinter', 'Mercedes', 2021);

-- Insertar documentos de prueba
INSERT INTO documentos (empresa_id, empleado_id, nombre_archivo, url_storage, fecha_vencimiento, tipo_documento) VALUES
    ((SELECT id FROM empresas WHERE email = 'demo@empresa.com'), 
     (SELECT id FROM empleados WHERE dni = '12345678'), 
     'licencia_conducir.pdf', 'https://storage.demo/licencia.pdf', 
     CURRENT_DATE + INTERVAL '15 days', 'Licencia de Conducir'),
    ((SELECT id FROM empresas WHERE email = 'demo@empresa.com'), 
     (SELECT id FROM empleados WHERE dni = '87654321'), 
     'certificado_medico.pdf', 'https://storage.demo/certificado.pdf', 
     CURRENT_DATE - INTERVAL '5 days', 'Certificado Médico'),
    ((SELECT id FROM empresas WHERE email = 'demo@empresa.com'), 
     NULL,
     'seguro_vehiculo.pdf', 'https://storage.demo/seguro.pdf', 
     CURRENT_DATE + INTERVAL '60 days', 'Seguro Vehicular');

-- =====================================================
-- 6. CONFIGURACIÓN DE STORAGE (Buckets)
-- =====================================================

-- Crear bucket para documentos (ejecutar en Storage de Supabase)
-- INSERT INTO storage.buckets (id, name, public) VALUES ('documentos', 'documentos', false);

-- Políticas de storage (ejecutar después de crear el bucket)
-- CREATE POLICY "Allow empresa access to own documents" ON storage.objects
--     FOR ALL USING (
--         bucket_id = 'documentos' AND
--         (storage.foldername(name))[1] = current_setting('app.current_empresa_id', true)
--     );
