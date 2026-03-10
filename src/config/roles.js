// 角色定义
export const ROLES = {
  ADMIN: 'admin',           // 管理员
  OPERATOR: 'operator',     // 运维人员
  VIEWER: 'viewer'          // 查看人员
}

// 角色权限配置
export const ROLE_PERMISSIONS = {
  [ROLES.ADMIN]: {
    name: '管理员',
    description: '拥有系统所有权限',
    permissions: [
      'dashboard:view',      // 查看数据总览
      'facilities:view',     // 查看设施台账
      'facilities:create',   // 创建设施
      'facilities:edit',     // 编辑设施
      'facilities:delete',   // 删除设施
      'maintenance:view',    // 查看保养计划
      'maintenance:create',  // 创建保养计划
      'maintenance:edit',    // 编辑保养计划
      'maintenance:delete',  // 删除保养计划
      'faults:view',         // 查看故障报修
      'faults:create',       // 创建故障报修
      'faults:edit',         // 编辑故障报修
      'faults:delete',       // 删除故障报修
      'energy:view',         // 查看能耗监测
      'reports:view',        // 查看报表
      'reports:export',      // 导出报表
      'settings:view',       // 查看系统设置
      'settings:edit',       // 编辑系统设置
      'users:view',          // 查看用户管理
      'users:create',        // 创建用户
      'users:edit',          // 编辑用户
      'users:delete'         // 删除用户
    ]
  },
  [ROLES.OPERATOR]: {
    name: '运维人员',
    description: '可以管理设施、保养和故障，但不能修改系统设置',
    permissions: [
      'dashboard:view',
      'facilities:view',
      'facilities:create',
      'facilities:edit',
      'maintenance:view',
      'maintenance:create',
      'maintenance:edit',
      'faults:view',
      'faults:create',
      'faults:edit',
      'energy:view',
      'reports:view',
      'reports:export'
    ]
  },
  [ROLES.VIEWER]: {
    name: '查看人员',
    description: '只能查看数据，不能进行任何修改操作',
    permissions: [
      'dashboard:view',
      'facilities:view',
      'maintenance:view',
      'faults:view',
      'energy:view',
      'reports:view'
    ]
  }
}

// 路由权限配置
export const ROUTE_ROLES = {
  '/dashboard': [ROLES.ADMIN, ROLES.OPERATOR, ROLES.VIEWER],
  '/facilities': [ROLES.ADMIN, ROLES.OPERATOR, ROLES.VIEWER],
  '/maintenance': [ROLES.ADMIN, ROLES.OPERATOR, ROLES.VIEWER],
  '/faults': [ROLES.ADMIN, ROLES.OPERATOR, ROLES.VIEWER],
  '/energy': [ROLES.ADMIN, ROLES.OPERATOR, ROLES.VIEWER],
  '/reports': [ROLES.ADMIN, ROLES.OPERATOR, ROLES.VIEWER],
  '/settings': [ROLES.ADMIN],
  '/users': [ROLES.ADMIN]
}

// 检查角色是否有权限
export function hasPermission(role, permission) {
  const rolePermissions = ROLE_PERMISSIONS[role]
  if (!rolePermissions) return false
  return rolePermissions.permissions.includes(permission)
}

// 检查角色是否可以访问路由
export function canAccessRoute(role, routePath) {
  const allowedRoles = ROUTE_ROLES[routePath]
  if (!allowedRoles) return true // 未配置的路由默认允许访问
  return allowedRoles.includes(role)
}

// 获取角色可访问的所有路由
export function getAccessibleRoutes(role) {
  return Object.keys(ROUTE_ROLES).filter(route => canAccessRoute(role, route))
}
