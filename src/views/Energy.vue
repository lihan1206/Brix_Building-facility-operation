<template>
  <div class="energy-page">
    <!-- 能耗总览 -->
    <el-row :gutter="20">
      <el-col :xs="24" :sm="12" :md="6" v-for="(item, index) in overview" :key="item.type">
        <el-card class="energy-card hover-scale" shadow="hover">
          <div class="energy-content">
            <div class="energy-icon" :style="{ background: item.color }">
              <el-icon :size="30">
                <component :is="item.icon" />
              </el-icon>
            </div>
            <div class="energy-info">
              <div class="energy-value">
                {{ item.value }} <span class="unit">{{ item.unit }}</span>
              </div>
              <div class="energy-title">{{ item.title }}</div>
              <div class="energy-compare-group">
                <div class="energy-compare" :class="item.trend > 0 ? 'up' : 'down'">
                  同比 {{ item.trend > 0 ? '+' : '' }}{{ item.trend }}%
                </div>
                <div class="energy-compare" :class="item.monthTrend > 0 ? 'up' : 'down'">
                  环比 {{ item.monthTrend > 0 ? '+' : '' }}{{ item.monthTrend }}%
                </div>
              </div>
            </div>
          </div>
          <div :ref="el => { if (el) gaugeRefs[index] = el }" style="height: 120px; margin-top: 10px;"></div>
          <div class="gauge-status" :class="item.gauge > 80 ? 'exceed' : 'normal'">
            {{ item.gauge > 80 ? '⚠ 超出基准值' : '✓ 正常范围' }}
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 能耗趋势分析 -->
    <el-card class="chart-card" shadow="hover" style="margin-top: 20px;">
      <template #header>
        <div class="card-header">
          <span class="card-title">用电量趋势 (24h)</span>
          <el-button-group size="small">
            <el-button type="primary">实时</el-button>
            <el-button>周报</el-button>
            <el-button>月报</el-button>
          </el-button-group>
        </div>
      </template>
      <div ref="trendChartRef" style="height: 350px;"></div>
    </el-card>

    <!-- 实时强度热力图 -->
    <el-card class="chart-card" shadow="hover" style="margin-top: 20px;">
      <template #header>
        <span class="card-title">能耗分布热力强度 (樓棟/時段)</span>
      </template>
      <div ref="intensityChartRef" style="height: 250px;"></div>
    </el-card>

    <!-- 能耗构成与对比 -->
    <el-row :gutter="20" style="margin-top: 20px;">
      <el-col :xs="24" :md="8">
        <el-card class="chart-card" shadow="hover">
          <template #header>
            <span class="card-title">能耗结构分析</span>
          </template>
          <div ref="compositionChartRef" style="height: 350px;"></div>
        </el-card>
      </el-col>
      
      <el-col :xs="24" :md="16">
        <el-card class="chart-card" shadow="hover">
          <template #header>
            <div class="card-header">
              <span class="card-title">月度用电同比/环比 (2024 vs 2023)</span>
              <el-select v-model="compareType" size="small" @change="loadAreaData" style="width: 120px;">
                <el-option label="用电量" value="electric" />
                <el-option label="用水量" value="water" />
              </el-select>
            </div>
          </template>
          <div ref="areaChartRef" style="height: 350px;"></div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 异常监测 -->
    <el-row :gutter="20" style="margin-top: 20px;">
      <el-col :span="24">
        <el-card class="alert-card glass-effect" shadow="hover">
          <template #header>
            <span class="card-title">能耗异常实时监控</span>
          </template>
          <el-table :data="alerts" stripe style="width: 100%">
            <el-table-column prop="time" label="监测时间" width="150" />
            <el-table-column prop="title" label="对象" width="150" />
            <el-table-column prop="description" label="异常描述" />
            <el-table-column prop="type" label="级别" width="120">
              <template #default="{ row }">
                <el-tag :type="row.type">{{ row.type === 'error' ? '严重' : row.type === 'warning' ? '一般' : '正常' }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="建议措施">
              <template #default="{ row }">
                <span class="tech-text-small">{{ row.reason }}</span>
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, nextTick } from 'vue'
import * as echarts from 'echarts'
import { getChartTextColor } from '@/utils/chart'

