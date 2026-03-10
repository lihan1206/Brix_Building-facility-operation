<template>
  <div class="main-layout">
    <!-- 顶部导航栏 -->
    <div class="header glass-effect">
      <div class="header-left">
        <el-icon class="menu-icon" @click="toggleSidebar">
          <Expand v-if="!isCollapse" />
          <Fold v-else />
        </el-icon>
        <h1 class="logo">楼宇设施运维保养管理软件</h1>
      </div>
      
      <div class="header-right">
        <el-dropdown @command="handleCommand">
          <div class="user-info">
            <el-avatar :size="35" style="background: var(--primary-color)">
              <el-icon><User /></el-icon>
            </el-avatar>
            <div class="user-details">
              <span class="username">{{ userInfo.username }}</span>
              <span class="user-role">{{ roleName }}</span>
            </div>
            <el-icon class="arrow"><ArrowDown /></el-icon>
          </div>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item command="profile">
                <el-icon><User /></el-icon>
                个人中心
              </el-dropdown-item>
              <el-dropdown-item command="settings" v-if="userRole === 'admin'">
                <el-icon><Setting /></el-icon>
                系统设置
              </el-dropdown-item>
              <el-dropdown-item divided command="logout">
                <el-icon><SwitchButton /></el-icon>
                退出登录
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>
    </div>
    
    <!-- 主体区域 -->
    <div class="main-container">
      <!-- 侧边栏 -->
      <div :class="['sidebar', isCollapse ? 'collapsed' : '']" class="glass-effect">
        <el-menu
          :default-active="activeMenu"
          :collapse="isCollapse"
          :collapse-transition="false"
          router
        >
          <el-menu-item
            v-for="route in menuRoutes"
            :key="route.path"
            :index="route.path"
          >
            <el-icon>
              <component :is="route.meta.icon" />
            </el-icon>
            <template #title>{{ route.meta.title }}</template>
          </el-menu-item>
        </el-menu>
      </div>
      
      <!-- 内容区域 -->
      <div class="content-wrapper full-screen-container">
        <!-- 面包屑 -->
        <div class="breadcrumb-container">
          <el-breadcrumb separator="/">
            <el-breadcrumb-item :to="{ path: '/' }">首页</el-breadcrumb-item>
            <el-breadcrumb-item v-if="currentRoute">
              {{ currentRoute.meta.title }}
            </el-breadcrumb-item>
          </el-breadcrumb>
        </div>
        
        <!-- 页面内容 -->
        <div class="page-content scrollable-content">
          <router-view v-slot="{ Component }">
            <transition name="fade" mode="out-in">
              <keep-alive>
                <component :is="Component" />
              </keep-alive>
            </transition>
          </router-view>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessageBox, ElMessage } from 'element-plus'
import { getUserInfo, getUserRole, clearAuth, checkRouteAccess } from '@/utils/auth'
import { ROLE_PERMISSIONS } from '@/config/roles'

const router = useRouter()
const route = useRoute()

const isCollapse = ref(false)
const userInfo = ref(getUserInfo() || { username: 'Admin' })
const userRole = computed(() => getUserRole())
const roleName = computed(() => ROLE_PERMISSIONS[userRole.value]?.name || '未知角色')

// 菜单路由 - 根据用户角色过滤
const menuRoutes = computed(() => {
  const allRoutes = router.options.routes
    .find(r => r.path === '/')
    ?.children.filter(r => r.meta?.title) || []
  
  // 根据用户角色过滤可访问的路由
  return allRoutes.filter(route => {
    const routePath = '/' + route.path
    return checkRouteAccess(routePath)
  })
})

// 当前激活菜单
const activeMenu = computed(() => {
  return route.path
})

// 当前路由
const currentRoute = computed(() => {
  return menuRoutes.value.find(r => r.path === route.path.substring(1))
})

// 切换侧边栏
const toggleSidebar = () => {
  isCollapse.value = !isCollapse.value
}

// 下拉菜单命令
const handleCommand = (command) => {
  switch (command) {
    case 'profile':
      ElMessage.info('个人中心功能开发中')
      break
    case 'settings':
      router.push('/settings')
      break
    case 'logout':
      handleLogout()
      break
  }
}

// 退出登录
const handleLogout = () => {
  ElMessageBox.confirm('确定要退出登录吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(() => {
    clearAuth()
    ElMessage.success('已退出登录')
    router.push('/login')
  }).catch(() => {})
}
</script>

<style scoped>
.main-layout {
  width: 100%;
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: var(--bg-dark);
  overflow: hidden;
}

/* 顶部导航栏 */
.header {
  height: 60px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 20px;
  border-bottom: 1px solid var(--border-color);
  z-index: 100;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 15px;
}

.menu-icon {
  font-size: 24px;
  color: var(--primary-color);
  cursor: pointer;
  transition: transform 0.3s ease;
}

.menu-icon:hover {
  transform: scale(1.1);
}

.logo {
  font-size: 20px;
  font-weight: 700;
  color: var(--primary-color);
  text-shadow: 0 0 10px var(--shadow-color);
  letter-spacing: 1px;
  margin: 0;
}

.header-right {
  display: flex;
  align-items: center;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
  padding: 5px 15px;
  border-radius: 20px;
  transition: all 0.3s ease;
}

.user-info:hover {
  background: var(--highlight-bg);
}

.user-details {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.username {
  color: var(--text-light);
  font-size: 14px;
  font-weight: 500;
}

.user-role {
  color: var(--primary-color);
  font-size: 12px;
  opacity: 0.8;
}

.arrow {
  color: var(--text-light);
  font-size: 12px;
}

/* 主体区域 */
.main-container {
  flex: 1;
  display: flex;
  overflow: hidden;
}

/* 侧边栏 */
.sidebar {
  width: 200px;
  height: 100%;
  border-right: 1px solid var(--border-color);
  transition: width 0.3s ease;
  overflow-x: hidden;
  overflow-y: auto;
}

.sidebar.collapsed {
  width: 64px;
}

.sidebar :deep(.el-menu) {
  border: none;
}

.sidebar :deep(.el-menu-item) {
  color: var(--text-light);
  transition: all 0.3s ease;
}

.sidebar :deep(.el-menu-item:hover) {
  background: var(--highlight-bg);
  color: var(--primary-color);
}

.sidebar :deep(.el-menu-item.is-active) {
  background: var(--highlight-bg);
  color: var(--primary-color);
  border-right: 3px solid var(--primary-color);
}

/* 内容区域 */
.content-wrapper {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.breadcrumb-container {
  height: 50px;
  display: flex;
  align-items: center;
  padding: 0 20px;
  background: var(--area-bg);
  border: 1px solid var(--border-color);
}

.breadcrumb-container :deep(.el-breadcrumb__inner) {
  color: var(--text-light);
}

.breadcrumb-container :deep(.el-breadcrumb__inner:hover) {
  color: var(--primary-color);
}

.page-content {
  flex: 1;
  padding: 24px;
  overflow-y: auto;
  overflow-x: hidden;
}

/* 过渡动画 */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

/* 响应式 */
@media (max-width: 768px) {
  .sidebar {
    position: absolute;
    left: 0;
    top: 60px;
    height: calc(100vh - 60px);
    z-index: 99;
  }
  
  .sidebar.collapsed {
    left: -200px;
  }
  
  .logo {
    font-size: 16px;
  }
  
  .username {
    display: none;
  }
}
</style>
