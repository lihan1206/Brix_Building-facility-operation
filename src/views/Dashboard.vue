<template>
  <div class="dashboard">
    <!-- 核心指标卡片 -->
    <el-row :gutter="20" class="stats-row">
      <el-col :xs="24" :sm="12" :lg="4.8" v-for="stat in stats" :key="stat.title" class="stat-col">
        <el-card class="stat-card hover-scale" shadow="hover">
          <div class="stat-main">
            <div class="stat-icon-wrapper" :style="{ background: stat.color }">
              <el-icon :size="24">
                <component :is="stat.icon" />
              </el-icon>
            </div>
            <div class="stat-data">
              <el-statistic :value="stat.value" :title="stat.title" class="custom-statistic">
                <template #suffix v-if="stat.suffix">{{ stat.suffix }}</template>
              </el-statistic>
              <div class="stat-footer">
                <span class="trend-label">较上月</span>
                <span class="trend-value" :class="stat.trend > 0 ? 'up' : 'down'">
                  {{ Math.abs(stat.trend) }}%
                  <el-icon>
                    <component :is="stat.trend > 0 ? 'CaretTop' : 'CaretBottom'" />
                  </el-icon>
                </span>
              </div>
            </div>
          </div>
          <el-progress
            :percentage="stat.percentage"
            :color="stat.color"
            :show-text="false"
            :stroke-width="4"
            style="margin-top: 15px;"
          />
        </el-card>
      </el-col>
    </el-row>

    <!-- 图表区域 -->
    <el-row :gutter="20" class="charts-row">
      <!-- 设施健康度趋势 -->
      <el-col :xs="24" :md="16">
        <el-card class="chart-card" shadow="hover">
          <template #header>
            <div class="card-header">
              <span class="card-title">设施健康度趋势</span>
              <div class="header-controls">
                <el-select 
                  v-model="facilityType" 
                  size="small" 
                  placeholder="设施类型"
                  @change="loadTrendData"
                  style="width: 120px; margin-right: 10px;"
                >
                  <el-option label="全部" value="all" />
                  <el-option label="电梯" value="elevator" />
                  <el-option label="空调" value="hvac" />
                  <el-option label="消防" value="fire" />
                  <el-option label="给排水" value="water" />
                </el-select>
                <el-radio-group v-model="trendPeriod" size="small" @change="loadTrendData">
                  <el-radio-button label="week">本周</el-radio-button>
                  <el-radio-button label="month">本月</el-radio-button>
                </el-radio-group>
              </div>
            </div>
          </template>
          <div ref="trendChartRef" class="chart" style="height: 300px;"></div>
        </el-card>
      </el-col>

      <!-- 故障类型分布 -->
      <el-col :xs="24" :md="8">
        <el-card class="chart-card" shadow="hover">
          <template #header>
            <div class="card-header">
              <span class="card-title">故障类型分布</span>
              <el-tag size="small" type="info">本月</el-tag>
            </div>
          </template>
          <div ref="faultChartRef" class="chart" style="height: 300px;"></div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="20" class="charts-row">
      <!-- 区域设施状态地图 -->
      <el-col :xs="24" :md="12">
        <el-card class="chart-card" shadow="hover">
          <template #header>
            <div class="card-header">
              <span class="card-title">区域设施状态地图</span>
              <el-tag size="small" type="success">可点击查看详情</el-tag>
            </div>
          </template>
          <div ref="areaChartRef" class="chart" style="height: 350px;"></div>
        </el-card>
      </el-col>

      <!-- 快捷操作 -->
      <el-col :xs="24" :md="12">
        <el-card class="chart-card" shadow="hover">
          <template #header>
            <span class="card-title">快捷操作</span>
          </template>
          <div class="quick-actions">
            <div
              v-for="action in quickActions"
              :key="action.title"
              class="action-item hover-scale"
              @click="handleAction(action.path)"
            >
              <div class="action-icon" :style="{ background: action.color }">
                <el-icon :size="35">
                  <component :is="action.icon" />
                </el-icon>
              </div>
              <div class="action-info">
                <div class="action-title">{{ action.title }}</div>
                <div class="action-desc">{{ action.desc }}</div>
              </div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 区域详情对话框 -->
    <el-dialog
      v-model="areaDialogVisible"
      :title="`${selectedArea} - 设施详情`"
      width="70%"
      @close="handleDialogClose"
    >
      <el-table :data="areaFacilities" stripe style="width: 100%">
        <el-table-column prop="name" label="设施名称" width="180" />
        <el-table-column prop="type" label="设施类型" width="120" />
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="getStatusType(row.status)">{{ row.status }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="health" label="健康度" width="120">
          <template #default="{ row }">
            <el-progress :percentage="row.health" :color="getHealthColor(row.health)" />
          </template>
        </el-table-column>
        <el-table-column prop="lastMaintenance" label="上次保养" width="150" />
        <el-table-column prop="nextMaintenance" label="下次保养" width="150" />
        <el-table-column label="操作" fixed="right" width="150">
          <template #default="{ row }">
            <el-button link type="primary" size="small" @click="viewFacilityDetail(row.id)">
              查看详情
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import * as echarts from 'echarts'
import { getDashboardData } from '@/api/facility'
import { CaretTop, CaretBottom, OfficeBuilding, Tools, Warning, CircleCheck, Timer } from '@element-plus/icons-vue'
import { getLineChartOption, getPieChartOption, getBarChartOption, getChartTextColor } from '@/utils/chart'

const router = useRouter()

// 统计数据
const stats = ref([
  {
    title: '在运设施总数',
    value: 1256,
    suffix: '',
    percentage: 85,
    trend: 12,
    icon: 'OfficeBuilding',
    color: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
  },
  {
    title: '待保养设备数',
    value: 45,
    suffix: '台',
    percentage: 15,
    trend: -8,
    icon: 'Tools',
    color: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)'
  },
  {
    title: '故障设备数',
    value: 12,
    suffix: '台',
    percentage: 5,
    trend: -15,
    icon: 'Warning',
    color: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)'
  },
  {
    title: '本月保养完成率',
    value: 92,
    suffix: '%',
    percentage: 92,
    trend: 8,
    icon: 'CircleCheck',
    color: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)'
  },
  {
    title: '故障响应及时率',
    value: 96,
    suffix: '%',
    percentage: 96,
    trend: 3,
    icon: 'Timer',
    color: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)'
  }
])