const overview = ref([
  { 
    type: 'electric', 
    title: '用电量', 
    value: 12580, 
    unit: 'kWh', 
    trend: -5, 
    monthTrend: -3,
    icon: 'Lightning', 
    color: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', 
    gauge: 75,
    baseline: 80
  },
  { 
    type: 'water', 
    title: '用水量', 
    value: 3240, 
    unit: 'm³', 
    trend: -3, 
    monthTrend: -2,
    icon: 'Drizzling', 
    color: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)', 
    gauge: 68,
    baseline: 80
  },
  { 
    type: 'gas', 
    title: '燃气量', 
    value: 856, 
    unit: 'm³', 
    trend: 2, 
    monthTrend: 1,
    icon: 'Smoking', 
    color: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)', 
    gauge: 82,
    baseline: 80
  },
  { 
    type: 'cost', 
    title: '总费用', 
    value: 45680, 
    unit: '元', 
    trend: -4, 
    monthTrend: -3,
    icon: 'Money', 
    color: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)', 
    gauge: 71,
    baseline: 80
  }
])

const alerts = ref([
  { 
    id: 1, 
    title: 'A栋用电异常', 
    time: '今日 14:30',
    description: '用电量突增30%，超出平均值', 
    reason: '空调系统可能异常运行，建议检查空调控制系统',
    type: 'warning' 
  },
  { 
    id: 2, 
    title: 'B栋用水异常', 
    time: '今日 02:15',
    description: '检测到持续用水，流量异常', 
    reason: '可能存在漏水情况，建议立即检查给排水系统',
    type: 'error' 
  },
  { 
    id: 3, 
    title: 'C栋能耗优秀', 
    time: '本月统计',
    description: '本月能耗较上月下降15%', 
    reason: '节能措施效果显著，建议推广至其他楼栋',
    type: 'success' 
  },
  { 
    id: 4, 
    title: 'D栋燃气异常', 
    time: '昨日 18:45',
    description: '燃气用量突降50%', 
    reason: '可能是燃气设备故障或管道问题，需要检查',
    type: 'warning' 
  }
])

const trendPeriod = ref('day')
const areaType = ref('building')
const compareType = ref('electric')
const trendChartRef = ref(null)
const compositionChartRef = ref(null)
const areaChartRef = ref(null)
const intensityChartRef = ref(null)
const gaugeRefs = ref([])

let trendChart = null
let compositionChart = null
let areaChart = null
let intensityChart = null

onMounted(() => {
  nextTick(() => {
    initCharts()
    initGaugeCharts()
    window.addEventListener('theme-changed', handleThemeChange)
  })
})

onUnmounted(() => {
  window.removeEventListener('theme-changed', handleThemeChange)
  trendChart?.dispose()
  compositionChart?.dispose()
  areaChart?.dispose()
  intensityChart?.dispose()
})

const handleThemeChange = () => {
  // 重新加载所有图表数据以更新颜色
  loadTrendData()
  loadCompositionData()
  loadAreaData()
  loadIntensityData()
  initGaugeCharts()
}

const initCharts = () => {
  // 趋势图表
  trendChart = echarts.init(trendChartRef.value)
  loadTrendData()
  
  // 构成图表
  compositionChart = echarts.init(compositionChartRef.value)
  loadCompositionData()
  
  // 区域/对比图表
  areaChart = echarts.init(areaChartRef.value)
  loadAreaData()

  // 强度热力图
  intensityChart = echarts.init(intensityChartRef.value)
  loadIntensityData()
}

const loadIntensityData = () => {
  const textColor = getChartTextColor()
  const hours = ['00', '02', '04', '06', '08', '10', '12', '14', '16', '18', '20', '22']
  const buildings = ['A栋', 'B栋', 'C栋', 'D栋', 'E栋']
  const data = []
  for (let i = 0; i < buildings.length; i++) {
    for (let j = 0; j < hours.length; j++) {
      data.push([j, i, Math.floor(Math.random() * 100)])
    }
  }

  intensityChart.setOption({
    tooltip: { position: 'top' },
    grid: { top: '10%', bottom: '15%', left: '10%', right: '5%' },
    xAxis: { type: 'category', data: hours, axisLabel: { color: textColor } },
    yAxis: { type: 'category', data: buildings, axisLabel: { color: textColor } },
    visualMap: {
      min: 0,
      max: 100,
      calculable: true,
      orient: 'horizontal',
      left: 'center',
      bottom: '0%',
      inRange: { color: ['#67C23A', '#E6A23C', '#F56C6C'] },
      textStyle: { color: textColor, fontSize: 10 }
    },
    series: [{
      name: '能耗强度',
      type: 'heatmap',
      data: data,
      label: { show: false },
      emphasis: { itemStyle: { shadowBlur: 10, shadowColor: 'rgba(0, 0, 0, 0.5)' } }
    }]
  })
}

