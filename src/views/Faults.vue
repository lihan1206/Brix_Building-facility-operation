<template>
  <div class="faults-page">
    <!-- 故障工单状态池 -->
    <el-card class="status-board" shadow="hover">
      <template #header>
        <div class="card-header">
          <span class="card-title">故障工单看板</span>
          <el-button type="primary" :icon="Plus" @click="handleAdd">新建工单</el-button>
        </div>
      </template>
      
      <el-row :gutter="15">
        <el-col :xs="24" :sm="12" :md="8" :lg="4" v-for="status in statusList" :key="status.key">
          <div 
            class="status-column"
            @dragover.prevent
            @drop="handleDrop($event, status.key)"
          >
            <div class="status-header" :style="{ borderColor: status.color }">
              <span>{{ status.label }}</span>
              <el-badge :value="getOrderCount(status.key)" :type="status.type" />
            </div>
            <div class="status-body">
              <div
                v-for="order in getOrdersByStatus(status.key)"
                :key="order.id"
                class="order-card hover-scale"
                draggable="true"
                @dragstart="handleDragStart($event, order)"
                @click="showDetail(order)"
              >
                <div class="order-header">
                  <el-tag :type="getPriorityType(order.priority)" size="small">
                    {{ order.priorityText }}
                  </el-tag>
                  <span class="order-code">{{ order.code }}</span>
                </div>
                <div class="order-content">
                  <h4>{{ order.facilityName }}</h4>
                  <p>{{ order.description }}</p>
                </div>
                <div class="order-footer">
                  <span><el-icon><User /></el-icon> {{ order.reporter }}</span>
                  <span><el-icon><Clock /></el-icon> {{ order.createTime }}</span>
                </div>
              </div>
            </div>
          </div>
        </el-col>
      </el-row>
    </el-card>

    <!-- 故障统计 -->
    <el-row :gutter="20" style="margin-top: 20px;">
      <el-col :xs="24" :md="12">
        <el-card class="chart-card" shadow="hover">
          <template #header>
            <span class="card-title">故障响应时效</span>
          </template>
          <div ref="responseChartRef" style="height: 300px;"></div>
        </el-card>
      </el-col>
      
      <el-col :xs="24" :md="12">
        <el-card class="chart-card" shadow="hover">
          <template #header>
            <span class="card-title">故障统计分析</span>
          </template>
          <div ref="statsChartRef" style="height: 300px;"></div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 详情对话框 -->
    <el-dialog v-model="detailVisible" title="工单详情" width="800px">
      <div v-if="currentOrder" class="order-detail">
        <el-tabs v-model="activeTab">
          <el-tab-pane label="基本信息" name="basic">
            <el-descriptions :column="2" border>
              <el-descriptions-item label="工单编号">{{ currentOrder.code }}</el-descriptions-item>
              <el-descriptions-item label="优先级">
                <el-tag :type="getPriorityType(currentOrder.priority)">
                  {{ currentOrder.priorityText }}
                </el-tag>
              </el-descriptions-item>
              <el-descriptions-item label="设施名称">{{ currentOrder.facilityName }}</el-descriptions-item>
              <el-descriptions-item label="状态">
                <el-tag :type="getStatusTagType(currentOrder.status)">
                  {{ getStatusText(currentOrder.status) }}
                </el-tag>
              </el-descriptions-item>
              <el-descriptions-item label="报修人">{{ currentOrder.reporter }}</el-descriptions-item>
              <el-descriptions-item label="报修时间">{{ currentOrder.createTime }}</el-descriptions-item>
              <el-descriptions-item label="故障描述" :span="2">{{ currentOrder.description }}</el-descriptions-item>
            </el-descriptions>
          </el-tab-pane>
          
          <el-tab-pane label="处理详情" name="process" v-if="currentOrder.status !== 'pending'">
            <el-form :model="processForm" label-width="120px">
              <el-form-item label="故障原因">
                <el-input 
                  v-model="processForm.cause" 
                  type="textarea" 
                  :rows="3"
                  placeholder="请填写故障原因"
                  :disabled="currentOrder.status === 'completed' || currentOrder.status === 'closed'"
                />
              </el-form-item>
              <el-form-item label="处理措施">
                <el-input 
                  v-model="processForm.solution" 
                  type="textarea" 
                  :rows="3"
                  placeholder="请填写处理措施"
                  :disabled="currentOrder.status === 'completed' || currentOrder.status === 'closed'"
                />
              </el-form-item>
              <el-form-item label="更换配件">
                <el-input 
                  v-model="processForm.parts" 
                  placeholder="请填写更换的配件"
                  :disabled="currentOrder.status === 'completed' || currentOrder.status === 'closed'"
                />
              </el-form-item>
              <el-form-item label="处理时长">
                <el-input 
                  v-model="processForm.duration" 
                  placeholder="例如: 2小时"
                  :disabled="currentOrder.status === 'completed' || currentOrder.status === 'closed'"
                >
                  <template #append>小时</template>
                </el-input>
              </el-form-item>
              <el-form-item label="现场照片/视频">
                <el-upload
                  v-model:file-list="processForm.files"
                  action="#"
                  list-type="picture-card"
                  :auto-upload="false"
                  :disabled="currentOrder.status === 'completed' || currentOrder.status === 'closed'"
                >
                  <el-icon><Plus /></el-icon>
                </el-upload>
              </el-form-item>
              <el-form-item v-if="currentOrder.status === 'processing'">
                <el-button type="primary" @click="saveProcessInfo">保存处理信息</el-button>
              </el-form-item>
            </el-form>
          </el-tab-pane>
        </el-tabs>
        
        <div class="order-actions" style="margin-top: 20px; text-align: right;">
          <el-button v-if="currentOrder.status === 'pending'" type="primary" @click="handleAssign">
            派单
          </el-button>
          <el-button v-if="currentOrder.status === 'assigned'" type="success" @click="handleProcess">
            开始处理
          </el-button>
          <el-button v-if="currentOrder.status === 'processing'" type="warning" @click="handleComplete">
            提交验收
          </el-button>
          <el-button v-if="currentOrder.status === 'completed'" type="success" @click="handleAccept">
            验收通过
          </el-button>
          <el-button v-if="currentOrder.status === 'completed'" type="danger" @click="handleReject">
            驳回
          </el-button>
        </div>
      </div>
    </el-dialog>

    <!-- 新建工单对话框 -->
    <el-dialog v-model="dialogVisible" title="新建故障工单" width="600px">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="100px">
        <el-form-item label="设施" prop="facilityId">
          <el-select v-model="form.facilityId" placeholder="请选择设施" style="width: 100%">
            <el-option label="中央空调-1" value="1" />
            <el-option label="客梯-1" value="2" />
            <el-option label="消防泵" value="3" />
            <el-option label="配电柜-1" value="4" />
          </el-select>
        </el-form-item>
        <el-form-item label="优先级" prop="priority">
          <el-radio-group v-model="form.priority">
            <el-radio label="low">低</el-radio>
            <el-radio label="medium">中</el-radio>
            <el-radio label="high">高</el-radio>
            <el-radio label="urgent">紧急</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="故障描述" prop="description">
          <el-input 
            v-model="form.description" 
            type="textarea" 
            :rows="4" 
            placeholder="请详细描述故障情况" 
          />
        </el-form-item>
        <el-form-item label="附件">
          <el-upload
            action="#"
            list-type="picture-card"
            :auto-upload="false"
          >
            <el-icon><Plus /></el-icon>
          </el-upload>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit">提交</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, User, Clock } from '@element-plus/icons-vue'