// 快捷操作
const quickActions = ref([
  {
    title: '紧急故障处理',
    desc: '查看并处理紧急故障',
    icon: 'Warning',
    color: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
    path: '/faults?priority=urgent'
  },
  {
    title: '本月保养计划',
    desc: '查看本月保养任务',
    icon: 'Calendar',
    color: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
    path: '/maintenance?period=month'
  },
  {
    title: '设施台账',
    desc: '查看设施档案信息',
    icon: 'Document',
    color: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    path: '/facilities'
  },
  {
    title: '能耗分析',
    desc: '查看能耗统计数据',
    icon: 'TrendCharts',
    color: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
    path: '/energy'
  }
])

const trendPeriod = ref('week')
const facilityType = ref('all')
const trendChartRef = ref(null)
const faultChartRef = ref(null)
const areaChartRef = ref(null)

// 区域详情对话框
const areaDialogVisible = ref(false)
const selectedArea = ref('')
const areaFacilities = ref([])

let trendChart = null
let faultChart = null
let areaChart = null

onMounted(() => {
  initCharts()
  loadDashboardData()
  
  // 监听窗口大小变化
  window.addEventListener('resize', handleResize)
  // 监听主题变化
  window.addEventListener('theme-changed', handleThemeChange)
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
  window.removeEventListener('theme-changed', handleThemeChange)
  trendChart?.dispose()
  faultChart?.dispose()
  areaChart?.dispose()
})

// 处理主题变化
const handleThemeChange = () => {
  // 重新加载数据以更新图表颜色
  loadDashboardData()
}

// 初始化图表
const initCharts = () => {
  trendChart = echarts.init(trendChartRef.value)
  faultChart = echarts.init(faultChartRef.value)
  areaChart = echarts.init(areaChartRef.value)
  
  // 为区域图表添加点击事件
  areaChart.on('click', (params) => {
    if (params.componentType === 'series') {
      handleAreaClick(params.name)
    }
  })
}

// 加载Dashboard数据
const loadDashboardData = async () => {
  try {
    // 模拟数据，实际应该从API获取
    loadTrendData()
    loadFaultData()
    loadAreaData()
  } catch (error) {
    console.error('加载数据失败:', error)
    ElMessage.error('加载数据失败')
  }
}

