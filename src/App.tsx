import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from '@/contexts/AuthContext';
import { Toaster } from '@/components/ui/sonner';

// Pages
import { Login } from '@/pages/Login';
import { AdminDashboard } from '@/pages/admin/AdminDashboard';
import { Empresas } from '@/pages/admin/Empresas';
import { Planes } from '@/pages/admin/Planes';
import { Dashboard } from '@/pages/cliente/Dashboard';
import { Empleados } from '@/pages/cliente/Empleados';
import { Vehiculos } from '@/pages/cliente/Vehiculos';
import { Documentos } from '@/pages/cliente/Documentos';

import './App.css';

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Routes */}
          <Route path="/login" element={<Login />} />
          
          {/* Super Admin Routes */}
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/admin/empresas" element={<Empresas />} />
          <Route path="/admin/planes" element={<Planes />} />
          
          {/* Client Routes */}
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/empleados" element={<Empleados />} />
          <Route path="/vehiculos" element={<Vehiculos />} />
          <Route path="/documentos" element={<Documentos />} />
          
          {/* Default Redirect */}
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
      <Toaster position="top-right" />
    </AuthProvider>
  );
}

export default App;