import * as echarts from 'echarts'

const statusList = [
  { key: 'pending', label: '待派单', color: '#E6A23C', type: 'warning' },
  { key: 'assigned', label: '处理中', color: '#00F5FF', type: 'info' },
  { key: 'processing', label: '待验收', color: '#409EFF', type: 'primary' },
  { key: 'completed', label: '已完结', color: '#67C23A', type: 'success' },
  { key: 'rejected', label: '已驳回', color: '#F56C6C', type: 'danger' }
]

const orders = ref([
  { 
    id: 1, 
    code: 'FO-2024-001', 
    facilityName: '中央空调-1', 
    description: '空调不制冷，室内温度持续升高', 
    status: 'pending', 
    priority: 'high', 
    priorityText: '高', 
    reporter: '张三', 
    createTime: '2024-02-03 10:30' 
  },
  { 
    id: 2, 
    code: 'FO-2024-002', 
    facilityName: '客梯-1', 
    description: '电梯运行时出现异响', 
    status: 'assigned', 
    priority: 'medium', 
    priorityText: '中', 
    reporter: '李四', 
    createTime: '2024-02-03 09:15' 
  },
  { 
    id: 3, 
    code: 'FO-2024-003', 
    facilityName: '消防泵', 
    description: '消防水泵压力不足，需紧急处理', 
    status: 'processing', 
    priority: 'urgent', 
    priorityText: '紧急', 
    reporter: '王五', 
    createTime: '2024-02-02 16:20' 
  },
  { 
    id: 4, 
    code: 'FO-2024-004', 
    facilityName: '配电柜-1', 
    description: '配电柜定期检修完成', 
    status: 'completed', 
    priority: 'low', 
    priorityText: '低', 
    reporter: '赵六', 
    createTime: '2024-02-01 14:00' 
  }
])

