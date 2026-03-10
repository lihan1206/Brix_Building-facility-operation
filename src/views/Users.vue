<template>
  <div class="users-container">
    <div class="page-header glass-effect">
      <div class="header-left">
        <h2 class="page-title">用户管理</h2>
        <p class="page-desc">管理系统用户及其角色权限</p>
      </div>
      <div class="header-right">
        <el-button type="primary" class="gradient-button" @click="handleAdd">
          <el-icon><Plus /></el-icon>
          添加用户
        </el-button>
      </div>
    </div>

    <!-- 搜索栏 -->
    <div class="search-bar glass-effect">
      <el-input
        v-model="searchQuery"
        placeholder="搜索用户名、邮箱..."
        prefix-icon="Search"
        clearable
        @input="handleSearch"
      />
      <el-select v-model="roleFilter" placeholder="筛选角色" clearable @change="handleSearch">
        <el-option label="全部角色" value="" />
        <el-option label="管理员" value="admin" />
        <el-option label="运维人员" value="operator" />
        <el-option label="查看人员" value="viewer" />
      </el-select>
    </div>

    <!-- 用户列表 -->
    <div class="users-table glass-effect">
      <el-table
        :data="filteredUsers"
        style="width: 100%"
        :header-cell-style="{ background: 'var(--area-bg)', color: 'var(--text-light)' }"
        v-loading="loading"
      >
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="username" label="用户名" min-width="120" />
        <el-table-column prop="email" label="邮箱" min-width="180" />
        <el-table-column label="角色" width="120">
          <template #default="{ row }">
            <el-tag :type="getRoleTagType(row.role)">
              {{ getRoleName(row.role) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="权限范围" min-width="200">
          <template #default="{ row }">
            <div class="permissions-preview">
              {{ getRoleDescription(row.role) }}
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="row.status === 'active' ? 'success' : 'info'">
              {{ row.status === 'active' ? '启用' : '禁用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="createdAt" label="创建时间" width="180" />
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="handleEdit(row)">
              <el-icon><Edit /></el-icon>
              编辑
            </el-button>
            <el-button link type="warning" @click="handleResetPassword(row)">
              <el-icon><Key /></el-icon>
              重置密码
            </el-button>
            <el-button link type="danger" @click="handleDelete(row)">
              <el-icon><Delete /></el-icon>
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <div class="pagination">
        <el-pagination
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :page-sizes="[10, 20, 50, 100]"
          :total="total"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
          @current-change="handlePageChange"
        />
      </div>
    </div>

    <!-- 添加/编辑用户对话框 -->
    <el-dialog
      v-model="dialogVisible"
      :title="dialogTitle"
      width="600px"
      class="custom-dialog"
    >
      <el-form
        ref="userFormRef"
        :model="userForm"
        :rules="userFormRules"
        label-width="100px"
      >
        <el-form-item label="用户名" prop="username">
          <el-input v-model="userForm.username" placeholder="请输入用户名" />
        </el-form-item>
        <el-form-item label="邮箱" prop="email">
          <el-input v-model="userForm.email" placeholder="请输入邮箱" />
        </el-form-item>
        <el-form-item label="密码" prop="password" v-if="!userForm.id">
          <el-input
            v-model="userForm.password"
            type="password"
            placeholder="请输入密码"
            show-password
          />
        </el-form-item>
        <el-form-item label="角色" prop="role">
          <el-select v-model="userForm.role" placeholder="请选择角色" style="width: 100%">
            <el-option label="管理员" value="admin">
              <div class="role-option">
                <span class="role-name">管理员</span>
                <span class="role-desc">拥有系统所有权限</span>
              </div>
            </el-option>
            <el-option label="运维人员" value="operator">
              <div class="role-option">
                <span class="role-name">运维人员</span>
                <span class="role-desc">可管理设施、保养和故障</span>
              </div>
            </el-option>
            <el-option label="查看人员" value="viewer">
              <div class="role-option">
                <span class="role-name">查看人员</span>
                <span class="role-desc">只能查看数据</span>
              </div>
            </el-option>
          </el-select>
        </el-form-item>
        <el-form-item label="状态" prop="status">
          <el-radio-group v-model="userForm.status">
            <el-radio label="active">启用</el-radio>
            <el-radio label="inactive">禁用</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="权限说明">
          <el-alert
            :title="getSelectedRoleInfo()"
            type="info"
            :closable="false"
            show-icon
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit" :loading="submitting">
          确定
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { ROLES, ROLE_PERMISSIONS } from '@/config/roles'
import { formatDate } from '@/utils/format'

const loading = ref(false)
const submitting = ref(false)
const searchQuery = ref('')
const roleFilter = ref('')
const currentPage = ref(1)
const pageSize = ref(10)
const total = ref(0)

const dialogVisible = ref(false)
const dialogTitle = computed(() => userForm.value.id ? '编辑用户' : '添加用户')
const userFormRef = ref(null)

// 用户表单
const userForm = ref({
  id: null,
  username: '',
  email: '',
  password: '',
  role: 'viewer',
  status: 'active'
})

// 表单验证规则
const userFormRules = {
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' },
    { min: 3, max: 20, message: '用户名长度在 3 到 20 个字符', trigger: 'blur' }
  ],
  email: [
    { required: true, message: '请输入邮箱', trigger: 'blur' },
    { type: 'email', message: '请输入正确的邮箱格式', trigger: 'blur' }
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, message: '密码长度不能少于 6 位', trigger: 'blur' }
  ],
  role: [
    { required: true, message: '请选择角色', trigger: 'change' }
  ]
}

// 模拟用户数据
const users = ref([
  {
    id: 1,
    username: 'admin',
    email: 'admin@example.com',
    role: 'admin',
    status: 'active',
    createdAt: '2024-01-01 10:00:00'
  },
  {
    id: 2,
    username: 'operator1',
    email: 'operator1@example.com',
    role: 'operator',
    status: 'active',
    createdAt: '2024-01-05 14:30:00'
  },
  {
    id: 3,
    username: 'viewer1',
    email: 'viewer1@example.com',
    role: 'viewer',
    status: 'active',
    createdAt: '2024-01-10 09:15:00'
  },
  {
    id: 4,
    username: 'operator2',
    email: 'operator2@example.com',
    role: 'operator',
    status: 'inactive',
    createdAt: '2024-01-15 16:45:00'
  }
])

// 过滤后的用户列表
const filteredUsers = computed(() => {
  let result = users.value

  // 角色筛选
  if (roleFilter.value) {
    result = result.filter(user => user.role === roleFilter.value)
  }

  // 搜索过滤
  if (searchQuery.value) {
    const query = searchQuery.value.toLowerCase()
    result = result.filter(user =>
      user.username.toLowerCase().includes(query) ||
      user.email.toLowerCase().includes(query)
    )
  }

  total.value = result.length
  
  // 分页
  const start = (currentPage.value - 1) * pageSize.value
  const end = start + pageSize.value
  return result.slice(start, end)
})

// 获取角色名称
const getRoleName = (role) => {
  return ROLE_PERMISSIONS[role]?.name || '未知角色'
}

// 获取角色描述
const getRoleDescription = (role) => {
  return ROLE_PERMISSIONS[role]?.description || ''
}

// 获取角色标签类型
const getRoleTagType = (role) => {
  const types = {
    admin: 'danger',
    operator: 'warning',
    viewer: 'info'
  }
  return types[role] || 'info'
}

// 获取选中角色的信息
const getSelectedRoleInfo = () => {
  const role = userForm.value.role
  const roleInfo = ROLE_PERMISSIONS[role]
  if (!roleInfo) return ''
  
  const permissionCount = roleInfo.permissions.length
  return `${roleInfo.name}：${roleInfo.description}（共 ${permissionCount} 项权限）`
}

// 搜索
const handleSearch = () => {
  currentPage.value = 1
}

// 分页
const handlePageChange = (page) => {
  currentPage.value = page
}

const handleSizeChange = (size) => {
  pageSize.value = size
  currentPage.value = 1
}

// 添加用户
const handleAdd = () => {
  userForm.value = {
    id: null,
    username: '',
    email: '',
    password: '',
    role: 'viewer',
    status: 'active'
  }
  dialogVisible.value = true
}

// 编辑用户
const handleEdit = (row) => {
  userForm.value = {
    id: row.id,
    username: row.username,
    email: row.email,
    password: '',
    role: row.role,
    status: row.status
  }
  dialogVisible.value = true
}

// 提交表单
const handleSubmit = async () => {
  if (!userFormRef.value) return

  await userFormRef.value.validate(async (valid) => {
    if (valid) {
      submitting.value = true
      try {
        // 模拟 API 调用
        await new Promise(resolve => setTimeout(resolve, 1000))
        
        if (userForm.value.id) {
          // 更新用户
          const index = users.value.findIndex(u => u.id === userForm.value.id)
          if (index !== -1) {
            users.value[index] = {
              ...users.value[index],
              username: userForm.value.username,
              email: userForm.value.email,
              role: userForm.value.role,
              status: userForm.value.status
            }
          }
          ElMessage.success('用户更新成功')
        } else {
          // 添加用户
          const newUser = {
            id: users.value.length + 1,
            username: userForm.value.username,
            email: userForm.value.email,
            role: userForm.value.role,
            status: userForm.value.status,
            createdAt: formatDate(new Date())
          }
          users.value.push(newUser)
          ElMessage.success('用户添加成功')
        }
        
        dialogVisible.value = false
      } catch (error) {
        ElMessage.error(error.message || '操作失败')
      } finally {
        submitting.value = false
      }
    }
  })
}

// 重置密码
const handleResetPassword = (row) => {
  ElMessageBox.prompt('请输入新密码', '重置密码', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    inputType: 'password',
    inputPattern: /.{6,}/,
    inputErrorMessage: '密码长度不能少于 6 位'
  }).then(({ value }) => {
    // 模拟 API 调用
    ElMessage.success(`用户 ${row.username} 的密码已重置`)
  }).catch(() => {})
}

// 删除用户
const handleDelete = (row) => {
  ElMessageBox.confirm(
    `确定要删除用户 "${row.username}" 吗？此操作不可恢复。`,
    '删除确认',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    }
  ).then(() => {
    const index = users.value.findIndex(u => u.id === row.id)
    if (index !== -1) {
      users.value.splice(index, 1)
      ElMessage.success('用户删除成功')
    }
  }).catch(() => {})
}

