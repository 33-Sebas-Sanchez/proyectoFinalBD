import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from './components/layout/AppShell'
import { RequireAuth } from './components/layout/RequireAuth'
import { AuthProvider } from './context/AuthProvider'
import { DashboardPage } from './pages/DashboardPage'
import { LiveDataPage } from './pages/LiveDataPage'
import { LoginPage } from './pages/LoginPage'
import { PedidosPage } from './pages/PedidosPage'
import { ReportesPage } from './pages/ReportesPage'
import { StyleGuidePage } from './pages/StyleGuidePage'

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
            <Route path="styleguide" element={<StyleGuidePage />} />
            <Route path="reportes" element={<ReportesPage />} />

            <Route
              path="ventas/pedidos"
              element={<PedidosPage />}
            />
            <Route
              path="inventario"
              element={
                <LiveDataPage
                  title="Inventario"
                  subtitle="Existencias actuales por sede, almacén y producto."
                  service="inventarios"
                  endpoint="/api/inventarios?limite=200"
                />
              }
            />
            <Route
              path="compras/ordenes"
              element={
                <LiveDataPage
                  title="Órdenes de compra"
                  subtitle="Órdenes, proveedor, destino, fechas, estado y valor calculado."
                  service="compras"
                  endpoint="/api/ordenes-compra?limite=200"
                />
              }
            />
            <Route
              path="inventario/transferencias"
              element={
                <LiveDataPage
                  title="Transferencias"
                  subtitle="Traslados entre almacenes y seguimiento de su estado."
                  service="inventarios"
                  endpoint="/api/transferencias?limite=200"
                />
              }
            />
            <Route
              path="catalogo/productos"
              element={
                <LiveDataPage
                  title="Productos"
                  subtitle="Catálogo maestro de productos, categorías, precios y estado."
                  service="catalogo"
                  endpoint="/api/productos?limite=200"
                  eyebrow="Catálogo · maestro de productos"
                />
              }
            />
            <Route
              path="catalogo/clientes"
              element={
                <LiveDataPage
                  title="Clientes"
                  subtitle="Clientes registrados y estado de sus cuentas."
                  service="catalogo"
                  endpoint="/api/clientes?limite=200"
                  eyebrow="Catálogo · terceros"
                />
              }
            />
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
            <Route
              path="identidad/auditoria"
              element={
                <LiveDataPage
                  title="Auditoría de accesos"
                  subtitle="Bitácora de accesos append-only, ordenada desde el evento más reciente."
                  service="identidad"
                  endpoint="/api/auditoria?limite=200"
                  eyebrow="Identidad · auditoría"
                />
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
