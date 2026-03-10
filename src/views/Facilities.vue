<template>
  <div class="facilities-page">
    <!-- 分类导航 -->
    <el-card class="category-card" shadow="hover">
      <el-tabs v-model="activeCategory" class="custom-tabs" @tab-click="handleTabClick">
        <el-tab-pane label="全部" name="">
          <template #label>
            <div class="tab-label">
              <el-icon><Menu /></el-icon>
              <span>全部 ({{ totalAll }})</span>
            </div>
          </template>
        </el-tab-pane>
        <el-tab-pane
          v-for="category in categories"
          :key="category.type"
          :name="category.type"
        >
          <template #label>
            <div class="tab-label">
              <el-icon><component :is="category.icon" /></el-icon>
              <span>{{ category.name }} ({{ category.count }})</span>
            </div>
          </template>
        </el-tab-pane>
      </el-tabs>
    </el-card>

    <!-- 搜索和操作栏 -->
    <el-card class="search-card" shadow="hover">
      <el-row :gutter="15" align="middle">
        <el-col :xs="24" :sm="12" :md="8">
          <el-input
            v-model="searchKeyword"
            placeholder="搜索设施名称或编号"
            prefix-icon="Search"
            clearable
            @input="handleSearch"
          />
        </el-col>
        <el-col :xs="24" :sm="12" :md="6">
          <el-select v-model="statusFilter" placeholder="状态筛选" clearable style="width: 100%">
            <el-option label="全部状态" value="" />
            <el-option label="正常运行" value="normal" />
            <el-option label="预警状态" value="warning" />
            <el-option label="严重故障" value="fault" />
          </el-select>
        </el-col>
        <el-col :xs="24" :sm="24" :md="10" style="text-align: right;">
          <el-button type="primary" :icon="Plus" class="gradient-button">新增设施</el-button>
          <el-button :icon="Upload" @click="handleImport">批量导入</el-button>
        </el-col>
      </el-row>
    </el-card>

    <!-- 设施列表 -->
    <el-row :gutter="20" class="facility-list">
      <el-col
        :xs="24"
        :sm="12"
        :md="8"
        :lg="6"
        v-for="facility in filteredFacilities"
        :key="facility.id"
      >
        <el-card class="facility-card hover-scale glass-effect" shadow="hover">
          <div class="facility-header">
            <div class="status-indicator">
              <span class="dot" :style="{ background: getStatusColor(facility.status) }"></span>
              <span class="status-text" :style="{ color: getStatusColor(facility.status) }">
                {{ getStatusText(facility.status) }}
              </span>
            </div>
            <el-dropdown @command="(cmd) => handleCommand(cmd, facility)">
              <el-icon class="more-icon"><MoreFilled /></el-icon>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item command="view">查看详情</el-dropdown-item>
                  <el-dropdown-item command="edit">编辑界面</el-dropdown-item>
                  <el-dropdown-item command="delete" divided>彻底删除</el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </div>
          
          <div class="facility-body">
            <div class="facility-main">
              <div class="facility-icon-wrap" :style="{ background: getCategoryColor(facility.category) }">
                <el-icon :size="28">
                  <component :is="getCategoryIcon(facility.category)" />
                </el-icon>
              </div>
              <div class="facility-primary-info">
                <div class="facility-name-text">{{ facility.name }}</div>
                <div class="facility-id-text">ID: {{ facility.code }}</div>
              </div>
            </div>
            
            <div class="facility-details-grid">
              <div class="detail-item">
                <span class="label">位置</span>
                <span class="value">{{ facility.location }}</span>
              </div>
              <div class="detail-item">
                <span class="label">投用日期</span>
                <span class="value">{{ facility.installDate }}</span>
              </div>
              <div class="detail-item">
                <span class="label">维保周期</span>
                <span class="value">{{ facility.maintenanceCycle }}</span>
              </div>
            </div>
            
            <div class="health-indicator-wrap">
              <div class="health-label">
                <span>运行健康度</span>
                <span class="health-percent" :style="{ color: getHealthColor(facility.health) }">
                  {{ facility.health }}%
                </span>
              </div>
              <el-progress
                :percentage="facility.health"
                :color="getHealthColor(facility.health)"
                :show-text="false"
                :stroke-width="6"
              />
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 分页 -->
    <div class="pagination-container">
      <el-pagination
        v-model:current-page="currentPage"
        v-model:page-size="pageSize"
        :page-sizes="[12, 24, 48, 96]"
        :total="total"
        layout="total, sizes, prev, pager, next, jumper"
        @size-change="handleSizeChange"
        @current-change="handleCurrentChange"
      />
    </div>

    <!-- 新增/编辑对话框 -->
    <el-dialog
      v-model="dialogVisible"
      :title="dialogTitle"
      width="600px"
      @close="resetForm"
    >
      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        label-width="100px"
      >
        <el-form-item label="设施名称" prop="name">
          <el-input v-model="form.name" placeholder="请输入设施名称" />
        </el-form-item>
        <el-form-item label="设施编号" prop="code">
          <el-input v-model="form.code" placeholder="请输入设施编号" />
        </el-form-item>
        <el-form-item label="设施类型" prop="category">
          <el-select v-model="form.category" placeholder="请选择设施类型" style="width: 100%">
            <el-option
              v-for="cat in categories"
              :key="cat.type"
              :label="cat.name"
              :value="cat.type"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="所在位置" prop="location">
          <el-input v-model="form.location" placeholder="请输入所在位置" />
        </el-form-item>
        <el-form-item label="状态" prop="status">
          <el-radio-group v-model="form.status">
            <el-radio label="normal">正常</el-radio>
            <el-radio label="warning">预警</el-radio>
            <el-radio label="fault">故障</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="备注">
          <el-input
            v-model="form.remark"
            type="textarea"
            :rows="3"
            placeholder="请输入备注信息"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit">确定</el-button>
      </template>
    </el-dialog>

    <!-- 详情对话框 -->
    <el-dialog
      v-model="detailVisible"
      title="设施详情"
      width="800px"
    >
      <div v-if="currentFacility" class="facility-detail">
        <el-tabs v-model="activeTab">
          <el-tab-pane label="基本信息" name="basic">
            <el-descriptions :column="2" border>
              <el-descriptions-item label="设施名称">{{ currentFacility.name }}</el-descriptions-item>
              <el-descriptions-item label="设施编号">{{ currentFacility.code }}</el-descriptions-item>
              <el-descriptions-item label="设施类型">{{ getCategoryName(currentFacility.category) }}</el-descriptions-item>
              <el-descriptions-item label="状态">
                <el-tag :type="getStatusType(currentFacility.status)">
                  {{ getStatusText(currentFacility.status) }}
                </el-tag>
              </el-descriptions-item>
              <el-descriptions-item label="所在位置" :span="2">{{ currentFacility.location }}</el-descriptions-item>
              <el-descriptions-item label="投用时间">{{ currentFacility.installDate }}</el-descriptions-item>
              <el-descriptions-item label="维保周期">{{ currentFacility.maintenanceCycle }}</el-descriptions-item>
              <el-descriptions-item label="制造商">{{ currentFacility.manufacturer }}</el-descriptions-item>
              <el-descriptions-item label="型号">{{ currentFacility.model }}</el-descriptions-item>
              <el-descriptions-item label="功率">{{ currentFacility.power }}</el-descriptions-item>
              <el-descriptions-item label="健康度">
                <el-progress :percentage="currentFacility.health" :color="getHealthColor(currentFacility.health)" />
              </el-descriptions-item>
              <el-descriptions-item label="最后保养">{{ currentFacility.lastMaintenance }}</el-descriptions-item>
              <el-descriptions-item label="下次保养">{{ currentFacility.nextMaintenance }}</el-descriptions-item>
            </el-descriptions>
          </el-tab-pane>
          
          <el-tab-pane label="保养记录" name="maintenance">
            <div class="maintenance-history">
              <h4>最近3次保养记录</h4>
              <div ref="historyChartRef" style="height: 300px; margin-bottom: 20px;"></div>
              <el-table :data="maintenanceRecords" stripe>
                <el-table-column prop="date" label="保养日期" width="120" />
                <el-table-column prop="type" label="保养类型" width="100" />
                <el-table-column prop="duration" label="耗时(小时)" width="100" />
                <el-table-column prop="score" label="评分" width="80">
                  <template #default="{ row }">
                    <el-rate v-model="row.score" disabled show-score text-color="#ff9900" />
                  </template>
                </el-table-column>
                <el-table-column prop="operator" label="操作人员" width="100" />
                <el-table-column prop="remark" label="备注" />
              </el-table>
            </div>
          </el-tab-pane>
          
          <el-tab-pane label="故障历史" name="faults">
            <div class="fault-history">
              <el-timeline>
                <el-timeline-item
                  v-for="fault in faultHistory"
                  :key="fault.id"
                  :timestamp="fault.date"
                  :type="getFaultType(fault.level)"
                  placement="top"
                >
                  <el-card>
                    <div class="fault-item">
                      <div class="fault-header">
                        <el-tag :type="getFaultType(fault.level)" size="small">{{ fault.level }}</el-tag>
                        <span class="fault-title">{{ fault.title }}</span>
                      </div>
                      <div class="fault-desc">{{ fault.description }}</div>
                      <div class="fault-footer">
                        <span>处理人: {{ fault.handler }}</span>
                        <span>耗时: {{ fault.duration }}</span>
                        <el-tag size="small" :type="fault.status === '已解决' ? 'success' : 'warning'">
                          {{ fault.status }}
                        </el-tag>
                      </div>
                    </div>
                  </el-card>
                </el-timeline-item>
              </el-timeline>
            </div>
          </el-tab-pane>
        </el-tabs>
      </div>
    </el-dialog>
    <!-- 批量导入对话框 -->
    <el-dialog
      v-model="importDialogVisible"
      title="批量导入设施"
      width="90%"
      @close="resetImport"
    >
      <el-steps :active="importStep" finish-status="success" align-center style="margin-bottom: 20px;">
        <el-step title="上传文件" />
        <el-step title="数据预览" />
        <el-step title="导入完成" />
      </el-steps>
      
      <div v-if="importStep === 0" class="import-upload">
        <el-upload
          ref="uploadRef"
          drag
          :auto-upload="false"
          :on-change="handleFileChange"
          :limit="1"
          accept=".xlsx,.xls,.csv"
        >
          <el-icon class="el-icon--upload"><upload-filled /></el-icon>
          <div class="el-upload__text">
            将文件拖到此处，或<em>点击上传</em>
          </div>
          <template #tip>
            <div class="el-upload__tip">
              支持 .xlsx, .xls, .csv 格式，文件大小不超过 10MB
              <el-button link type="primary" @click="downloadTemplate">下载模板</el-button>
            </div>
          </template>
        </el-upload>
      </div>
      
      <div v-if="importStep === 1" class="import-preview">
        <el-alert
          title="数据预览"
          type="info"
          :closable="false"
          style="margin-bottom: 15px;"
        >
          <template #default>
            共 {{ importData.length }} 条数据，请检查数据是否正确
          </template>
        </el-alert>
        <el-table :data="importData" stripe max-height="400" border>
          <el-table-column type="index" label="序号" width="60" />
          <el-table-column prop="name" label="设施名称" width="150" />
          <el-table-column prop="code" label="设施编号" width="120" />
          <el-table-column prop="category" label="设施类型" width="100" />
          <el-table-column prop="location" label="所在位置" width="120" />
          <el-table-column prop="installDate" label="投用时间" width="110" />
          <el-table-column prop="maintenanceCycle" label="维保周期" width="100" />
          <el-table-column prop="manufacturer" label="制造商" width="120" />
          <el-table-column prop="model" label="型号" width="120" />
          <el-table-column prop="power" label="功率" width="100" />
          <el-table-column label="操作" width="80" fixed="right">
            <template #default="{ $index }">
              <el-button link type="danger" size="small" @click="removeImportRow($index)">
                删除
              </el-button>
            </template>
          </el-table-column>
        </el-table>
      </div>
      
      <div v-if="importStep === 2" class="import-result">
        <el-result
          icon="success"
          title="导入成功"
          :sub-title="`成功导入 ${importData.length} 条设施数据`"
        >
          <template #extra>
            <el-button type="primary" @click="importDialogVisible = false">完成</el-button>
          </template>
        </el-result>
      </div>
      
      <template #footer v-if="importStep < 2">
        <el-button @click="importDialogVisible = false">取消</el-button>
        <el-button v-if="importStep === 0" type="primary" @click="handleParseFile" :disabled="!selectedFile">
          下一步
        </el-button>
        <el-button v-if="importStep === 1" @click="importStep = 0">上一步</el-button>
        <el-button v-if="importStep === 1" type="primary" @click="handleImportData" :loading="importing">
          确认导入
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch, nextTick } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Upload, MoreFilled, Calendar, Clock, UploadFilled } from '@element-plus/icons-vue'
import * as echarts from 'echarts'
import { getFacilities, createFacility, updateFacility, deleteFacility } from '@/api/facility'

