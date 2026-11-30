import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from './components/layout/AppShell'
import { AuthProvider } from './context/AuthProvider'
import { DashboardPage } from './pages/DashboardPage'
import { PlaceholderPage } from './pages/PlaceholderPage'
import { StyleGuidePage } from './pages/StyleGuidePage'

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<AppShell />}>
            <Route index element={<DashboardPage />} />
            <Route path="styleguide" element={<StyleGuidePage />} />

            <Route
              path="reportes"
              element={
                <PlaceholderPage
                  title="Reportes"
                  subtitle="12 vistas corporativas integradas por postgres_fdw."
                  endpoint="/api/reportes/vistas"
                />
              }
            />

            <Route
              path="ventas/pedidos"
              element={
                <PlaceholderPage
                  title="Pedidos"
                  subtitle="Listado, detalle y creación de pedidos de venta."
                  endpoint="/api/pedidos"
                />
              }
            />

            <Route
              path="inventario"
              element={
                <PlaceholderPage
                  title="Inventario"
                  subtitle="Existencias por sede y almacén, con alertas de stock."
                  endpoint="/api/inventarios"
                />
              }
            />

            <Route
              path="compras/ordenes"
              element={
                <PlaceholderPage
                  title="Compras"
                  subtitle="Órdenes de compra, recepciones y cumplimiento de proveedores."
                  endpoint="/api/ordenes-compra"
                />
              }
            />

            <Route
              path="inventario/transferencias"
              element={
                <PlaceholderPage
                  title="Transferencias"
                  subtitle="Traslados entre almacenes y seguimiento en tránsito."
                  endpoint="/api/transferencias"
                />
              }
            />

            <Route
              path="catalogo/productos"
              element={
                <PlaceholderPage
                  title="Productos"
                  subtitle="Catálogo maestro de productos, categorías y precios."
                  endpoint="/api/productos"
                />
              }
            />

            <Route
              path="catalogo/clientes"
              element={
                <PlaceholderPage
                  title="Clientes"
                  subtitle="Terceros con compras en una o varias sedes."
                  endpoint="/api/clientes"
                />
              }
            />

            <Route
              path="catalogo/proveedores"
              element={
                <PlaceholderPage
                  title="Proveedores"
                  subtitle="Proveedores, productos suministrados y plazos."
                  endpoint="/api/proveedores"
                />
              }
            />

            <Route
              path="catalogo/sedes"
              element={
                <PlaceholderPage
                  title="Sedes"
                  subtitle="Cinco sedes con sus almacenes y estado operativo."
                  endpoint="/api/sedes"
                />
              }
            />

            <Route
              path="identidad/empleados"
              element={
                <PlaceholderPage
                  title="Empleados"
                  subtitle="Personal por sede, cargo y estado."
                  endpoint="/api/empleados"
                />
              }
            />

            <Route
              path="identidad/usuarios"
              element={
                <PlaceholderPage
                  title="Usuarios"
                  subtitle="Cuentas, roles y estado de acceso."
                  endpoint="/api/usuarios"
                />
              }
            />

            <Route
              path="identidad/auditoria"
              element={
                <PlaceholderPage
                  title="Auditoría"
                  subtitle="Bitácora append-only de accesos y operaciones."
                  endpoint="/api/auditoria"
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
