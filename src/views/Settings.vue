<template>
  <div class="settings-page">
    <el-tabs v-model="activeTab" type="border-card">
      <!-- 基础参数设置 -->
      <el-tab-pane label="基础参数" name="basic">
        <el-card shadow="never">
          <el-form :model="basicForm" label-width="150px">
            <el-form-item label="保养周期(天)">
              <el-input-number v-model="basicForm.maintenanceCycle" :min="1" :max="365" />
            </el-form-item>
            <el-form-item label="预警阈值(%)">
              <el-input-number v-model="basicForm.warningThreshold" :min="0" :max="100" />
            </el-form-item>
            <el-form-item label="故障等级">
              <el-checkbox-group v-model="basicForm.faultLevels">
                <el-checkbox label="低">低</el-checkbox>
                <el-checkbox label="中">中</el-checkbox>
                <el-checkbox label="高">高</el-checkbox>
                <el-checkbox label="紧急">紧急</el-checkbox>
              </el-checkbox-group>
            </el-form-item>
            <el-form-item label="自动派单">
              <el-switch v-model="basicForm.autoAssign" />
            </el-form-item>
            <el-form-item label="邮件通知">
              <el-switch v-model="basicForm.emailNotify" />
            </el-form-item>
            <el-form-item>
              <el-button type="primary" @click="saveBasicSettings">保存设置</el-button>
              <el-button @click="resetBasicSettings">重置</el-button>
            </el-form-item>
          </el-form>
        </el-card>
      </el-tab-pane>

      <!-- 用户与权限 -->
      <el-tab-pane label="用户管理" name="users">
        <div class="users-header">
          <el-button type="primary" :icon="Plus" @click="handleAddUser">新增用户</el-button>
        </div>
        
        <el-row :gutter="20" class="users-list">
          <el-col :xs="24" :sm="12" :md="8" :lg="6" v-for="user in users" :key="user.id">
            <el-card class="user-card hover-scale" shadow="hover">
              <div class="user-avatar">
                <el-avatar :size="60" :src="user.avatar">
                  <el-icon><User /></el-icon>
                </el-avatar>
              </div>
              <div class="user-info">
                <h4>{{ user.name }}</h4>
                <p>{{ user.username }}</p>
                <el-tag :type="user.status === 'active' ? 'success' : 'info'" size="small">
                  {{ user.status === 'active' ? '正常' : '禁用' }}
                </el-tag>
              </div>
              <div class="user-role">
                <span>角色: {{ user.role }}</span>
              </div>
              <div class="user-actions">
                <el-button size="small" @click="handleEditUser(user)">编辑</el-button>
                <el-button size="small" type="danger" @click="handleDeleteUser(user)">删除</el-button>
              </div>
            </el-card>
          </el-col>
        </el-row>
      </el-tab-pane>

      <!-- 日志查询 -->
      <el-tab-pane label="操作日志" name="logs">
        <div class="logs-filter">
          <el-form :inline="true">
            <el-form-item label="操作人">
              <el-input v-model="logsFilter.user" placeholder="请输入" clearable style="width: 150px" />
            </el-form-item>
            <el-form-item label="操作类型">
              <el-select v-model="logsFilter.type" placeholder="请选择" clearable style="width: 150px">
                <el-option label="全部" value="" />
                <el-option label="登录" value="login" />
                <el-option label="新增" value="create" />
                <el-option label="修改" value="update" />
                <el-option label="删除" value="delete" />
              </el-select>
            </el-form-item>
            <el-form-item label="时间">
              <el-date-picker
                v-model="logsFilter.date"
                type="daterange"
                range-separator="至"
                start-placeholder="开始日期"
                end-placeholder="结束日期"
                style="width: 240px"
              />
            </el-form-item>
            <el-form-item>
              <el-button type="primary" @click="searchLogs">查询</el-button>
              <el-button @click="exportLogs">导出</el-button>
            </el-form-item>
          </el-form>
        </div>
        
        <el-table :data="logs" stripe>
          <el-table-column prop="id" label="ID" width="80" />
          <el-table-column prop="user" label="操作人" width="120" />
          <el-table-column prop="type" label="操作类型" width="120">
            <template #default="{ row }">
              <el-tag :type="getLogType(row.type)" size="small">{{ row.typeText }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="content" label="操作内容" />
          <el-table-column prop="ip" label="IP地址" width="140" />
          <el-table-column prop="time" label="操作时间" width="180" />
        </el-table>
        
        <div class="pagination-container">
          <el-pagination
            v-model:current-page="logsPage"
            v-model:page-size="logsPageSize"
            :total="logsTotal"
            layout="total, sizes, prev, pager, next"
          />
        </div>
      </el-tab-pane>

      <!-- 主题设置 -->
      <el-tab-pane label="主题设置" name="theme">
        <el-card shadow="never">
          <el-form label-width="150px">
            <el-form-item label="主题模式">
              <el-radio-group v-model="themeMode">
                <el-radio label="dark">暗色主题</el-radio>
                <el-radio label="light">亮色主题</el-radio>
              </el-radio-group>
            </el-form-item>
            <el-form-item label="主色调">
              <el-color-picker v-model="primaryColor" />
            </el-form-item>
            <el-form-item label="首页展示">
              <el-checkbox-group v-model="dashboardWidgets">
                <el-checkbox label="stats">核心指标</el-checkbox>
                <el-checkbox label="trend">健康度趋势</el-checkbox>
                <el-checkbox label="fault">故障分布</el-checkbox>
                <el-checkbox label="area">区域状态</el-checkbox>
                <el-checkbox label="actions">快捷操作</el-checkbox>
              </el-checkbox-group>
            </el-form-item>
            <el-form-item>
              <el-button type="primary" @click="saveThemeSettings">保存设置</el-button>
              <el-button @click="resetThemeSettings">恢复默认</el-button>
            </el-form-item>
          </el-form>
        </el-card>
      </el-tab-pane>
    </el-tabs>

    <!-- 用户对话框 -->
    <el-dialog v-model="userDialogVisible" :title="userDialogTitle" width="500px">
      <el-form ref="userFormRef" :model="userForm" :rules="userRules" label-width="100px">
        <el-form-item label="用户名" prop="username">
          <el-input v-model="userForm.username" placeholder="请输入用户名" />
        </el-form-item>
        <el-form-item label="姓名" prop="name">
          <el-input v-model="userForm.name" placeholder="请输入姓名" />
        </el-form-item>
        <el-form-item label="密码" prop="password" v-if="!userForm.id">
          <el-input v-model="userForm.password" type="password" placeholder="请输入密码" />
        </el-form-item>
        <el-form-item label="角色" prop="role">
          <el-select v-model="userForm.role" placeholder="请选择角色" style="width: 100%">
            <el-option label="管理员" value="admin" />
            <el-option label="维护人员" value="maintainer" />
            <el-option label="普通用户" value="user" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-radio-group v-model="userForm.status">
            <el-radio label="active">正常</el-radio>
            <el-radio label="disabled">禁用</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="userDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="saveUser">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, watch, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, User } from '@element-plus/icons-vue'

const activeTab = ref('basic')

// 基础设置
const basicForm = ref({
  maintenanceCycle: 30,
  warningThreshold: 70,
  faultLevels: ['低', '中', '高', '紧急'],
  autoAssign: true,
  emailNotify: true
})

// 用户列表
const users = ref([
  { id: 1, username: 'admin', name: '管理员', role: '管理员', status: 'active', avatar: '' },
  { id: 2, username: 'maintainer', name: '张三', role: '维护人员', status: 'active', avatar: '' },
  { id: 3, username: 'user1', name: '李四', role: '普通用户', status: 'active', avatar: '' }
])

const userDialogVisible = ref(false)
const userDialogTitle = ref('新增用户')
const userFormRef = ref(null)
const userForm = ref({
  username: '',
  name: '',
  password: '',
  role: 'user',
  status: 'active'
})

const userRules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  name: [{ required: true, message: '请输入姓名', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }],
  role: [{ required: true, message: '请选择角色', trigger: 'change' }]
}

