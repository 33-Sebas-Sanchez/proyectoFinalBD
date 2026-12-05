import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from './components/layout/AppShell'
import { RequireAuth } from './components/layout/RequireAuth'
import { AuthProvider } from './context/AuthProvider'
import { ClientesPage } from './pages/ClientesPage'
import { ComprasPage } from './pages/ComprasPage'
import { DashboardPage } from './pages/DashboardPage'
import { EstadoServiciosPage } from './pages/EstadoServiciosPage'
import { InventarioPage } from './pages/InventarioPage'
import { LiveDataPage } from './pages/LiveDataPage'
import { LoginPage } from './pages/LoginPage'
import { PedidosPage } from './pages/PedidosPage'
import { ProductosPage } from './pages/ProductosPage'
import { ReportesPage } from './pages/ReportesPage'
import { TransferenciasPage } from './pages/TransferenciasPage'

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="login" element={<LoginPage />} />
          <Route
            element={
              <RequireAuth>
                <AppShell />
              </RequireAuth>
            }
          >
            <Route index element={<DashboardPage />} />
            <Route path="reportes" element={<ReportesPage />} />

            <Route path="ventas/pedidos" element={<PedidosPage />} />
            <Route path="inventario" element={<InventarioPage />} />
            <Route path="compras/ordenes" element={<ComprasPage />} />
            <Route path="inventario/transferencias" element={<TransferenciasPage />} />
            <Route path="catalogo/productos" element={<ProductosPage />} />
            <Route path="catalogo/clientes" element={<ClientesPage />} />
            <Route
              path="catalogo/proveedores"
              element={
                <LiveDataPage
                  title="Proveedores"
                  subtitle="Proveedores, datos de contacto y estado."
                  service="catalogo"
                  endpoint="/api/proveedores"
                  eyebrow="Catálogo · terceros"
                />
              }
            />
            <Route
              path="catalogo/sedes"
              element={
                <LiveDataPage
                  title="Sedes"
                  subtitle="Las cinco sedes y sus datos de operación."
                  service="catalogo"
                  endpoint="/api/sedes"
                  eyebrow="Catálogo · organización"
                />
              }
            />
            <Route
              path="identidad/empleados"
              element={
                <LiveDataPage
                  title="Empleados"
                  subtitle="Personal, cargo, sede y estado laboral."
                  service="identidad"
                  endpoint="/api/empleados"
                  eyebrow="Identidad · personal"
                />
              }
            />
            <Route
              path="identidad/usuarios"
              element={
                <LiveDataPage
                  title="Usuarios"
                  subtitle="Cuentas activas, roles y estado de acceso."
                  service="identidad"
                  endpoint="/api/usuarios"
                  eyebrow="Identidad · accesos"
                />
              }
            />
            <Route path="identidad/auditoria" element={<LiveDataPage
                  title="Auditoría de accesos"
                  subtitle="Bitácora de accesos append-only, ordenada desde el evento más reciente."
                  service="identidad"
                  endpoint="/api/auditoria?limite=200"
                  eyebrow="Identidad · auditoría"
                />} />
            <Route path="sistema/estado" element={<EstadoServiciosPage />} />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