const loadCompositionData = () => {
  compositionChart.setOption({
    backgroundColor: 'transparent',
    tooltip: { trigger: 'item', formatter: '{b}: {c}%' },
    legend: { bottom: '5%', left: 'center', textStyle: { color: 'var(--text-light)', fontSize: 10 } },
    series: [
      {
        name: '能耗构成',
        type: 'pie',
        radius: ['40%', '70%'],
        avoidLabelOverlap: false,
        itemStyle: { borderRadius: 10, borderColor: 'rgba(0,0,0,0)', borderWidth: 2 },
        label: { show: false },
        labelLine: { show: false },
        data: [
          { value: 45, name: '暖通空调', itemStyle: { color: '#00F5FF' } },
          { value: 25, name: '照明系统', itemStyle: { color: '#3E92CC' } },
          { value: 15, name: '动力系统', itemStyle: { color: '#FF6B9D' } },
          { value: 10, name: '特殊用电', itemStyle: { color: '#67C23A' } },
          { value: 5, name: '其他', itemStyle: { color: '#E6A23C' } }
        ]
      }
    ]
  })
}

const initGaugeCharts = () => {
  // 为每个能耗卡片初始化仪表盘
  gaugeRefs.value.forEach((ref, index) => {
    if (ref) {
      const chart = echarts.init(ref)
      const item = overview.value[index]
      const isExceed = item.gauge > item.baseline
      
      chart.setOption({
        backgroundColor: 'transparent',
        series: [
          {
            type: 'gauge',
            startAngle: 180,
            endAngle: 0,
            min: 0,
            max: 100,
            radius: '90%',
            center: ['50%', '70%'],
            axisLine: {
              lineStyle: {
                width: 8,
                color: [
                  [item.baseline / 100, '#67C23A'],
                  [1, '#F56C6C']
                ]
              }
            },
            pointer: {
              itemStyle: {
                color: isExceed ? '#F56C6C' : '#00F5FF'
              },
              length: '60%'
            },
            axisTick: {
              distance: -8,
              length: 4,
              lineStyle: {
                color: '#fff',
                width: 1
              }
            },
            splitLine: {
              distance: -8,
              length: 8,
              lineStyle: {
                color: '#fff',
                width: 1
              }
            },
            axisLabel: {
              distance: 5,
        color: 'var(--chart-text-color)',
      fontSize: 10
    },
            detail: {
              valueAnimation: true,
              formatter: '{value}%',
              color: isExceed ? '#F56C6C' : '#00F5FF',
              fontSize: 16,
              offsetCenter: [0, '0%']
            },
            data: [
              {
                value: item.gauge,
                name: ''
              }
            ]
          }
        ]
      })
    }
  })
}

const loadTrendData = () => {
  const xData = trendPeriod.value === 'day'
    ? ['00:00', '04:00', '08:00', '12:00', '16:00', '20:00', '24:00']
    : trendPeriod.value === 'week'
    ? ['周一', '周二', '周三', '周四', '周五', '周六', '周日']
    : ['1月', '2月', '3月', '4月', '5月', '6月']
  
  const electricData = trendPeriod.value === 'day'
    ? [800, 600, 1200, 1800, 1600, 1400, 1000]
    : trendPeriod.value === 'week'
    ? [1200, 1100, 1500, 1800, 1600, 1400, 1300]
    : [11000, 10500, 12000, 13500, 12800, 12580]
  
  const waterData = trendPeriod.value === 'day'
    ? [200, 150, 300, 400, 380, 360, 250]
    : trendPeriod.value === 'week'
    ? [320, 280, 350, 400, 380, 360, 340]
    : [2800, 2700, 3100, 3400, 3300, 3240]
  
  // 找出高峰时段
  const maxElectric = Math.max(...electricData)
  const maxWater = Math.max(...waterData)
  const peakIndex = electricData.indexOf(maxElectric)
  
  trendChart.setOption({
    backgroundColor: 'transparent',
    tooltip: { 
      trigger: 'axis',
      axisPointer: { type: 'cross' }
    },
    legend: { 
      textStyle: { color: 'var(--chart-text-color)' }, 
      bottom: 0,
      left: 'center'
    },
    grid: { 
      left: '3%', 
      right: '4%', 
      bottom: '15%', 
      top: '30%', 
      containLabel: true 
    },
    xAxis: {
      type: 'category',
      data: xData,
      axisLine: { lineStyle: { color: 'var(--secondary-color)' } }
    },
    yAxis: [
      {
        type: 'value',
        name: '用电量(kWh)',
        axisLine: { lineStyle: { color: 'var(--secondary-color)' } },
        splitLine: { lineStyle: { color: 'var(--border-color)' } }
      },
      {
        type: 'value',
        name: '用水量(m³)',
        axisLine: { lineStyle: { color: 'var(--secondary-color)' } },
        splitLine: { show: false }
      }
    ],
    series: [
      {
        name: '用电量',
        type: 'line',
        data: electricData,
        smooth: true,
        itemStyle: { color: '#00F5FF' },
        areaStyle: { opacity: 0.3 },
        markPoint: {
          data: [
            { 
              type: 'max', 
              name: '高峰时段',
              label: {
                formatter: '高峰时段\n{c} kWh',
                color: '#F56C6C',
                position: 'top',
                distance: 2,
                fontSize: 10,
                fontWeight: 'bold'
              },
              itemStyle: { color: '#F56C6C' }
            }
          ]
        },
        markLine: {
          data: [
            { 
              type: 'average', 
              name: '平均值',
              label: { formatter: '平均: {c} kWh' }
            }
          ]
        }
      },
      {
        name: '用水量',
        type: 'line',
        yAxisIndex: 1,
        data: waterData,
        smooth: true,
        itemStyle: { color: '#3E92CC' },
        areaStyle: { opacity: 0.3 },
        markPoint: {
          data: [
            { 
              type: 'max', 
              name: '高峰时段',
              label: {
                formatter: '高峰时段\n{c} m³',
                color: '#E6A23C',
                position: 'top',
                distance: 35,
                fontSize: 10,
                fontWeight: 'bold'
              },
              itemStyle: { color: '#E6A23C' }
            }
          ]
        }
      }
    ]
  })
}