const dialogVisible = ref(false)
const detailVisible = ref(false)
const currentOrder = ref(null)
const activeTab = ref('basic')
const formRef = ref(null)
const responseChartRef = ref(null)
const statsChartRef = ref(null)
const draggedOrder = ref(null)

const form = ref({
  facilityId: '',
  priority: 'medium',
  description: ''
})

const processForm = ref({
  cause: '',
  solution: '',
  parts: '',
  duration: '',
  files: []
})

const rules = {
  facilityId: [{ required: true, message: '请选择设施', trigger: 'change' }],
  description: [{ required: true, message: '请输入故障描述', trigger: 'blur' }]
}

let responseChart = null
let statsChart = null

onMounted(() => {
  initCharts()
})

onUnmounted(() => {
  responseChart?.dispose()
  statsChart?.dispose()
})

// 初始化图表
const initCharts = () => {
  // 响应时效漏斗图
  responseChart = echarts.init(responseChartRef.value)
  responseChart.setOption({
    backgroundColor: 'transparent',
    tooltip: { 
      trigger: 'item',
      formatter: (params) => {
        const standard = { '报修': 0, '派单': 0.5, '处理': 2, '验收': 4 }
        const actual = { '报修': 0, '派单': 0.3, '处理': 1.8, '验收': 3.5 }
        const overtime = actual[params.name] > standard[params.name]
        return `
          ${params.marker} ${params.name}<br/>
          标准时效: ${standard[params.name]}小时<br/>
          实际耗时: ${actual[params.name]}小时<br/>
          ${overtime ? '<span style="color: #F56C6C">⚠ 超时</span>' : '<span style="color: #67C23A">✓ 正常</span>'}
        `
      }
    },
    series: [{
      type: 'funnel',
      left: '10%',
      width: '80%',
      label: { 
        color: '#E0E0E0',
        formatter: '{b}: {c}%'
      },
      itemStyle: { borderColor: '#fff', borderWidth: 2 },
      data: [
        { value: 100, name: '报修', itemStyle: { color: '#00F5FF' } },
        { value: 85, name: '派单', itemStyle: { color: '#3E92CC' } },
        { value: 70, name: '处理', itemStyle: { color: '#FF6B9D' } },
        { value: 60, name: '验收', itemStyle: { color: '#67C23A' } }
      ]
    }]
  })
  
  // 故障统计分析 - 组合图
  statsChart = echarts.init(statsChartRef.value)
  statsChart.setOption({
    backgroundColor: 'transparent',
    tooltip: { trigger: 'axis', axisPointer: { type: 'cross' } },
    legend: { 
      textStyle: { color: '#E0E0E0' }, 
      top: 0 
    },
    xAxis: {
      type: 'category',
      data: ['周一', '周二', '周三', '周四', '周五', '周六', '周日'],
      axisLine: { lineStyle: { color: '#3E92CC' } }
    },
    yAxis: [
      { 
        type: 'value', 
        name: '故障数', 
        axisLine: { lineStyle: { color: '#3E92CC' } }, 
        splitLine: { lineStyle: { color: 'rgba(62, 146, 204, 0.2)' } } 
      },
      { 
        type: 'value', 
        name: '解决率%', 
        axisLine: { lineStyle: { color: '#3E92CC' } }, 
        splitLine: { show: false } 
      }
    ],
    series: [
      { 
        name: '故障发生量', 
        type: 'bar', 
        data: [12, 8, 15, 10, 18, 6, 4], 
        itemStyle: { color: '#FF6B9D' },
        markLine: {
          data: [{ type: 'average', name: '平均值' }],
          label: { formatter: '平均: {c}' }
        }
      },
      { 
        name: '故障解决率', 
        type: 'line', 
        yAxisIndex: 1, 
        data: [92, 95, 88, 96, 90, 98, 100], 
        itemStyle: { color: '#67C23A' },
        smooth: true
      }
    ]
  })
}