// 分类数据
const categories = ref([
  { type: 'hvac', name: '空调系统', icon: 'Sunny', count: 320, health: 88, color: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' },
  { type: 'elevator', name: '电梯系统', icon: 'Sort', count: 48, health: 92, color: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)' },
  { type: 'fire', name: '消防系统', icon: 'Smoking', count: 156, health: 95, color: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)' },
  { type: 'power', name: '供电系统', icon: 'Lightning', count: 89, health: 90, color: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)' },
  { type: 'water', name: '给排水', icon: 'Drizzling', count: 124, health: 85, color: 'linear-gradient(135deg, #30cfd0 0%, #330867 100%)' },
  { type: 'security', name: '安防系统', icon: 'VideoCamera', count: 245, health: 91, color: 'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)' }
])

const activeCategory = ref('')
const searchKeyword = ref('')
const statusFilter = ref('')
const currentPage = ref(1)
const pageSize = ref(12)
const total = ref(0)

const totalAll = computed(() => categories.value.reduce((acc, cat) => acc + cat.count, 0))

const handleTabClick = (tab) => {
  activeCategory.value = tab.paneName
  currentPage.value = 1
}

// 设施列表（模拟数据）
const facilities = ref([
  { 
    id: 1, name: '中央空调-1', code: 'HVAC-001', category: 'hvac', location: 'A栋1层', 
    status: 'normal', health: 88, lastMaintenance: '2024-01-15',
    installDate: '2020-03-15', maintenanceCycle: '30天', nextMaintenance: '2024-02-15',
    manufacturer: '格力', model: 'GMV-H180WL/A', power: '18kW'
  },
  { 
    id: 2, name: '客梯-1', code: 'ELE-001', category: 'elevator', location: 'A栋', 
    status: 'normal', health: 95, lastMaintenance: '2024-01-20',
    installDate: '2019-06-10', maintenanceCycle: '15天', nextMaintenance: '2024-02-05',
    manufacturer: '奥的斯', model: 'Gen2', power: '15kW'
  },
  { 
    id: 3, name: '消防泵', code: 'FIRE-001', category: 'fire', location: '地下室', 
    status: 'warning', health: 75, lastMaintenance: '2024-01-10',
    installDate: '2019-01-20', maintenanceCycle: '90天', nextMaintenance: '2024-04-10',
    manufacturer: '上海凯泉', model: 'XBD10/30', power: '37kW'
  },
  { 
    id: 4, name: '配电柜-1', code: 'POW-001', category: 'power', location: 'B栋配电间', 
    status: 'normal', health: 90, lastMaintenance: '2024-01-18',
    installDate: '2019-02-15', maintenanceCycle: '180天', nextMaintenance: '2024-07-18',
    manufacturer: '施耐德', model: 'Blokset', power: '630kVA'
  },
  { 
    id: 5, name: '水泵-1', code: 'WAT-001', category: 'water', location: '地下室', 
    status: 'fault', health: 45, lastMaintenance: '2023-12-25',
    installDate: '2018-11-05', maintenanceCycle: '60天', nextMaintenance: '待修复',
    manufacturer: '格兰富', model: 'CR64-2', power: '11kW'
  },
  { 
    id: 6, name: '监控摄像头-1', code: 'SEC-001', category: 'security', location: 'A栋大堂', 
    status: 'normal', health: 92, lastMaintenance: '2024-01-22',
    installDate: '2020-05-20', maintenanceCycle: '90天', nextMaintenance: '2024-04-22',
    manufacturer: '海康威视', model: 'DS-2CD3T86FWDV2', power: '12W'
  }
])

// 过滤后的设施列表
const filteredFacilities = computed(() => {
  let result = facilities.value
  
  if (activeCategory.value) {
    result = result.filter(f => f.category === activeCategory.value)
  }
  
  if (searchKeyword.value) {
    result = result.filter(f =>
      f.name.includes(searchKeyword.value) || f.code.includes(searchKeyword.value)
    )
  }
  
  if (statusFilter.value) {
    result = result.filter(f => f.status === statusFilter.value)
  }
  
  total.value = result.length
  return result.slice((currentPage.value - 1) * pageSize.value, currentPage.value * pageSize.value)
})

// 对话框
const dialogVisible = ref(false)
const dialogTitle = ref('新增设施')
const detailVisible = ref(false)
const currentFacility = ref(null)
const formRef = ref(null)
const historyChartRef = ref(null)
const activeTab = ref('basic')

// 保养记录数据
const maintenanceRecords = ref([
  { date: '2024-01-15', type: '定期保养', duration: 2.5, score: 5, operator: '张三', remark: '设备运行正常' },
  { date: '2023-12-15', type: '定期保养', duration: 2.0, score: 4, operator: '李四', remark: '发现轻微磨损' },
  { date: '2023-11-15', type: '定期保养', duration: 3.0, score: 5, operator: '王五', remark: '更换部分零件' }
])

// 故障历史数据
const faultHistory = ref([
  {
    id: 1,
    date: '2024-01-20 14:30',
    level: '一般',
    title: '设备异响',
    description: '设备运行时出现异常响声，经检查为轴承磨损',
    handler: '张三',
    duration: '2小时',
    status: '已解决'
  },
  {
    id: 2,
    date: '2023-12-05 09:15',
    level: '紧急',
    title: '设备停机',
    description: '设备突然停止运行，电路板故障',
    handler: '李四',
    duration: '4小时',
    status: '已解决'
  },
  {
    id: 3,
    date: '2023-10-18 16:45',
    level: '轻微',
    title: '指示灯故障',
    description: '状态指示灯不亮，更换LED灯珠',
    handler: '王五',
    duration: '0.5小时',
    status: '已解决'
  }
])

// 批量导入相关
const importDialogVisible = ref(false)
const importStep = ref(0)
const selectedFile = ref(null)
const importData = ref([])
const importing = ref(false)
const uploadRef = ref(null)

const form = ref({
  name: '',
  code: '',
  category: '',
  location: '',
  status: 'normal',
  remark: ''
})

const rules = {
  name: [{ required: true, message: '请输入设施名称', trigger: 'blur' }],
  code: [{ required: true, message: '请输入设施编号', trigger: 'blur' }],
  category: [{ required: true, message: '请选择设施类型', trigger: 'change' }],
  location: [{ required: true, message: '请输入所在位置', trigger: 'blur' }]
}

// 选择分类
const selectCategory = (type) => {
  activeCategory.value = activeCategory.value === type ? '' : type
  currentPage.value = 1
}

// 搜索
const handleSearch = () => {
  currentPage.value = 1
}

// 分页
const handleSizeChange = () => {
  currentPage.value = 1
}

const handleCurrentChange = () => {
  // 加载数据
}

// 新增
const handleAdd = () => {
  dialogTitle.value = '新增设施'
  dialogVisible.value = true
}

// 导入
const handleImport = () => {
  importDialogVisible.value = true
  importStep.value = 0
}

// 文件选择
const handleFileChange = (file) => {
  selectedFile.value = file
}

// 解析文件
const handleParseFile = () => {
  // 模拟解析Excel文件
  importData.value = [
    {
      name: '中央空调-2',
      code: 'HVAC-002',
      category: '空调系统',
      location: 'A栋2层',
      installDate: '2020-04-20',
      maintenanceCycle: '30天',
      manufacturer: '格力',
      model: 'GMV-H180WL/A',
      power: '18kW'
    },
    {
      name: '客梯-2',
      code: 'ELE-002',
      category: '电梯系统',
      location: 'B栋',
      installDate: '2019-07-15',
      maintenanceCycle: '15天',
      manufacturer: '奥的斯',
      model: 'Gen2',
      power: '15kW'
    }
  ]
  importStep.value = 1
  ElMessage.success('文件解析成功')
}

// 删除导入行
const removeImportRow = (index) => {
  importData.value.splice(index, 1)
}

// 执行导入
const handleImportData = async () => {
  importing.value = true
  try {
    // 模拟导入过程
    await new Promise(resolve => setTimeout(resolve, 1500))
    importStep.value = 2
    ElMessage.success('导入成功')
  } catch (error) {
    ElMessage.error('导入失败')
  } finally {
    importing.value = false
  }
}

// 下载模板
const downloadTemplate = () => {
  ElMessage.info('模板下载功能开发中')
}

// 重置导入
const resetImport = () => {
  importStep.value = 0
  selectedFile.value = null
  importData.value = []
  importing.value = false
  uploadRef.value?.clearFiles()
}

// 命令处理
const handleCommand = (command, facility) => {
  switch (command) {
    case 'view':
      showDetail(facility)
      break
    case 'edit':
      handleEdit(facility)
      break
    case 'delete':
      handleDelete(facility)
      break
  }
}

// 查看详情
const showDetail = (facility) => {
  currentFacility.value = facility
  detailVisible.value = true
  nextTick(() => {
    initHistoryChart()
  })
}

// 编辑
const handleEdit = (facility) => {
  dialogTitle.value = '编辑设施'
  form.value = { ...facility }
  dialogVisible.value = true
}

// 删除
const handleDelete = (facility) => {
  ElMessageBox.confirm(
    `确定要删除设施"${facility.name}"吗？此操作不可恢复。`,
    '删除确认',
    {
      confirmButtonText: '确定删除',
      cancelButtonText: '取消',
      type: 'warning',
      confirmButtonClass: 'el-button--danger'
    }
  ).then(() => {
    ElMessage.success('删除成功')
    // 实际应调用API删除
  }).catch(() => {})
}

// 提交表单
const handleSubmit = () => {
  formRef.value.validate((valid) => {
    if (valid) {
      ElMessage.success('保存成功')
      dialogVisible.value = false
      // 实际应调用API保存
    }
  })
}

// 重置表单
const resetForm = () => {
  form.value = {
    name: '',
    code: '',
    category: '',
    location: '',
    status: 'normal',
    remark: ''
  }
  formRef.value?.resetFields()
}

// 初始化保养历史图表
const initHistoryChart = () => {
  const chart = echarts.init(historyChartRef.value)
  const records = maintenanceRecords.value.slice(0, 3).reverse() // 获取最近3次并按时间正序排
  
  chart.setOption({
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'var(--card-bg)',
      borderColor: 'var(--primary-color)',
      textStyle: { color: 'var(--text-light)' }
    },
    grid: {
      top: '15%',
      bottom: '15%',
      left: '10%',
      right: '5%',
      containLabel: true
    },
    xAxis: {
      type: 'category',
      data: records.map(r => r.date),
      axisLine: { lineStyle: { color: 'var(--border-color)' } },
      axisLabel: { color: 'var(--chart-text-color)', fontSize: 10 }
    },
    yAxis: {
      type: 'value',
      name: '保障分',
      min: 0,
      max: 100,
      axisLine: { lineStyle: { color: 'var(--border-color)' } },
      axisLabel: { color: 'var(--chart-text-color)', fontSize: 10 },
      splitLine: { lineStyle: { color: 'var(--border-color)', type: 'dashed' } }
    },
    series: [{
      name: '健康评价',
      data: [82, 88, 92], // 模拟评分趋势
      type: 'line',
      smooth: true,
      symbol: 'circle',
      symbolSize: 8,
      itemStyle: { color: 'var(--primary-color)' },
      lineStyle: { width: 3 },
      areaStyle: { 
        color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
          { offset: 0, color: 'rgba(0, 245, 255, 0.5)' },
          { offset: 1, color: 'rgba(0, 245, 255, 0)' }
        ])
      }
    }]
  })
}