// 加载趋势数据
const loadTrendData = () => {
  let data = {}
  
  if (facilityType.value === 'all') {
    // 全部设施类型
    data = {
      xData: trendPeriod.value === 'week' 
        ? ['周一', '周二', '周三', '周四', '周五', '周六', '周日']
        : ['第1周', '第2周', '第3周', '第4周'],
      series: [
        {
          name: '电梯系统',
          data: trendPeriod.value === 'week' 
            ? [92, 91, 93, 92, 94, 93, 95]
            : [90, 92, 93, 94],
          itemStyle: { color: '#3E92CC' }
        },
        {
          name: '空调系统',
          data: trendPeriod.value === 'week' 
            ? [85, 87, 86, 88, 90, 89, 91]
            : [85, 87, 89, 90],
          itemStyle: { color: '#00F5FF' }
        },
        {
          name: '消防系统',
          data: trendPeriod.value === 'week' 
            ? [88, 89, 87, 90, 89, 91, 90]
            : [88, 89, 90, 91],
          itemStyle: { color: '#FF6B9D' }
        },
        {
          name: '给排水系统',
          data: trendPeriod.value === 'week' 
            ? [86, 87, 88, 87, 89, 88, 90]
            : [86, 87, 88, 89],
          itemStyle: { color: '#FFA500' }
        }
      ]
    }
  } else {
    // 单个设施类型
    const typeNames = {
      elevator: '电梯系统',
      hvac: '空调系统',
      fire: '消防系统',
      water: '给排水系统'
    }
    const typeColors = {
      elevator: '#3E92CC',
      hvac: '#00F5FF',
      fire: '#FF6B9D',
      water: '#FFA500'
    }
    
    data = {
      xData: trendPeriod.value === 'week' 
        ? ['周一', '周二', '周三', '周四', '周五', '周六', '周日']
        : ['第1周', '第2周', '第3周', '第4周'],
      series: [
        {
          name: typeNames[facilityType.value],
          data: trendPeriod.value === 'week' 
            ? [85, 87, 86, 88, 90, 89, 91]
            : [85, 87, 89, 90],
          itemStyle: { color: typeColors[facilityType.value] }
        }
      ]
    }
  }
  
  trendChart.setOption(getLineChartOption(data))
}

// 加载故障数据（按类型和等级）
const loadFaultData = () => {
  const data = [
    { value: 35, name: '电梯故障', level: '紧急', health: 40 },
    { value: 28, name: '空调故障', level: '一般', health: 65 },
    { value: 18, name: '消防故障', level: '紧急', health: 30 },
    { value: 12, name: '给排水', level: '一般', health: 70 },
    { value: 7, name: '其他', level: '轻微', health: 85 }
  ]
  
  const option = getPieChartOption(data.map(d => ({
    name: d.name,
    value: d.value,
    itemStyle: {
      color: d.health < 40 ? '#F56C6C' : d.health < 70 ? '#E6A23C' : '#67C23A'
    }
  })))
  
  option.title = {
    text: '健康度现状',
    left: 'center',
    top: 'center',
    textStyle: {
      color: 'var(--primary-color)',
      fontSize: 14
    }
  }
  
  option.tooltip.formatter = (params) => {
    const item = data.find(d => d.name === params.name)
    const levelColor = item.level === '紧急' ? '#F56C6C' : item.level === '一般' ? '#E6A23C' : '#67C23A'
    return `
      ${params.marker} ${params.name}<br/>
      数量: ${params.value}<br/>
      <span style="color: ${levelColor}">状态: ${item.level}</span><br/>
      健康度: ${item.health}%
    `
  }
  
  faultChart.setOption(option)
}

// 加载区域数据 (Heatmap 形式展示健康度)
const loadAreaData = () => {
  const regions = ['A栋', 'B栋', 'C栋', 'D栋', 'E栋']
  const floors = ['1-5F', '6-10F', '11-15F', '16-20F']
  
  // 模拟健康度数据 [floorIndex, regionIndex, healthScore]
  const data = []
  for (let i = 0; i < floors.length; i++) {
    for (let j = 0; j < regions.length; j++) {
      data.push([j, i, Math.floor(Math.random() * 40 + 60)])
    }
  }

  const option = {
    tooltip: {
      position: 'top',
      formatter: (params) => {
        return `${regions[params.value[0]]} ${floors[params.value[1]]}<br/>健康度: ${params.value[2]}%`
      }
    },
    grid: {
      top: '10%',
      bottom: '15%',
      left: '15%',
      right: '5%'
    },
    xAxis: {
      type: 'category',
      data: regions,
      splitArea: { show: true },
      axisLabel: { color: getChartTextColor() }
    },
    yAxis: {
      type: 'category',
      data: floors,
      splitArea: { show: true },
      axisLabel: { color: getChartTextColor() }
    },
    visualMap: {
      min: 60,
      max: 100,
      calculable: true,
      orient: 'horizontal',
      left: 'center',
      bottom: '0%',
      inRange: {
        color: ['#F56C6C', '#E6A23C', '#67C23A']
      },
      textStyle: { color: getChartTextColor(), fontSize: 10 }
    },
    series: [{
      name: '区域健康度',
      type: 'heatmap',
      data: data,
      label: {
        show: true,
        formatter: (p) => p.value[2],
        color: '#fff'
      },
      emphasis: {
        itemStyle: {
          shadowBlur: 10,
          shadowColor: 'rgba(0, 0, 0, 0.5)'
        }
      }
    }]
  }
  
  areaChart.setOption(option)
}

