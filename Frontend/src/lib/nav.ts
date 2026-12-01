import type { SpriteName } from '../components/ui/PixelSprite'

export type Rol =
  | 'Administrador'
  | 'Gerencia'
  | 'Inventario'
  | 'Compras'
  | 'Vendedor'
  | 'Auditor'

export type NavItem = {
  to: string
  label: string
  icon: SpriteName
  roles?: Rol[]
}

export type NavSection = {
  label: string
  items: NavItem[]
}

const TODOS: Rol[] = [
  'Administrador',
  'Gerencia',
  'Inventario',
  'Compras',
  'Vendedor',
  'Auditor',
]

export const NAV_SECTIONS: NavSection[] = [
  {
    label: 'Principal',
    items: [
      { to: '/', label: 'Inicio', icon: 'home' },
      {
        to: '/reportes',
        label: 'Reportes',
        icon: 'chart',
        roles: ['Administrador', 'Gerencia', 'Auditor'],
      },
    ],
  },
  {
    label: 'Operación',
    items: [
      {
        to: '/ventas/pedidos',
        label: 'Pedidos',
        icon: 'coin',
        roles: ['Administrador', 'Gerencia', 'Vendedor'],
      },
      {
        to: '/inventario',
        label: 'Inventario',
        icon: 'crate',
        roles: ['Administrador', 'Gerencia', 'Inventario', 'Compras'],
      },
      {
        to: '/compras/ordenes',
        label: 'Compras',
        icon: 'cart',
        roles: ['Administrador', 'Gerencia', 'Compras'],
      },
      {
        to: '/inventario/transferencias',
        label: 'Transferencias',
        icon: 'transfer',
        roles: ['Administrador', 'Gerencia', 'Inventario'],
      },
    ],
  },
  {
    label: 'Catálogo',
    items: [
      {
        to: '/catalogo/productos',
        label: 'Productos',
        icon: 'tag',
        roles: TODOS,
      },
      {
        to: '/catalogo/clientes',
        label: 'Clientes',
        icon: 'people',
        roles: ['Administrador', 'Gerencia', 'Vendedor'],
      },
      {
        to: '/catalogo/proveedores',
        label: 'Proveedores',
        icon: 'truck',
        roles: ['Administrador', 'Gerencia', 'Compras'],
      },
      {
        to: '/catalogo/sedes',
        label: 'Sedes',
        icon: 'store',
        roles: ['Administrador', 'Gerencia'],
      },
    ],
  },
  {
    label: 'Sistema',
    items: [
      {
        to: '/identidad/empleados',
        label: 'Empleados',
        icon: 'user',
        roles: ['Administrador', 'Gerencia', 'Auditor'],
      },
      {
        to: '/identidad/usuarios',
        label: 'Usuarios',
        icon: 'key',
        roles: ['Administrador', 'Auditor'],
      },
      {
        to: '/identidad/auditoria',
        label: 'Auditoría',
        icon: 'scroll',
        roles: ['Administrador', 'Auditor'],
      },
      {
        to: '/sistema/estado',
        label: 'Estado servicios',
        icon: 'spark',
        roles: ['Administrador'],
      },
    ],
  },
]

export function navegacionPorRol(rol: string | undefined): NavSection[] {
  if (!rol) return NAV_SECTIONS
  return NAV_SECTIONS.map((section) => ({
    ...section,
    items: section.items.filter(
      (item) => !item.roles || item.roles.includes(rol as Rol),
    ),
  })).filter((section) => section.items.length > 0)
}
