<template>
  <div class="maintenance-page">
    <!-- 保养提醒 -->
    <el-alert
      v-if="overdueCount > 0"
      title="保养提醒"
      type="error"
      :closable="false"
      style="margin-bottom: 20px;"
    >
      <template #default>
        有 <strong>{{ overdueCount }}</strong> 个设施超期未保养，
        <strong>{{ upcomingCount }}</strong> 个设施即将到保养周期
        <el-button link type="danger" @click="showOverdueList">查看详情</el-button>
      </template>
    </el-alert>

    <el-row :gutter="20">
      <!-- 进度看板 -->
      <el-col :xs="24" :md="8">
        <el-card class="progress-card" shadow="hover">
          <template #header>
            <span class="card-title">月度保养达成率</span>
          </template>
          <div class="ring-chart-container">
            <div ref="progressChartRef" style="height: 250px;"></div>
            <div class="ring-center">
              <div class="ring-value">{{ overallProgress }}%</div>
              <div class="ring-label">已完成/计划</div>
            </div>
          </div>
        </el-card>
      </el-col>

      <!-- 各类型设施保养进度 -->
      <el-col :xs="24" :md="16">
        <el-card class="category-progress-card" shadow="hover">
          <template #header>
            <span class="card-title">各类型设施保养进度</span>
          </template>
          <div class="category-progress-list">
            <div
              v-for="category in categoryProgress"
              :key="category.type"
              class="category-progress-item"
            >
              <div class="category-info">
                <div class="category-icon" :style="{ background: category.color }">
                  <el-icon :size="24">
                    <component :is="category.icon" />
                  </el-icon>
                </div>
                <div class="category-detail">
                  <div class="category-name">{{ category.name }}</div>
                  <div class="category-stats">
                    已完成 {{ category.completed }} / 总计 {{ category.total }}
                  </div>
                </div>
              </div>
              <div class="category-progress-bar">
                <el-progress
                  :percentage="category.progress"
                  :color="getProgressColor(category.progress)"
                  :stroke-width="12"
                />
              </div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 保养统计 -->
    <el-row :gutter="20" style="margin-top: 20px;">
      <el-col :span="24">
        <el-card class="chart-card" shadow="hover">
          <template #header>
            <span class="card-title">近3个月保养统计</span>
          </template>
          <div ref="statsChartRef" style="height: 300px;"></div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 保养计划时间轴 -->
    <el-card class="timeline-card" shadow="hover" style="margin-top: 20px;">
      <template #header>
        <div class="card-header">
          <span class="card-title">保养计划时间轴</span>
          <div>
            <el-radio-group v-model="filterStatus" size="small" @change="handleFilterChange">
              <el-radio-button label="all">全部</el-radio-button>
              <el-radio-button label="pending">待保养</el-radio-button>
              <el-radio-button label="ongoing">保养中</el-radio-button>
              <el-radio-button label="completed">已完成</el-radio-button>
            </el-radio-group>
            <el-button type="primary" :icon="Plus" @click="handleAdd" style="margin-left: 10px;">
              新增计划
            </el-button>
          </div>
        </div>
      </template>
      
      <el-timeline>
        <el-timeline-item
          v-for="plan in filteredPlans"
          :key="plan.id"
          :timestamp="plan.date"
          :type="getTimelineType(plan.status)"
          placement="top"
        >
          <el-card 
            class="plan-card" 
            :class="{ 'overdue': plan.overdue }"
            draggable="true"
            @dragstart="handleDragStart($event, plan)"
            @dragover.prevent
            @drop="handleDrop($event, plan)"
          >
            <div class="plan-header">
              <div>
                <h4>
                  {{ plan.facilityName }}
                  <el-tag v-if="plan.overdue" type="danger" size="small" style="margin-left: 10px;">
                    超期
                  </el-tag>
                  <el-tag v-if="plan.upcoming" type="warning" size="small" style="margin-left: 10px;">
                    即将到期
                  </el-tag>
                </h4>
                <p>{{ plan.description }}</p>
              </div>
              <el-tag :type="getStatusType(plan.status)">{{ plan.statusText }}</el-tag>
            </div>
            <div class="plan-meta">
              <span><el-icon><User /></el-icon> 负责人: {{ plan.person }}</span>
              <span><el-icon><Clock /></el-icon> 预计完成: {{ plan.estimatedTime }}</span>
            </div>
            <div class="plan-footer">
              <el-button-group>
                <el-button size="small" @click="handleEdit(plan)">编辑</el-button>
                <el-button 
                  size="small" 
                  type="success" 
                  v-if="plan.status === 'pending'" 
                  @click="handleStart(plan)"
                >
                  开始保养
                </el-button>
                <el-button 
                  size="small" 
                  type="primary" 
                  v-if="plan.status === 'ongoing'" 
                  @click="handleComplete(plan)"
                >
                  完成
                </el-button>
                <el-button 
                  size="small" 
                  type="danger" 
                  @click="handleDelete(plan)"
                >
                  删除
                </el-button>
              </el-button-group>
            </div>
          </el-card>
        </el-timeline-item>
      </el-timeline>
    </el-card>

    <!-- 新增/编辑对话框 -->
    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="600px">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="100px">
        <el-form-item label="设施" prop="facilityId">
          <el-select v-model="form.facilityId" placeholder="请选择设施" style="width: 100%">
            <el-option label="中央空调-1" value="1" />
            <el-option label="客梯-1" value="2" />
            <el-option label="消防泵" value="3" />
            <el-option label="配电柜-1" value="4" />
          </el-select>
        </el-form-item>
        <el-form-item label="保养日期" prop="date">
          <el-date-picker 
            v-model="form.date" 
            type="date" 
            placeholder="选择日期" 
            style="width: 100%" 
          />
        </el-form-item>
        <el-form-item label="预计完成时间" prop="estimatedTime">
          <el-input v-model="form.estimatedTime" placeholder="例如: 2小时" />
        </el-form-item>
        <el-form-item label="负责人" prop="person">
          <el-input v-model="form.person" placeholder="请输入负责人" />
        </el-form-item>
        <el-form-item label="保养内容" prop="description">
          <el-input 
            v-model="form.description" 
            type="textarea" 
            :rows="3" 
            placeholder="请输入保养内容" 
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit">确定</el-button>
      </template>
    </el-dialog>

    <!-- 超期设施列表对话框 -->
    <el-dialog v-model="overdueDialogVisible" title="超期未保养设施" width="800px">
      <el-table :data="overdueFacilities" stripe>
        <el-table-column prop="name" label="设施名称" width="150" />
        <el-table-column prop="code" label="设施编号" width="120" />
        <el-table-column prop="location" label="位置" width="120" />
        <el-table-column prop="lastMaintenance" label="上次保养" width="120" />
        <el-table-column prop="overdueDays" label="超期天数" width="100">
          <template #default="{ row }">
            <el-tag type="danger">{{ row.overdueDays }} 天</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" size="small" @click="createMaintenancePlan(row)">
              生成保养工单
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { ElMessage, ElMessageBox, ElNotification } from 'element-plus'
import { Plus, User, Clock } from '@element-plus/icons-vue'
import * as echarts from 'echarts'
import { getGaugeChartOption, getBarChartOption } from '@/utils/chart'

