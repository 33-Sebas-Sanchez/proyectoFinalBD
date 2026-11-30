export type NavItem = {
  to: string
  label: string
  icon: string
}

export type NavSection = {
  label: string
  items: NavItem[]
}

export const NAV_SECTIONS: NavSection[] = [
  {
    label: 'Principal',
    items: [
      { to: '/', label: 'Inicio', icon: '[>]' },
      { to: '/reportes', label: 'Reportes', icon: '[::]' },
    ],
  },
  {
    label: 'Operación',
    items: [
      { to: '/ventas/pedidos', label: 'Pedidos', icon: '[+]' },
      { to: '/inventario', label: 'Inventario', icon: '[#]' },
      { to: '/compras/ordenes', label: 'Compras', icon: '[C]' },
      { to: '/inventario/transferencias', label: 'Transferencias', icon: '[T]' },
    ],
  },
  {
    label: 'Catálogo',
    items: [
      { to: '/catalogo/productos', label: 'Productos', icon: '[P]' },
      { to: '/catalogo/clientes', label: 'Clientes', icon: '[U]' },
      { to: '/catalogo/proveedores', label: 'Proveedores', icon: '[V]' },
      { to: '/catalogo/sedes', label: 'Sedes', icon: '[S]' },
    ],
  },
  {
    label: 'Sistema',
    items: [
      { to: '/identidad/empleados', label: 'Empleados', icon: '[E]' },
      { to: '/identidad/usuarios', label: 'Usuarios', icon: '[ID]' },
      { to: '/identidad/auditoria', label: 'Auditoría', icon: '[!]' },
      { to: '/styleguide', label: 'Styleguide', icon: '[*]' },
    ],
  },
]