const loadAreaData = () => {
  areaChart.setOption({
    backgroundColor: 'transparent',
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    legend: { textStyle: { color: 'var(--text-light)' }, top: '0%' },
    grid: { left: '3%', right: '4%', bottom: '5%', top: '15%', containLabel: true },
    xAxis: {
      type: 'category',
      data: ['1月', '2月', '3月', '4月', '5月', '6月'],
      axisLine: { lineStyle: { color: 'var(--border-color)' } }
    },
    yAxis: {
      type: 'value',
      axisLine: { lineStyle: { color: 'var(--border-color)' } },
      splitLine: { lineStyle: { color: 'var(--border-color)', type: 'dashed' } }
    },
    series: [
      {
        name: '2023年 (kWh)',
        type: 'bar',
        data: [12000, 11500, 13000, 14000, 13500, 13200],
        itemStyle: { color: 'rgba(62, 146, 204, 0.5)' }
      },
      {
        name: '2024年 (kWh)',
        type: 'bar',
        data: [11000, 10500, 12000, 13500, 12800, 12580],
        itemStyle: { color: '#00F5FF' }
      }
    ]
  })
}
</script>

<style scoped>
.energy-page {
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

.energy-card {
  height: 100%;
}

.energy-content {
  display: flex;
  align-items: center;
  gap: 15px;
}

.energy-icon {
  width: 60px;
  height: 60px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  flex-shrink: 0;
}

.energy-info {
  flex: 1;
}

.energy-value {
  font-size: 24px;
  font-weight: 700;
  color: var(--primary-color);
  margin-bottom: 5px;
}

.energy-value .unit {
  font-size: 14px;
  font-weight: 400;
  opacity: 0.7;
}

.energy-title {
  font-size: 14px;
  color: var(--text-light);
  opacity: 0.8;
  margin-bottom: 5px;
}

.energy-compare-group {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.energy-compare {
  font-size: 11px;
  padding: 2px 6px;
  border-radius: 4px;
  display: inline-block;
}

.energy-compare.up {
  color: #F56C6C;
  background: rgba(245, 108, 108, 0.1);
}

.energy-compare.down {
  color: #67C23A;
  background: rgba(103, 194, 58, 0.1);
}

.gauge-status {
  text-align: center;
  font-size: 12px;
  font-weight: 600;
  padding: 5px;
  border-radius: 4px;
  margin-top: 5px;
}

.gauge-status.normal {
  color: #67C23A;
  background: rgba(103, 194, 58, 0.1);
}

.gauge-status.exceed {
  color: #F56C6C;
  background: rgba(245, 108, 108, 0.1);
}

.alert-list {
  max-height: 350px;
  overflow-y: auto;
}

.alert-content {
  padding: 5px 0;
}

.alert-time {
  font-size: 12px;
  color: var(--text-light);
  opacity: 0.7;
  margin-bottom: 5px;
}

.alert-description {
  font-size: 14px;
  color: var(--text-light);
  margin-bottom: 5px;
}

.alert-reason {
  font-size: 13px;
  color: var(--text-light);
  opacity: 0.8;
  padding: 8px;
  background: rgba(0, 245, 255, 0.05);
  border-left: 3px solid var(--primary-color);
  border-radius: 4px;
  margin-top: 8px;
}

.alert-reason strong {
  color: var(--primary-color);
}

/* 响应式 */
@media (max-width: 768px) {
  .energy-icon {
    width: 50px;
    height: 50px;
  }
  
  .energy-value {
    font-size: 20px;
  }
}
</style>
