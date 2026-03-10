import { hasPermission, canAccessRoute, ROLES } from '@/config/roles'

// 检查是否登录
export function isAuthenticated() {
  return !!localStorage.getItem('token')
}

// 获取用户信息
export function getUserInfo() {
  const userInfo = localStorage.getItem('userInfo')
  return userInfo ? JSON.parse(userInfo) : null
}

// 获取用户角色
export function getUserRole() {
  const userInfo = getUserInfo()
  return userInfo?.role || ROLES.VIEWER // 默认为查看人员
}

// 设置用户信息
export function setUserInfo(userInfo) {
  localStorage.setItem('userInfo', JSON.stringify(userInfo))
}

// 设置token
export function setToken(token) {
  localStorage.setItem('token', token)
}

// 清除登录信息
export function clearAuth() {
  localStorage.removeItem('token')
  localStorage.removeItem('userInfo')
}

// 检查用户是否有指定权限
export function checkPermission(permission) {
  const role = getUserRole()
  return hasPermission(role, permission)
}

// 检查用户是否可以访问指定路由
export function checkRouteAccess(routePath) {
  const role = getUserRole()
  return canAccessRoute(role, routePath)
}

// 检查是否为管理员
export function isAdmin() {
  return getUserRole() === ROLES.ADMIN
}

// 检查是否为运维人员
export function isOperator() {
  return getUserRole() === ROLES.OPERATOR
}

// 检查是否为查看人员
export function isViewer() {
  return getUserRole() === ROLES.VIEWER
}
