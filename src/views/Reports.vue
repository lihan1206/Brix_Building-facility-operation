<template>
  <div class="reports-page">
    <el-row :gutter="20">
      <!-- 左侧：模板与配置 -->
      <el-col :xs="24" :lg="8">
        <el-card class="config-card" shadow="hover">
          <template #header>
            <span class="card-title">报表配置</span>
          </template>
          
          <div class="template-selector">
            <div class="section-label">选择模板</div>
            <div 
              v-for="template in templates" 
              :key="template.id"
              :class="['template-option', { active: selectedTemplate === template.id }]"
              @click="selectTemplate(template.id)"
            >
              <div class="template-option-icon" :style="{ background: template.color }">
                <el-icon><component :is="template.icon" /></el-icon>
              </div>
              <div class="template-option-info">
                <div class="name">{{ template.name }}</div>
                <div class="desc">{{ template.desc }}</div>
              </div>
            </div>
          </div>

          <el-divider />

          <el-form :model="filterForm" label-position="top">
            <el-form-item label="分析周期">
              <el-date-picker
                v-model="filterForm.dateRange"
                type="daterange"
                range-separator="-"
                start-placeholder="开始"
                end-placeholder="结束"
                style="width: 100%"
              />
            </el-form-item>
            <el-form-item label="统计维度">
              <el-select v-model="filterForm.category" placeholder="全部类型" style="width: 100%">
                <el-option label="全部系统" value="" />
                <el-option label="空调系统" value="hvac" />
                <el-option label="电梯系统" value="elevator" />
                <el-option label="动力系统" value="power" />
              </el-select>
            </el-form-item>
            <el-form-item label="导出格式">
              <el-radio-group v-model="exportFormat" size="small">
                <el-radio-button label="pdf">PDF (专业)</el-radio-button>
                <el-radio-button label="excel">Excel (数据)</el-radio-button>
                <el-radio-button label="csv">CSV</el-radio-button>
              </el-radio-group>
            </el-form-item>
            
            <div style="margin-top: 20px;">
              <el-button type="primary" class="gradient-button" style="width: 100%" @click="generateReport">
                生成报表预览
              </el-button>
            </div>
          </el-form>
        </el-card>
      </el-col>

      <!-- 右侧：预览 -->
      <el-col :xs="24" :lg="16">
        <el-card v-if="showPreview" class="preview-card glass-effect" shadow="hover">
          <template #header>
            <div class="card-header">
              <span class="card-title">分析报表预览</span>
              <div class="export-actions">
                <el-button type="primary" :icon="Download" @click="exportReport(exportFormat)">
                  立即下载 {{ exportFormat.toUpperCase() }}
                </el-button>
                <el-button :icon="Picture" @click="exportReport('image')">保存为图</el-button>
              </div>
            </div>
          </template>
          
          <div class="report-render-area" ref="reportContentRef">
            <div class="report-header">
              <div class="report-brand">
                <span class="brand-text">Smart Facility O&M Dashboard</span>
              </div>
              <h2 class="report-main-title">{{ getTemplateName(selectedTemplate) }}</h2>
              <div class="report-meta">
                <span>导出日期: {{ currentTime }}</span>
                <span>统计周期: 2024-01-01 至 2024-02-15</span>
              </div>
            </div>

            <div class="report-kpi-grid">
              <div class="kpi-box" v-for="item in summaryData" :key="item.label">
                <div class="val">{{ item.value }}</div>
                <div class="lab">{{ item.label }}</div>
              </div>
            </div>

            <div class="report-section">
              <div class="section-title">趋势分析图谱</div>
              <div ref="reportChartRef" style="height: 300px;"></div>
            </div>

            <div class="report-section">
              <div class="section-title">详细数据清单</div>
              <el-table :data="tableData" size="small" border>
                <el-table-column prop="name" label="设施名称" />
                <el-table-column prop="code" label="编号" width="120" />
                <el-table-column prop="category" label="类型" width="100" />
                <el-table-column prop="status" label="当前状态" width="100">
                  <template #default="{ row }">
                    <span :class="['status-dot', row.status === '正常' ? 'success' : 'warning']"></span>
                    {{ row.status }}
                  </template>
                </el-table-column>
                <el-table-column prop="health" label="健康度" width="80" align="right" />
              </el-table>
            </div>
            
            <div class="report-footer">
              <p>CONFIDENTIAL - FOR INTERNAL USE ONLY</p>
              <p>© 2024 Smart Facility Management Systems</p>
            </div>
          </div>
        </el-card>

        <div v-else class="preview-placeholder">
          <el-empty description="在左侧选择模板并点击生成预览" />
        </div>
      </el-col>
    </el-row>

    <!-- 历史记录 -->
    <el-card class="history-card" shadow="hover" style="margin-top: 20px;">
      <template #header>
        <span class="card-title">报表历史</span>
      </template>
      <el-table :data="historyData" stripe>
        <el-table-column prop="name" label="报表名称" />
        <el-table-column prop="type" label="类型" />
        <el-table-column prop="createTime" label="生成时间" />
        <el-table-column prop="creator" label="创建人" />
        <el-table-column label="操作" width="280">
          <template #default="{ row }">
            <div style="display: flex; gap: 8px;">
              <el-button size="small" :icon="View" @click="viewReport(row)">查看</el-button>
              <el-button size="small" :icon="Download" @click="downloadReport(row)">下载</el-button>
              <el-button size="small" type="danger" :icon="Delete" @click="deleteReport(row)">删除</el-button>
            </div>
          </template>
        </el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, nextTick } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Download, Picture, View, Delete } from '@element-plus/icons-vue'