// 整体进度
const overallProgress = ref(82)
const overdueCount = ref(3)
const upcomingCount = ref(5)

// 各类型设施保养进度
const categoryProgress = ref([
  { 
    type: 'elevator', 
    name: '电梯系统', 
    icon: 'Sort', 
    completed: 8, 
    total: 10, 
    progress: 80,
    color: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
  },
  { 
    type: 'hvac', 
    name: '空调系统', 
    icon: 'Sunny', 
    completed: 28, 
    total: 30, 
    progress: 93,
    color: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)'
  },
  { 
    type: 'fire', 
    name: '消防系统', 
    icon: 'Smoking', 
    completed: 19, 
    total: 20, 
    progress: 95,
    color: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)'
  },
  { 
    type: 'power', 
    name: '供电系统', 
    icon: 'Lightning', 
    completed: 14, 
    total: 18, 
    progress: 78,
    color: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)'
  },
  { 
    type: 'water', 
    name: '给排水', 
    icon: 'Drizzling', 
    completed: 22, 
    total: 25, 
    progress: 88,
    color: 'linear-gradient(135deg, #30cfd0 0%, #330867 100%)'
  }
])

// 保养计划列表
const plans = ref([
  { 
    id: 1, 
    facilityName: '中央空调-1', 
    description: '定期清洗过滤网、检查制冷剂', 
    date: '2024-02-05', 
    estimatedTime: '2小时',
    status: 'pending', 
    statusText: '待保养', 
    person: '张三',
    overdue: false,
    upcoming: true
  },
  { 
    id: 2, 
    facilityName: '客梯-1', 
    description: '电梯年检维护、钢丝绳检查', 
    date: '2024-02-03', 
    estimatedTime: '4小时',
    status: 'ongoing', 
    statusText: '保养中', 
    person: '李四',
    overdue: false,
    upcoming: false
  },
  { 
    id: 3, 
    facilityName: '消防泵', 
    description: '消防设备检查、水泵测试', 
    date: '2024-02-01', 
    estimatedTime: '3小时',
    status: 'completed', 
    statusText: '已完成', 
    person: '王五',
    overdue: false,
    upcoming: false
  },
  { 
    id: 4, 
    facilityName: '配电柜-1', 
    description: '电气设备检查、接线检测', 
    date: '2024-01-28', 
    estimatedTime: '2小时',
    status: 'pending', 
    statusText: '待保养', 
    person: '赵六',
    overdue: true,
    upcoming: false
  }
])