// 日志
const logsFilter = ref({
  user: '',
  type: '',
  date: []
})

const logs = ref([
  { id: 1, user: '管理员', type: 'login', typeText: '登录', content: '用户登录系统', ip: '192.168.1.100', time: '2024-02-03 10:30:25' },
  { id: 2, user: '张三', type: 'create', typeText: '新增', content: '新增设施: 中央空调-5', ip: '192.168.1.101', time: '2024-02-03 11:15:30' },
  { id: 3, user: '李四', type: 'update', typeText: '修改', content: '修改保养计划', ip: '192.168.1.102', time: '2024-02-03 14:20:15' }
])

const logsPage = ref(1)
const logsPageSize = ref(10)
const logsTotal = ref(3)

// 主题设置
const themeMode = ref(localStorage.getItem('themeMode') || 'dark')
const primaryColor = ref(localStorage.getItem('primaryColor') || '#00F5FF')
const dashboardWidgets = ref(JSON.parse(localStorage.getItem('dashboardWidgets') || '["stats", "trend", "fault", "area", "actions"]'))

// 应用主题
const applyTheme = (mode) => {
  const root = document.documentElement
  if (mode === 'light') {
    root.setAttribute('data-theme', 'light')
  } else {
    root.removeAttribute('data-theme')
  }
  localStorage.setItem('themeMode', mode)
  // 触发全局主题变更事件，通知图表等组件更新
  window.dispatchEvent(new CustomEvent('theme-changed', { detail: { mode } }))
}

// 监听主题变化
watch(themeMode, (newMode) => {
  applyTheme(newMode)
})