// 工具函数
const getCategoryName = (type) => {
  return categories.value.find(c => c.type === type)?.name || type
}

const getCategoryIcon = (type) => {
  return categories.value.find(c => c.type === type)?.icon || 'Box'
}

const getCategoryColor = (type) => {
  return categories.value.find(c => c.type === type)?.color || '#3E92CC'
}

const getStatusColor = (status) => {
  const map = { normal: '#67C23A', warning: '#E6A23C', fault: '#F56C6C' }
  return map[status] || '#909399'
}

const getStatusType = (status) => {
  const map = { normal: 'success', warning: 'warning', fault: 'danger' }
  return map[status] || 'info'
}

const getStatusText = (status) => {
  const map = { normal: '正常', warning: '预警', fault: '故障' }
  return map[status] || status
}

const getHealthColor = (health) => {
  if (health >= 80) return '#67C23A'
  if (health >= 60) return '#E6A23C'
  return '#F56C6C'
}

const getFaultType = (level) => {
  const map = { '紧急': 'danger', '一般': 'warning', '轻微': 'info' }
  return map[level] || 'info'
}
</script>

<style scoped>
.facilities-page {
  width: 100%;
}

.category-card,
.search-card {
  margin-bottom: 20px;
}

/* 分类页签 */
.custom-tabs :deep(.el-tabs__header) {
  margin-bottom: 0;
  border-bottom: none;
}