// 超期设施列表
const overdueFacilities = ref([
  { name: '配电柜-1', code: 'POW-001', location: 'B栋配电间', lastMaintenance: '2023-10-15', overdueDays: 15 },
  { name: '水泵-2', code: 'WAT-002', location: '地下室', lastMaintenance: '2023-11-20', overdueDays: 8 },
  { name: '监控摄像头-5', code: 'SEC-005', location: 'C栋3层', lastMaintenance: '2023-12-01', overdueDays: 5 }
])

const filterStatus = ref('all')
const dialogVisible = ref(false)
const dialogTitle = ref('新增保养计划')
const overdueDialogVisible = ref(false)
const formRef = ref(null)
const progressChartRef = ref(null)
const statsChartRef = ref(null)
const draggedPlan = ref(null)

const form = ref({
  facilityId: '',
  date: '',
  estimatedTime: '',
  person: '',
  description: ''
})

const rules = {
  facilityId: [{ required: true, message: '请选择设施', trigger: 'change' }],
  date: [{ required: true, message: '请选择日期', trigger: 'change' }],
  estimatedTime: [{ required: true, message: '请输入预计完成时间', trigger: 'blur' }],
  person: [{ required: true, message: '请输入负责人', trigger: 'blur' }],
  description: [{ required: true, message: '请输入保养内容', trigger: 'blur' }]
}

// 过滤后的计划列表
const filteredPlans = computed(() => {
  if (filterStatus.value === 'all') {
    return plans.value
  }
  return plans.value.filter(p => p.status === filterStatus.value)
})

let progressChart = null
let statsChart = null

onMounted(() => {
  initCharts()
  showMaintenanceNotifications()
})

onUnmounted(() => {
  progressChart?.dispose()
  statsChart?.dispose()
})