// 拖拽开始
const handleDragStart = (event, order) => {
  draggedOrder.value = order
  event.dataTransfer.effectAllowed = 'move'
}

// 拖拽放下
const handleDrop = (event, targetStatus) => {
  event.preventDefault()
  if (draggedOrder.value && draggedOrder.value.status !== targetStatus) {
    // 验证状态转换是否合法
    const validTransitions = {
      'pending': ['assigned'],
      'assigned': ['processing', 'pending'],
      'processing': ['completed', 'assigned'],
      'completed': ['rejected'],
      'rejected': ['assigned']
    }
    
    if (validTransitions[draggedOrder.value.status]?.includes(targetStatus)) {
      draggedOrder.value.status = targetStatus
      ElMessage.success('工单状态已更新')
    } else {
      ElMessage.warning('不支持此状态转换')
    }
    
    draggedOrder.value = null
  }
}

// 获取指定状态的工单
const getOrdersByStatus = (status) => {
  return orders.value.filter(o => o.status === status)
}

// 获取指定状态的工单数量
const getOrderCount = (status) => {
  return getOrdersByStatus(status).length
}

// 显示详情
const showDetail = (order) => {
  currentOrder.value = order
  activeTab.value = 'basic'
  
  // 加载处理信息（模拟）
  if (order.status !== 'pending') {
    processForm.value = {
      cause: '设备老化导致制冷效果下降',
      solution: '更换压缩机，清洗冷凝器',
      parts: '压缩机 x1',
      duration: '2',
      files: []
    }
  }
  
  detailVisible.value = true
}

// 新建工单
const handleAdd = () => {
  form.value = {
    facilityId: '',
    priority: 'medium',
    description: ''
  }
  dialogVisible.value = true
}

// 提交新建工单
const handleSubmit = () => {
  formRef.value.validate((valid) => {
    if (valid) {
      ElMessage.success('工单创建成功')
      dialogVisible.value = false
      // 实际应该调用API创建
    }
  })
}

// 派单
const handleAssign = () => {
  ElMessageBox.prompt('请输入处理人员', '派单', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    inputPattern: /.+/,
    inputErrorMessage: '请输入处理人员'
  }).then(({ value }) => {
    ElMessage.success(`已派单给 ${value}`)
    currentOrder.value.status = 'assigned'
    detailVisible.value = false
  }).catch(() => {})
}

// 开始处理
const handleProcess = () => {
  ElMessage.success('开始处理')
  currentOrder.value.status = 'processing'
  activeTab.value = 'process'
}

// 保存处理信息
const saveProcessInfo = () => {
  if (!processForm.value.cause || !processForm.value.solution) {
    ElMessage.warning('请填写故障原因和处理措施')
    return
  }
  ElMessage.success('处理信息已保存')
}

