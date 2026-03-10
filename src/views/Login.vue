<template>
  <div class="login-container">
    <!-- 粒子背景 -->
    <div class="particles-bg"></div>
    
    <!-- 登录表单 -->
    <div class="login-box glass-effect neon-border">
      <div class="login-header">
        <h1 class="title">楼宇设施运维保养管理软件</h1>
        <p class="subtitle">Building Facility Operation & Maintenance Management Software</p>
      </div>
      
      <el-form
        ref="loginFormRef"
        :model="loginForm"
        :rules="rules"
        class="login-form"
        @keyup.enter="handleLogin"
      >
        <el-form-item prop="username">
          <el-input
            v-model="loginForm.username"
            placeholder="请输入用户名"
            prefix-icon="User"
            size="large"
            class="neon-input"
          />
        </el-form-item>
        
        <el-form-item prop="password">
          <el-input
            v-model="loginForm.password"
            type="password"
            placeholder="请输入密码"
            prefix-icon="Lock"
            size="large"
            class="neon-input"
            show-password
          />
        </el-form-item>
        
        <el-form-item>
          <el-checkbox v-model="loginForm.remember" class="remember-checkbox">
            记住密码
          </el-checkbox>
        </el-form-item>
        
        <el-form-item>
          <el-button
            :loading="loading"
            type="primary"
            size="large"
            class="login-button gradient-button"
            @click="handleLogin"
          >
            {{ loading ? '登录中...' : '登 录' }}
          </el-button>
        </el-form-item>
      </el-form>
      
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { login } from '@/api/auth'
import { setToken, setUserInfo } from '@/utils/auth'
import Cookies from 'js-cookie'

const router = useRouter()
const loginFormRef = ref(null)
const loading = ref(false)

const loginForm = reactive({
  username: Cookies.get('username') || '',
  password: Cookies.get('password') || '',
  remember: !!Cookies.get('username')
})

const rules = {
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' }
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, message: '密码长度不能少于6位', trigger: 'blur' }
  ]
}

const handleLogin = async () => {
  if (!loginFormRef.value) return
  
  await loginFormRef.value.validate(async (valid) => {
    if (valid) {
      loading.value = true
      try {
        const res = await login({
          username: loginForm.username,
          password: loginForm.password
        })
        
        // 保存token和用户信息（包含角色）
        const userInfo = {
          ...res.user
        }
        setToken(res.token)
        setUserInfo(userInfo)
        
        // 记住密码
        if (loginForm.remember) {
          Cookies.set('username', loginForm.username, { expires: 7 })
          Cookies.set('password', loginForm.password, { expires: 7 })
        } else {
          Cookies.remove('username')
          Cookies.remove('password')
        }
        
        ElMessage.success('登录成功')
        router.push('/')
      } catch (error) {
        ElMessage.error(error.message || '登录失败')
      } finally {
        loading.value = false
      }
    }
  })
}

// 创建粒子效果
onMounted(() => {
  createParticles()
})

function createParticles() {
  const container = document.querySelector('.particles-bg')
  const particleCount = 50
  
  for (let i = 0; i < particleCount; i++) {
    const particle = document.createElement('div')
    particle.className = 'particle'
    particle.style.left = Math.random() * 100 + '%'
    particle.style.top = Math.random() * 100 + '%'
    particle.style.animationDelay = Math.random() * 3 + 's'
    particle.style.animationDuration = (Math.random() * 3 + 2) + 's'
    container.appendChild(particle)
  }
}
</script>

<style scoped>
.login-container {
  position: relative;
  width: 100%;
  height: 100vh;
  background: linear-gradient(135deg, #0A2463 0%, #0F1419 50%, #1a1a2e 100%);
  display: flex;
  justify-content: center;
  align-items: center;
  overflow: hidden;
}

/* 粒子背景 */
.particles-bg {
  position: absolute;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.particle {
  position: absolute;
  width: 4px;
  height: 4px;
  background: #00F5FF;
  border-radius: 50%;
  box-shadow: 0 0 10px #00F5FF;
  animation: float linear infinite;
}

@keyframes float {
  0% {
    transform: translateY(0) translateX(0);
    opacity: 0;
  }
  10% {
    opacity: 1;
  }
  90% {
    opacity: 1;
  }
  100% {
    transform: translateY(-100vh) translateX(50px);
    opacity: 0;
  }
}

/* 登录框 */
.login-box {
  position: relative;
  z-index: 10;
  width: 450px;
  padding: 50px 40px;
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

.login-header {
  text-align: center;
  margin-bottom: 40px;
}

.title {
  font-size: 32px;
  font-weight: 700;
  color: var(--primary-color);
  margin-bottom: 10px;
  text-shadow: 0 0 20px rgba(0, 245, 255, 0.5);
  letter-spacing: 2px;
}

.subtitle {
  font-size: 14px;
  color: var(--text-light);
  opacity: 0.8;
  letter-spacing: 1px;
}

.login-form {
  margin-top: 30px;
}

.login-form :deep(.el-input__wrapper) {
  background: var(--area-bg);
  border: 1px solid rgba(0, 245, 255, 0.3);
  box-shadow: none;
  transition: all 0.3s ease;
}

.login-form :deep(.el-input__wrapper:hover),
.login-form :deep(.el-input__wrapper.is-focus) {
  border-color: var(--primary-color);
  box-shadow: 0 0 10px rgba(0, 245, 255, 0.3);
}

.login-form :deep(.el-input__inner) {
  color: var(--text-light);
}

.login-form :deep(.el-select .el-input__wrapper) {
  background: var(--area-bg);
  border: 1px solid rgba(0, 245, 255, 0.3);
  box-shadow: none;
}

.login-form :deep(.el-select .el-input__wrapper:hover),
.login-form :deep(.el-select .el-input__wrapper.is-focus) {
  border-color: var(--primary-color);
  box-shadow: 0 0 10px rgba(0, 245, 255, 0.3);
}

.role-option {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 5px 0;
}

.role-name {
  font-size: 14px;
  font-weight: 500;
  color: var(--text-light);
}

.role-desc {
  font-size: 12px;
  color: var(--text-light);
  opacity: 0.6;
}

.remember-checkbox {
  color: var(--text-light);
}

.remember-checkbox :deep(.el-checkbox__label) {
  color: var(--text-light);
}

.login-button {
  width: 100%;
  height: 45px;
  font-size: 16px;
  font-weight: 600;
  letter-spacing: 2px;
  margin-top: 10px;
}

.login-footer {
  text-align: center;
  margin-top: 30px;
  padding-top: 20px;
  border-top: 1px solid rgba(0, 245, 255, 0.2);
}

.login-footer p {
  color: var(--text-light);
  font-size: 13px;
  opacity: 0.7;
}

/* 响应式 */
@media (max-width: 768px) {
  .login-box {
    width: 90%;
    padding: 40px 30px;
  }
  
  .title {
    font-size: 26px;
  }
}
</style>