// 初始化主题
onMounted(() => {
  applyTheme(themeMode.value)
})

// 方法
const saveBasicSettings = () => {
  ElMessage.success('基础设置保存成功')
}

const resetBasicSettings = () => {
  basicForm.value = {
    maintenanceCycle: 30,
    warningThreshold: 70,
    faultLevels: ['低', '中', '高', '紧急'],
    autoAssign: true,
    emailNotify: true
  }
  ElMessage.info('已恢复默认设置')
}

const handleAddUser = () => {
  userDialogTitle.value = '新增用户'
  userForm.value = {
    username: '',
    name: '',
    password: '',
    role: 'user',
    status: 'active'
  }
  userDialogVisible.value = true
}

const handleEditUser = (user) => {
  userDialogTitle.value = '编辑用户'
  userForm.value = { ...user }
  userDialogVisible.value = true
}

const handleDeleteUser = (user) => {
  ElMessageBox.confirm(
    `确定要删除用户"${user.name}"吗？`,
    '删除确认',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    }
  ).then(() => {
    const index = users.value.findIndex(u => u.id === user.id)
    if (index !== -1) {
      users.value.splice(index, 1)
      ElMessage.success('删除成功')
    }
  }).catch(() => {})
}

const saveUser = () => {
  userFormRef.value.validate((valid) => {
    if (valid) {
      if (userForm.value.id) {
        // 编辑用户
        const index = users.value.findIndex(u => u.id === userForm.value.id)
        if (index !== -1) {
          users.value[index] = { ...userForm.value }
        }
        ElMessage.success('用户信息更新成功')
      } else {
        // 新增用户
        const newUser = {
          ...userForm.value,
          id: users.value.length > 0 ? Math.max(...users.value.map(u => u.id)) + 1 : 1,
          avatar: ''
        }
        users.value.push(newUser)
        ElMessage.success('用户添加成功')
      }
      userDialogVisible.value = false
    }
  })
}

const searchLogs = () => {
  ElMessage.info('查询日志')
}

const exportLogs = () => {
  ElMessage.success('导出日志成功')
}

const getLogType = (type) => {
  const map = { login: 'success', create: 'primary', update: 'warning', delete: 'danger' }
  return map[type] || 'info'
}

const saveThemeSettings = () => {
  localStorage.setItem('themeMode', themeMode.value)
  localStorage.setItem('primaryColor', primaryColor.value)
  localStorage.setItem('dashboardWidgets', JSON.stringify(dashboardWidgets.value))
  applyTheme(themeMode.value)
  ElMessage.success('主题设置保存成功')
}

const resetThemeSettings = () => {
  themeMode.value = 'dark'
  primaryColor.value = '#00F5FF'
  dashboardWidgets.value = ['stats', 'trend', 'fault', 'area', 'actions']
  localStorage.setItem('themeMode', 'dark')
  localStorage.setItem('primaryColor', '#00F5FF')
  localStorage.setItem('dashboardWidgets', JSON.stringify(['stats', 'trend', 'fault', 'area', 'actions']))
  applyTheme('dark')
  ElMessage.info('已恢复默认主题')
}
</script>

<style scoped>
.settings-page {
  width: 100%;
}

.users-header {
  margin-bottom: 20px;
}

.users-list {
  margin-bottom: 20px;
}

.user-card {
  text-align: center;
  padding: 24px;
  background: var(--card-bg);
  border: 1px solid var(--border-color);
  border-radius: 12px;
  position: relative;
  overflow: hidden;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.user-card:hover {
  border-color: var(--primary-color);
  box-shadow: 0 0 20px var(--shadow-color);
  transform: translateY(-4px);
}

.user-avatar {
  margin-bottom: 20px;
  border: 2px solid var(--primary-color);
  padding: 4px;
  border-radius: 50%;
  display: inline-block;
}

.user-info h4 {
  font-size: 18px;
  font-weight: 700;
  color: var(--text-white);
  margin: 0 0 5px 0;
}

.user-info p {
  color: var(--text-light);
  opacity: 0.6;
  font-size: 13px;
  margin: 0 0 15px 0;
  font-family: monospace;
}

.user-role {
  margin: 20px 0;
  padding: 12px 0;
  background: rgba(0, 245, 255, 0.05);
  border-radius: 6px;
  font-size: 12px;
  color: var(--primary-color);
  font-weight: 600;
}

.user-actions {
  display: flex;
  justify-content: center;
  gap: 10px;
  margin-top: 20px;
}

.logs-filter {
  margin-bottom: 25px;
  padding: 20px;
  background: var(--area-bg);
  border-radius: 8px;
}

.pagination-container {
  display: flex;
  justify-content: flex-end;
  padding: 30px 0;
}

:deep(.el-table) {
  --el-table-bg-color: transparent;
  --el-table-tr-bg-color: transparent;
  --el-table-header-bg-color: var(--area-bg);
}
</style>