import * as echarts from 'echarts'
import { getChartTextColor } from '@/utils/chart'
import { formatDate } from '@/utils/format'
import { exportToPDF, exportToImage, exportReportToExcel, exportDataToPDF } from '@/utils/export'

onMounted(() => {
  window.addEventListener('theme-changed', handleThemeChange)
})

onUnmounted(() => {
  window.removeEventListener('theme-changed', handleThemeChange)
})

const handleThemeChange = () => {
  if (showPreview.value) {
    initReportChart()
  }
}

const templates = ref([
  { id: 1, name: '设施统计报表', desc: '设施数量、状态统计', icon: 'DataAnalysis', color: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' },
  { id: 2, name: '保养记录报表', desc: '保养计划执行情况', icon: 'Calendar', color: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)' },
  { id: 3, name: '故障分析报表', desc: '故障类型、频率分析', icon: 'Warning', color: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)' },
  { id: 4, name: '能耗分析报表', desc: '能源消耗统计分析', icon: 'TrendCharts', color: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)' }
])

const selectedTemplate = ref(1)
const showPreview = ref(false)
const currentTime = ref(formatDate(new Date()))
const reportChartRef = ref(null)
const reportContentRef = ref(null)
const exportLoading = ref(false)
const exportFormat = ref('pdf')

const filterForm = ref({
  dateRange: [],
  category: '',
  area: ''
})

const summaryData = ref([
  { label: '设施总数', value: 1256 },
  { label: '健康设施', value: 1089 },
  { label: '预警设施', value: 155 },
  { label: '故障设施', value: 12 }
])

const tableData = ref([
  { name: '中央空调-1', code: 'HVAC-001', category: '空调系统', status: '正常', health: '88%' },
  { name: '客梯-1', code: 'ELE-001', category: '电梯系统', status: '正常', health: '95%' },
  { name: '消防泵', code: 'FIRE-001', category: '消防系统', status: '预警', health: '75%' }
])

const historyData = ref([
  { id: 1, name: '2024年1月设施统计报表', type: '设施统计', createTime: '2024-01-31 10:30', creator: '管理员' },
  { id: 2, name: '2024年1月保养记录报表', type: '保养记录', createTime: '2024-01-31 11:00', creator: '管理员' }
])

const selectTemplate = (id) => {
  selectedTemplate.value = id
}

const generateReport = () => {
  showPreview.value = true
  currentTime.value = formatDate(new Date())
  
  setTimeout(() => {
    initReportChart()
  }, 100)
  
  ElMessage.success('报表生成成功')
}

const resetFilter = () => {
  filterForm.value = {
    dateRange: [],
    category: '',
    area: ''
  }
}

const initReportChart = () => {
  const chart = echarts.init(reportChartRef.value)
  const textColor = getChartTextColor()
  chart.setOption({
    backgroundColor: 'transparent',
    tooltip: { trigger: 'axis' },
    legend: { 
      textStyle: { color: textColor }, 
      bottom: 0,
      left: 'center'
    },
    grid: { left: '3%', right: '4%', bottom: '15%', top: '30%', containLabel: true },
    xAxis: {
      type: 'category',
      data: ['1月', '2月', '3月', '4月', '5月', '6月'],
      axisLine: { lineStyle: { color: '#3E92CC' } },
      axisLabel: { color: textColor }
    },
    yAxis: {
      type: 'value',
      axisLine: { lineStyle: { color: '#3E92CC' } },
      splitLine: { lineStyle: { color: 'rgba(62, 146, 204, 0.2)' } },
      axisLabel: { color: textColor }
    },
    series: [
      {
        name: '设施数量',
        type: 'bar',
        data: [1200, 1220, 1235, 1240, 1250, 1256],
        itemStyle: { color: '#00F5FF' }
      }
    ]
  })
}

const exportReport = async (format) => {
  if (!reportContentRef.value) {
    ElMessage.warning('请先生成报表')
    return
  }

  const templateName = getTemplateName(selectedTemplate.value)
  const filename = `${templateName}_${formatDate(new Date(), 'YYYY-MM-DD')}`

  exportLoading.value = true
  
  try {
    switch (format) {
      case 'pdf':
        await exportToPDF(reportContentRef.value, filename)
        break
      
      case 'excel':
        // 准备Excel数据
        const reportData = {
          createTime: currentTime.value,
          summary: summaryData.value,
          tableData: tableData.value,
          headers: [
            { label: '设施名称', prop: 'name' },
            { label: '编号', prop: 'code' },
            { label: '类型', prop: 'category' },
            { label: '状态', prop: 'status' },
            { label: '健康度', prop: 'health' }
          ]
        }
        exportReportToExcel(reportData, filename)
        break
      
      case 'image':
        await exportToImage(reportContentRef.value, filename, 'png')
        break
      
      default:
        ElMessage.warning('不支持的导出格式')
    }
  } catch (error) {
    console.error('导出失败:', error)
    ElMessage.error('导出失败，请重试')
  } finally {
    exportLoading.value = false
  }
}

const getTemplateName = (id) => {
  return templates.value.find(t => t.id === id)?.name || ''
}

const viewReport = (row) => {
  ElMessage.info('查看报表: ' + row.name)
}

const downloadReport = (row) => {
  ElMessageBox.confirm(
    '请选择下载格式',
    '下载报表',
    {
      distinguishCancelAndClose: true,
      confirmButtonText: 'PDF',
      cancelButtonText: 'Excel',
      type: 'info'
    }
  ).then(() => {
    // 下载PDF
    ElMessage.info(`正在准备下载PDF格式: ${row.name}`)
    const reportData = getHistoryReportData(row)
    exportDataToPDF(reportData, row.name)
  }).catch((action) => {
    if (action === 'cancel') {
      // 下载Excel
      ElMessage.info(`正在准备下载Excel格式: ${row.name}`)
      const reportData = getHistoryReportData(row)
      exportReportToExcel(reportData, row.name)
    }
  })
}

const getHistoryReportData = (row) => {
  // 模拟生成历史报表数据
  // 在实际项目中，这里应该调用API获取报表详情数据
  
  return {
    createTime: row.createTime,
    summary: [
      { label: '设施总数', value: Math.floor(Math.random() * 1000) + 500 },
      { label: '正常运行', value: Math.floor(Math.random() * 500) + 400 },
      { label: '待维护', value: Math.floor(Math.random() * 50) + 10 },
      { label: '故障', value: Math.floor(Math.random() * 10) }
    ],
    headers: [
      { label: '设施名称', prop: 'name' },
      { label: '编号', prop: 'code' },
      { label: '类型', prop: 'category' },
      { label: '状态', prop: 'status' },
      { label: '维护时间', prop: 'date' }
    ],
    tableData: Array.from({ length: 20 }).map((_, index) => ({
      name: `设备-${index + 1}`,
      code: `DEV-${1000 + index}`,
      category: ['空调', '电梯', '消防', '照明'][Math.floor(Math.random() * 4)],
      status: ['正常', '警告', '故障'][Math.floor(Math.random() * 3)],
      date: '2024-01-15'
    }))
  }
}

const deleteReport = (row) => {
  ElMessageBox.confirm(
    `确定要删除报表"${row.name}"吗？`,
    '删除确认',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    }
  ).then(() => {
    ElMessage.success('删除成功')
  }).catch(() => {})
}
</script>

