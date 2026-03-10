<template>
  <div class="forbidden-container">
    <div class="forbidden-content glass-effect neon-border">
      <div class="error-icon">
        <el-icon :size="120" color="#00F5FF">
          <Lock />
        </el-icon>
      </div>
      
      <h1 class="error-code">403</h1>
      <h2 class="error-title">访问被拒绝</h2>
      <p class="error-message">
        抱歉，您没有权限访问此页面。<br />
        请联系管理员获取相应权限。
      </p>
      
      <div class="error-info">
        <el-alert
          title="权限说明"
          type="warning"
          :closable="false"
          show-icon
        >
          <template #default>
            <div class="permission-info">
              <p><strong>当前角色：</strong>{{ roleName }}</p>
              <p><strong>权限范围：</strong>{{ roleDescription }}</p>
            </div>
          </template>
        </el-alert>
      </div>
      
      <div class="error-actions">
        <el-button type="primary" class="gradient-button" @click="goBack">
          <el-icon><Back /></el-icon>
          返回上一页
        </el-button>
        <el-button @click="goHome">
          <el-icon><HomeFilled /></el-icon>
          返回首页
        </el-button>
      </div>
    </div>
    
    <!-- 装饰性元素 -->
    <div class="decoration-circles">
      <div class="circle circle-1"></div>
      <div class="circle circle-2"></div>
      <div class="circle circle-3"></div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { getUserRole } from '@/utils/auth'
import { ROLE_PERMISSIONS } from '@/config/roles'

const router = useRouter()

const userRole = computed(() => getUserRole())
const roleName = computed(() => ROLE_PERMISSIONS[userRole.value]?.name || '未知角色')
const roleDescription = computed(() => ROLE_PERMISSIONS[userRole.value]?.description || '')

const goBack = () => {
  router.back()
}

const goHome = () => {
  router.push('/')
}
</script>

<style scoped>
.forbidden-container {
  position: relative;
  width: 100%;
  height: 100vh;
  display: flex;
  justify-content: center;
  align-items: center;
  background: var(--bg-dark);
  overflow: hidden;
}

.forbidden-content {
  position: relative;
  z-index: 10;
  max-width: 600px;
  padding: 60px 40px;
  text-align: center;
  animation: slideIn 0.6s ease-out;
}

@keyframes slideIn {
  from {
    opacity: 0;
    transform: translateY(-30px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.error-icon {
  margin-bottom: 30px;
  animation: pulse 2s ease-in-out infinite;
}

@keyframes pulse {
  0%, 100% {
    transform: scale(1);
    opacity: 1;
  }
  50% {
    transform: scale(1.05);
    opacity: 0.8;
  }
}

.error-code {
  font-size: 80px;
  font-weight: 700;
  color: var(--primary-color);
  margin: 0 0 20px 0;
  text-shadow: 0 0 30px rgba(0, 245, 255, 0.5);
  letter-spacing: 5px;
}

.error-title {
  font-size: 32px;
  font-weight: 600;
  color: var(--text-light);
  margin: 0 0 20px 0;
}

.error-message {
  font-size: 16px;
  color: var(--text-light);
  opacity: 0.8;
  line-height: 1.8;
  margin: 0 0 40px 0;
}

.error-info {
  margin-bottom: 40px;
}

.error-info :deep(.el-alert) {
  background: rgba(255, 193, 7, 0.1);
  border: 1px solid rgba(255, 193, 7, 0.3);
}

.error-info :deep(.el-alert__title) {
  color: #FFC107;
}

.permission-info {
  text-align: left;
  color: var(--text-light);
  font-size: 14px;
  line-height: 1.8;
}

.permission-info p {
  margin: 8px 0;
}

.permission-info strong {
  color: var(--primary-color);
}

.error-actions {
  display: flex;
  gap: 15px;
  justify-content: center;
}

.error-actions .el-button {
  min-width: 140px;
}

/* 装饰性圆圈 */
.decoration-circles {
  position: absolute;
  width: 100%;
  height: 100%;
  overflow: hidden;
  pointer-events: none;
}

.circle {
  position: absolute;
  border-radius: 50%;
  border: 2px solid rgba(0, 245, 255, 0.2);
  animation: float 20s ease-in-out infinite;
}

.circle-1 {
  width: 300px;
  height: 300px;
  top: 10%;
  left: 10%;
  animation-delay: 0s;
}

.circle-2 {
  width: 200px;
  height: 200px;
  top: 60%;
  right: 15%;
  animation-delay: 5s;
}

.circle-3 {
  width: 150px;
  height: 150px;
  bottom: 20%;
  left: 20%;
  animation-delay: 10s;
}

@keyframes float {
  0%, 100% {
    transform: translate(0, 0) scale(1);
    opacity: 0.3;
  }
  25% {
    transform: translate(30px, -30px) scale(1.1);
    opacity: 0.5;
  }
  50% {
    transform: translate(-20px, 20px) scale(0.9);
    opacity: 0.3;
  }
  75% {
    transform: translate(20px, 30px) scale(1.05);
    opacity: 0.4;
  }
}

/* 响应式 */
@media (max-width: 768px) {
  .forbidden-content {
    max-width: 90%;
    padding: 40px 30px;
  }

  .error-code {
    font-size: 60px;
  }

  .error-title {
    font-size: 24px;
  }

  .error-message {
    font-size: 14px;
  }

  .error-actions {
    flex-direction: column;
  }

  .error-actions .el-button {
    width: 100%;
  }
}
</style>