onMounted(() => {
  // 初始化数据
})
</script>

<style scoped>
.users-container {
  display: flex;
  flex-direction: column;
  gap: 20px;
  height: 100%;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px;
  border-radius: 8px;
}

.header-left {
  flex: 1;
}

.page-title {
  font-size: 24px;
  font-weight: 600;
  color: var(--primary-color);
  margin: 0 0 8px 0;
}

.page-desc {
  font-size: 14px;
  color: var(--text-light);
  opacity: 0.8;
  margin: 0;
}

.header-right {
  display: flex;
  gap: 10px;
}

.search-bar {
  display: flex;
  gap: 15px;
  padding: 20px;
  border-radius: 8px;
}

.search-bar :deep(.el-input) {
  flex: 1;
}

.search-bar :deep(.el-select) {
  width: 200px;
}

.users-table {
  flex: 1;
  padding: 20px;
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.users-table :deep(.el-table) {
  flex: 1;
  background: transparent;
  color: var(--text-light);
}

.users-table :deep(.el-table__body tr) {
  background: transparent;
}

.users-table :deep(.el-table__body tr:hover > td) {
  background: rgba(0, 245, 255, 0.05);
}

.users-table :deep(.el-table td),
.users-table :deep(.el-table th) {
  border-color: rgba(0, 245, 255, 0.1);
}

.permissions-preview {
  font-size: 13px;
  color: var(--text-light);
  opacity: 0.8;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.pagination {
  display: flex;
  justify-content: flex-end;
  margin-top: 20px;
  padding-top: 20px;
  border-top: 1px solid rgba(0, 245, 255, 0.1);
}

.role-option {
  display: flex;
  flex-direction: column;
  gap: 4px;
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

/* 对话框样式 */
.custom-dialog :deep(.el-dialog) {
  background: var(--card-bg);
  border: 1px solid var(--border-color);
  backdrop-filter: blur(10px);
}

.custom-dialog :deep(.el-dialog__title) {
  color: var(--primary-color);
}

.custom-dialog :deep(.el-form-item__label) {
  color: var(--text-light);
}

/* 响应式 */
@media (max-width: 768px) {
  .page-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 15px;
  }

  .search-bar {
    flex-direction: column;
  }

  .search-bar :deep(.el-select) {
    width: 100%;
  }
}
</style>