<style scoped>
.template-option {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  background: var(--area-bg);
  border: 1px solid var(--border-color);
  border-radius: 8px;
  margin-bottom: 10px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.template-option:hover,
.template-option.active {
  border-color: var(--primary-color);
  background: rgba(0, 245, 255, 0.05);
}

.template-option-icon {
  width: 40px;
  height: 40px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-size: 18px;
}

.template-option-info .name {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-white);
}

.template-option-info .desc {
  font-size: 11px;
  color: var(--text-light);
  opacity: 0.6;
}

.section-label {
  font-size: 12px;
  color: var(--text-light);
  margin-bottom: 10px;
  opacity: 0.6;
  text-transform: uppercase;
}

.report-render-area {
  padding: 40px;
  background: white; /* 报表预览通常使用白色背景模拟打印效果 */
  color: #333;
  border-radius: 8px;
  min-height: 800px;
  box-shadow: 0 10px 30px rgba(0,0,0,0.3);
}

.report-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 20px;
  color: #666;
  font-size: 12px;
}

.report-main-title {
  font-size: 28px;
  font-weight: 800;
  color: #111;
  text-align: center;
  margin: 30px 0 10px;
}

.report-meta {
  display: flex;
  justify-content: center;
  gap: 30px;
  font-size: 12px;
  color: #888;
  margin-bottom: 40px;
}

.report-kpi-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 20px;
  margin-bottom: 40px;
}

.kpi-box {
  text-align: center;
  padding: 20px;
  background: #f8f9fa;
  border-radius: 8px;
  border: 1px solid #eee;
}

.kpi-box .val {
  font-size: 24px;
  font-weight: 700;
  color: #1890ff;
}

.kpi-box .lab {
  font-size: 11px;
  color: #999;
}

.report-section {
  margin-bottom: 40px;
}

.section-title {
  font-size: 16px;
  font-weight: 700;
  color: #333;
  margin-bottom: 20px;
  padding-left: 10px;
  border-left: 4px solid #1890ff;
}

.status-dot {
  display: inline-block;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  margin-right: 6px;
}

.status-dot.success { background: #52c41a; }
.status-dot.warning { background: #faad14; }

.report-footer {
  margin-top: 60px;
  padding-top: 20px;
  border-top: 1px solid #eee;
  text-align: center;
  font-size: 10px;
  color: #bbb;
}

.preview-placeholder {
  height: 600px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0,0,0,0.1);
  border-radius: 8px;
  border: 2px dashed var(--border-color);
}
</style>