.custom-tabs :deep(.el-tabs__nav-wrap::after) {
  display: none;
}

.tab-label {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  padding: 0 10px;
}

/* 设施卡片增强 */
.facility-card {
  margin-bottom: 20px;
  border: 1px solid var(--border-color) !important;
}

.facility-card :deep(.el-card__body) {
  padding: 16px;
}

.facility-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.status-indicator {
  display: flex;
  align-items: center;
  gap: 6px;
}

.status-indicator .dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  box-shadow: 0 0 5px currentColor;
}

.status-text {
  font-size: 12px;
  font-weight: 600;
}

.facility-body {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.facility-main {
  display: flex;
  align-items: center;
  gap: 12px;
}

.facility-icon-wrap {
  width: 50px;
  height: 50px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  flex-shrink: 0;
}

.facility-primary-info {
  flex: 1;
  min-width: 0;
}

.facility-name-text {
  font-size: 16px;
  font-weight: 700;
  color: var(--text-white);
  margin-bottom: 2px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.facility-id-text {
  font-size: 12px;
  color: var(--text-light);
  opacity: 0.6;
}

.facility-details-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px;
  background: var(--area-bg);
  padding: 12px;
  border-radius: 8px;
}

.detail-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.detail-item:first-child {
  grid-column: span 2;
}

.detail-item .label {
  font-size: 11px;
  color: var(--text-light);
  opacity: 0.5;
}

.detail-item .value {
  font-size: 12px;
  color: var(--text-light);
  font-weight: 500;
}

.health-indicator-wrap {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.health-label {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  color: var(--text-light);
}

.health-percent {
  font-weight: 700;
}

.pagination-container {
  display: flex;
  justify-content: center;
  padding: 20px 0;
}

/* 详情展示 */
.facility-detail {
  padding: 10px 0;
}

.maintenance-history h4,
.fault-history h4 {
  margin-bottom: 15px;
  color: var(--primary-color);
}

.fault-item {
  padding: 5px 0;
}

.fault-header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 8px;
}

.fault-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-light);
}

.fault-desc {
  font-size: 13px;
  color: var(--text-light);
  opacity: 0.8;
  margin-bottom: 10px;
  line-height: 1.5;
}

.fault-footer {
  display: flex;
  align-items: center;
  gap: 15px;
  font-size: 12px;
  color: var(--text-light);
  opacity: 0.7;
}

.import-upload {
  padding: 20px;
}

.import-preview {
  padding: 10px 0;
}

.import-result {
  padding: 20px;
}

@media (max-width: 768px) {
  .facility-id-text {
    display: none;
  }
}
</style>
