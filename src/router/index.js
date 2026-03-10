import { createRouter, createWebHistory } from 'vue-router'
import { isAuthenticated, checkRouteAccess } from '@/utils/auth'
import { ElMessage } from 'element-plus'
import { ROLES } from '@/config/roles'

const routes = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/Login.vue'),
    meta: { requiresAuth: false }
  },
  {
    path: '/',
    component: () => import('@/layout/MainLayout.vue'),
    redirect: '/dashboard',
    meta: { requiresAuth: true },
    children: [
      {
        path: 'dashboard',
        name: 'Dashboard',
        component: () => import('@/views/Dashboard.vue'),
        meta: { 
          title: '数据总览', 
          icon: 'DataAnalysis',
          roles: [ROLES.ADMIN, ROLES.OPERATOR, ROLES.VIEWER]
        }
      },
      {
        path: 'facilities',
        name: 'Facilities',
        component: () => import('@/views/Facilities.vue'),
        meta: { 
          title: '设施台账', 
          icon: 'OfficeBuilding',
          roles: [ROLES.ADMIN, ROLES.OPERATOR, ROLES.VIEWER]
        }
      },
      {
        path: 'maintenance',
        name: 'Maintenance',
        component: () => import('@/views/Maintenance.vue'),
        meta: { 
          title: '保养计划', 
          icon: 'Calendar',
          roles: [ROLES.ADMIN, ROLES.OPERATOR, ROLES.VIEWER]
        }
      },
      {
        path: 'faults',
        name: 'Faults',
        component: () => import('@/views/Faults.vue'),
        meta: { 
          title: '故障报修', 
          icon: 'Tools',
          roles: [ROLES.ADMIN, ROLES.OPERATOR, ROLES.VIEWER]
        }
      },
      {
        path: 'energy',
        name: 'Energy',
        component: () => import('@/views/Energy.vue'),
        meta: { 
          title: '能耗监测', 
          icon: 'TrendCharts',
          roles: [ROLES.ADMIN, ROLES.OPERATOR, ROLES.VIEWER]
        }
      },
      {
        path: 'reports',
        name: 'Reports',
        component: () => import('@/views/Reports.vue'),
        meta: { 
          title: '报表导出', 
          icon: 'Document',
          roles: [ROLES.ADMIN, ROLES.OPERATOR, ROLES.VIEWER]
        }
      },
      {
        path: 'settings',
        name: 'Settings',
        component: () => import('@/views/Settings.vue'),
        meta: { 
          title: '系统设置', 
          icon: 'Setting',
          roles: [ROLES.ADMIN] // 仅管理员可访问
        }
      }
    ]
  },
  {
    path: '/403',
    name: 'Forbidden',
    component: () => import('@/views/403.vue'),
    meta: { requiresAuth: false }
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

// 路由守卫
router.beforeEach((to, from, next) => {
  // 检查是否需要登录
  if (to.meta.requiresAuth && !isAuthenticated()) {
    next('/login')
    return
  }
  
  // 已登录用户访问登录页，重定向到首页
  if (to.path === '/login' && isAuthenticated()) {
    next('/')
    return
  }
  
  // 检查路由权限
  if (to.meta.requiresAuth && to.path !== '/') {
    const hasAccess = checkRouteAccess(to.path)
    if (!hasAccess) {
      ElMessage.error('您没有权限访问该页面')
      next('/403')
      return
    }
  }
  
  next()
})

export default router