// 提交验收
const handleComplete = () => {
  if (!processForm.value.cause || !processForm.value.solution) {
    ElMessage.warning('请先填写完整的处理信息')
    return
  }
  
  ElMessageBox.confirm(
    '确认提交验收吗？',
    '提交确认',
    {
      confirmButtonText: '确认提交',
      cancelButtonText: '取消',
      type: 'success'
    }
  ).then(() => {
    ElMessage.success('已提交验收')
    currentOrder.value.status = 'processing'
    detailVisible.value = false
  }).catch(() => {})
}

// 验收通过
const handleAccept = () => {
  ElMessageBox.confirm(
    '确认验收通过吗？',
    '验收确认',
    {
      confirmButtonText: '验收通过',
      cancelButtonText: '取消',
      type: 'success'
    }
  ).then(() => {
    ElMessage.success('验收通过，工单已完结')
    currentOrder.value.status = 'completed'
    detailVisible.value = false
  }).catch(() => {})
}

// 驳回
const handleReject = () => {
  ElMessageBox.prompt('请输入驳回原因', '驳回工单', {
    confirmButtonText: '确定驳回',
    cancelButtonText: '取消',
    inputPattern: /.+/,
    inputErrorMessage: '请输入驳回原因',
    confirmButtonClass: 'el-button--danger'
  }).then(({ value }) => {
    ElMessage.warning(`工单已驳回: ${value}`)
    currentOrder.value.status = 'rejected'
    detailVisible.value = false
  }).catch(() => {})
}

// 获取优先级类型
const getPriorityType = (priority) => {
  const map = { low: 'info', medium: '', high: 'warning', urgent: 'danger' }
  return map[priority] || 'info'
}

// 获取状态标签类型
const getStatusTagType = (status) => {
  const map = { 
    pending: 'warning', 
    assigned: 'info', 
    processing: 'primary', 
    completed: 'success', 
    rejected: 'danger' 
  }
  return map[status] || 'info'
}

// 获取状态文本
const getStatusText = (status) => {
  return statusList.find(s => s.key === status)?.label || status
}
</script>

<style scoped>
.faults-page {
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
}

.status-column {
  margin-bottom: 20px;
  display: flex;
  flex-direction: column;
  height: 400px; /* 统一高度，更紧致 */
}

.status-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 15px;
  background: var(--area-bg);
  border-left: 4px solid;
  border-radius: 4px;
  margin-bottom: 12px;
  font-weight: 600;
  color: var(--text-white);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
}

.status-body {
  flex: 1;
  padding: 8px;
  background: var(--area-bg);
  border: 1px dashed var(--border-color);
  border-radius: 4px;
  overflow-y: auto;
  overflow-x: hidden;
}

.order-card {
  padding: 12px;
  background: var(--card-bg);
  border: 1px solid var(--border-color);
  border-radius: 8px;
  margin-bottom: 12px;
  cursor: move;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  position: relative;
  overflow: hidden;
  height: 150px; /* 稍微再增加一点高度，给予更多空间 */
  display: flex;
  flex-direction: column;
}

.order-card:hover {
  border-color: var(--primary-color);
  box-shadow: 0 0 15px var(--shadow-color);
  transform: translateY(-2px);
}

.order-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
  flex-shrink: 0; /* 防止内容多时头部被压缩 */
}

.order-code {
  font-size: 11px;
  color: var(--primary-color);
  font-family: monospace;
}

.order-content {
  flex: 1;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.order-content h4 {
  font-size: 15px;
  font-weight: 600;
  color: var(--text-white);
  margin: 0 0 4px 0;
  flex-shrink: 0;
}

.order-content p {
  font-size: 12px;
  color: var(--text-light);
  margin: 0;
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  text-overflow: ellipsis;
  flex: 1; /* 让段落占据剩余空间 */
}

.order-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px solid rgba(0, 245, 255, 0.1);
  font-size: 11px;
  color: var(--text-light);
  flex-shrink: 0; /* 防止内容多时底部被压缩 */
}

.order-footer span {
  display: flex;
  align-items: center;
  gap: 4px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* 响应式 */
@media (max-width: 768px) {
  .status-body {
    min-height: 150px;
  }
}
</style>