// 处理区域点击事件
const handleAreaClick = (areaName) => {
  selectedArea.value = areaName
  // 模拟加载该区域的设施数据
  areaFacilities.value = [
    {
      id: 1,
      name: '电梯-01',
      type: '电梯',
      status: '正常',
      health: 95,
      lastMaintenance: '2026-01-15',
      nextMaintenance: '2026-02-15'
    },
    {
      id: 2,
      name: '空调-01',
      type: '空调',
      status: '待保养',
      health: 78,
      lastMaintenance: '2025-12-20',
      nextMaintenance: '2026-02-05'
    },
    {
      id: 3,
      name: '消防-01',
      type: '消防',
      status: '正常',
      health: 92,
      lastMaintenance: '2026-01-10',
      nextMaintenance: '2026-03-10'
    },
    {
      id: 4,
      name: '给排水-01',
      type: '给排水',
      status: '故障',
      health: 45,
      lastMaintenance: '2025-11-30',
      nextMaintenance: '待修复'
    }
  ]
  areaDialogVisible.value = true
}

// 关闭对话框
const handleDialogClose = () => {
  areaDialogVisible.value = false
  selectedArea.value = ''
  areaFacilities.value = []
}

// 查看设施详情
const viewFacilityDetail = (id) => {
  router.push(`/facilities/${id}`)
}

// 获取状态类型
const getStatusType = (status) => {
  const typeMap = {
    '正常': 'success',
    '待保养': 'warning',
    '故障': 'danger'
  }
  return typeMap[status] || 'info'
}

// 获取健康度颜色
const getHealthColor = (health) => {
  if (health >= 80) return '#67C23A'
  if (health >= 60) return '#E6A23C'
  return '#F56C6C'
}

// 处理窗口大小变化
const handleResize = () => {
  trendChart?.resize()
  faultChart?.resize()
  areaChart?.resize()
}

// 处理快捷操作
const handleAction = (path) => {
  router.push(path)
}
</script>

<style scoped>
.dashboard {
  width: 100%;
  height: 100%;
}

.stats-row,
.charts-row {
  margin-bottom: 20px;
}

/* 统计卡片 */
.stat-col {
  flex: 0 0 20%;
  max-width: 20%;
}

.stat-card {
  height: 100%;
}

.stat-card :deep(.el-card__body) {
  padding: 15px;
}

.stat-main {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}

.stat-icon-wrapper {
  width: 44px;
  height: 44px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  flex-shrink: 0;
}

.stat-data {
  flex: 1;
  min-width: 0;
}

.custom-statistic :deep(.el-statistic__content) {
  font-size: 24px;
  font-weight: 700;
  color: var(--primary-color) !important;
}

.custom-statistic :deep(.el-statistic__head) {
  font-size: 13px;
  margin-bottom: 4px;
}

.stat-footer {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 4px;
}

.trend-label {
  font-size: 11px;
  color: var(--text-light);
  opacity: 0.6;
}

.trend-value {
  display: flex;
  align-items: center;
  font-size: 11px;
  font-weight: 600;
}

.trend-value.up {
  color: #67C23A;
}

.trend-value.down {
  color: #F56C6C;
}

/* 图表卡片 */
.chart-card {
  height: 100%;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
}

.header-controls {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
}

.card-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--primary-color);
}

.chart {
  width: 100%;
}

/* 快捷操作 */
.quick-actions {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 15px;
  padding: 10px 0;
}

.action-item {
  display: flex;
  align-items: center;
  gap: 15px;
  padding: 20px;
  background: var(--area-bg);
  border: 1px solid rgba(0, 245, 255, 0.2);
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.action-item:hover {
  border-color: var(--primary-color);
  background: rgba(0, 245, 255, 0.05);
  transform: translateY(-2px);
}

.action-icon {
  width: 60px;
  height: 60px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  flex-shrink: 0;
}

.action-info {
  flex: 1;
}

.action-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-light);
  margin-bottom: 5px;
}

.action-desc {
  font-size: 12px;
  color: var(--text-light);
  opacity: 0.7;
}

/* 响应式 */
@media (max-width: 768px) {
  .quick-actions {
    grid-template-columns: 1fr;
  }
  
  .stat-value {
    font-size: 24px;
  }
  
  .stat-icon,
  .action-icon {
    width: 50px;
    height: 50px;
  }
  
  .header-controls {
    width: 100%;
  }
  
  .header-controls :deep(.el-select),
  .header-controls :deep(.el-radio-group) {
    width: 100%;
  }
}

/* 动画效果 */
.hover-scale {
  transition: transform 0.3s ease;
}

.hover-scale:hover {
  transform: translateY(-2px);
}
</style>