// 初始化图表
const initCharts = () => {
  // 进度图表 - 环形图
  progressChart = echarts.init(progressChartRef.value)
  progressChart.setOption({
    series: [
      {
        type: 'pie',
        radius: ['65%', '85%'],
        avoidLabelOverlap: false,
        label: { show: false },
        emphasis: { disabled: true },
        data: [
          { 
            value: overallProgress.value, 
            name: '已完成',
            itemStyle: {
              color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                { offset: 0, color: 'var(--primary-color)' },
                { offset: 1, color: 'var(--secondary-color)' }
              ])
            }
          },
          { 
            value: 100 - overallProgress.value, 
            name: '未完成',
            itemStyle: { color: 'var(--area-bg)' }
          }
        ]
      }
    ]
  })
  
  // 统计图表 - 完成量 vs 逾期量
  statsChart = echarts.init(statsChartRef.value)
  statsChart.setOption(getBarChartOption({
    xData: ['电梯', '空调', '消防', '供电', '给排水'],
    series: [
      {
        name: '完成量',
        data: [8, 28, 19, 14, 22],
        itemStyle: { color: '#67C23A' }
      },
      {
        name: '逾期量',
        data: [2, 2, 1, 4, 3],
        itemStyle: { color: '#F56C6C' }
      }
    ]
  }))
}

// 显示保养提醒通知
const showMaintenanceNotifications = () => {
  if (overdueCount.value > 0) {
    ElNotification({
      title: '保养提醒',
      message: `有 ${overdueCount.value} 个设施超期未保养，请及时处理！`,
      type: 'error',
      duration: 0,
      onClick: () => {
        showOverdueList()
      }
    })
  }
  
  if (upcomingCount.value > 0) {
    ElNotification({
      title: '保养提醒',
      message: `有 ${upcomingCount.value} 个设施即将到保养周期`,
      type: 'warning',
      duration: 5000
    })
  }
}

// 显示超期列表
const showOverdueList = () => {
  overdueDialogVisible.value = true
}

// 生成保养工单
const createMaintenancePlan = (facility) => {
  ElMessage.success(`已为 ${facility.name} 生成保养工单`)
  overdueDialogVisible.value = false
  // 实际应该创建新的保养计划
}

// 获取进度颜色
const getProgressColor = (progress) => {
  if (progress >= 90) return '#67C23A'
  if (progress >= 70) return '#E6A23C'
  return '#F56C6C'
}

// 筛选变化
const handleFilterChange = () => {
  // 筛选逻辑已通过computed实现
}

// 拖拽开始
const handleDragStart = (event, plan) => {
  draggedPlan.value = plan
  event.dataTransfer.effectAllowed = 'move'
}

// 拖拽放下
const handleDrop = (event, targetPlan) => {
  event.preventDefault()
  if (draggedPlan.value && draggedPlan.value.id !== targetPlan.id) {
    // 交换两个计划的日期
    const tempDate = draggedPlan.value.date
    draggedPlan.value.date = targetPlan.date
    targetPlan.date = tempDate
    
    ElMessage.success('保养时间已调整')
    draggedPlan.value = null
  }
}

// 新增计划
const handleAdd = () => {
  dialogTitle.value = '新增保养计划'
  form.value = {
    facilityId: '',
    date: '',
    estimatedTime: '',
    person: '',
    description: ''
  }
  dialogVisible.value = true
}

// 编辑计划
const handleEdit = (plan) => {
  dialogTitle.value = '编辑保养计划'
  form.value = { ...plan }
  dialogVisible.value = true
}

// 开始保养
const handleStart = (plan) => {
  ElMessage.success('已开始保养')
  plan.status = 'ongoing'
  plan.statusText = '保养中'
}

// 完成保养
const handleComplete = (plan) => {
  ElMessageBox.confirm(
    '确认完成该保养计划吗？',
    '完成确认',
    {
      confirmButtonText: '确认完成',
      cancelButtonText: '取消',
      type: 'success'
    }
  ).then(() => {
    ElMessage.success('保养已完成')
    plan.status = 'completed'
    plan.statusText = '已完成'
    plan.overdue = false
    plan.upcoming = false
  }).catch(() => {})
}

// 删除计划
const handleDelete = (plan) => {
  ElMessageBox.confirm(
    `确定要删除保养计划"${plan.facilityName}"吗？`,
    '删除确认',
    {
      confirmButtonText: '确定删除',
      cancelButtonText: '取消',
      type: 'warning'
    }
  ).then(() => {
    const index = plans.value.findIndex(p => p.id === plan.id)
    if (index > -1) {
      plans.value.splice(index, 1)
      ElMessage.success('删除成功')
    }
  }).catch(() => {})
}

// 提交表单
const handleSubmit = () => {
  formRef.value.validate((valid) => {
    if (valid) {
      ElMessage.success('保存成功')
      dialogVisible.value = false
      // 实际应该调用API保存
    }
  })
}

// 获取时间轴类型
const getTimelineType = (status) => {
  const map = { pending: 'warning', ongoing: 'primary', completed: 'success' }
  return map[status] || 'info'
}

// 获取状态类型
const getStatusType = (status) => {
  const map = { pending: 'warning', ongoing: '', completed: 'success' }
  return map[status] || 'info'
}
</script>

<style scoped>
.maintenance-page {
  width: 100%;
}

.card-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--primary-color);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
}

/* 环形进度 */
.ring-chart-container {
  position: relative;
  display: flex;
  justify-content: center;
  align-items: center;
}

.ring-center {
  position: absolute;
  text-align: center;
}

.ring-value {
  font-size: 32px;
  font-weight: 700;
  color: var(--primary-color);
  line-height: 1;
}

.ring-label {
  font-size: 12px;
  color: var(--text-light);
  opacity: 0.6;
  margin-top: 5px;
}

/* 各类型设施保养进度 */
.category-progress-list {
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding: 10px 0;
}

.category-progress-item {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.category-info {
  display: flex;
  align-items: center;
  gap: 12px;
}

.category-icon {
  width: 50px;
  height: 50px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  flex-shrink: 0;
}

.category-detail {
  flex: 1;
}

.category-name {
  font-size: 15px;
  font-weight: 600;
  color: var(--text-light);
  margin-bottom: 3px;
}

.category-stats {
  font-size: 12px;
  color: var(--text-light);
  opacity: 0.7;
}

.category-progress-bar {
  padding-left: 62px;
}

/* 计划卡片 */
.plan-card {
  background: var(--area-bg) !important;
  border: 1px solid var(--border-color) !important;
  cursor: move;
  transition: all 0.3s ease;
  position: relative;
  overflow: hidden;
}

.plan-card::before {
  content: '';
  position: absolute;
  left: 0;
  top: 0;
  width: 4px;
  height: 100%;
  background: var(--primary-color);
  opacity: 0.8;
}

.plan-card.overdue::before {
  background: #F56C6C;
}

.plan-card.overdue {
  border-color: rgba(245, 108, 108, 0.4) !important;
  box-shadow: 0 0 10px rgba(245, 108, 108, 0.1);
}

.plan-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 12px;
}

.plan-header h4 {
  color: var(--text-light);
  margin: 0 0 5px 0;
  display: flex;
  align-items: center;
}

.plan-header p {
  color: var(--text-light);
  opacity: 0.7;
  font-size: 13px;
  margin: 0;
}

.plan-meta {
  display: flex;
  gap: 20px;
  margin-bottom: 12px;
  font-size: 13px;
  color: var(--text-light);
  opacity: 0.8;
}

.plan-meta span {
  display: flex;
  align-items: center;
  gap: 5px;
}

.plan-footer {
  padding-top: 12px;
  border-top: 1px solid rgba(0, 245, 255, 0.1);
}

/* 响应式 */
@media (max-width: 768px) {
  .card-header {
    flex-direction: column;
    align-items: flex-start;
  }
  
  .category-icon {
    width: 40px;
    height: 40px;
  }
  
  .plan-meta {
    flex-direction: column;
    gap: 5px;
  }
}
</style>
