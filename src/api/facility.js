import request from '@/utils/request'

// 获取Dashboard数据
export function getDashboardData() {
  return request({
    url: '/dashboard',
    method: 'get'
  })
}

// 获取设施列表
export function getFacilities(params) {
  return request({
    url: '/facilities',
    method: 'get',
    params
  })
}

// 获取设施详情
export function getFacilityDetail(id) {
  return request({
    url: `/facilities/${id}`,
    method: 'get'
  })
}

// 创建设施
export function createFacility(data) {
  return request({
    url: '/facilities',
    method: 'post',
    data
  })
}

// 更新设施
export function updateFacility(id, data) {
  return request({
    url: `/facilities/${id}`,
    method: 'put',
    data
  })
}

// 删除设施
export function deleteFacility(id) {
  return request({
    url: `/facilities/${id}`,
    method: 'delete'
  })
}

// 获取保养计划
export function getMaintenancePlans(params) {
  return request({
    url: '/maintenance/plans',
    method: 'get',
    params
  })
}

// 创建保养计划
export function createMaintenancePlan(data) {
  return request({
    url: '/maintenance/plans',
    method: 'post',
    data
  })
}

// 更新保养计划
export function updateMaintenancePlan(id, data) {
  return request({
    url: `/maintenance/plans/${id}`,
    method: 'put',
    data
  })
}

// 获取故障工单
export function getFaultOrders(params) {
  return request({
    url: '/faults/orders',
    method: 'get',
    params
  })
}

// 创建故障工单
export function createFaultOrder(data) {
  return request({
    url: '/faults/orders',
    method: 'post',
    data
  })
}

// 更新故障工单状态
export function updateFaultOrderStatus(id, data) {
  return request({
    url: `/faults/orders/${id}/status`,
    method: 'put',
    data
  })
}

// 获取能耗数据
export function getEnergyData(params) {
  return request({
    url: '/energy',
    method: 'get',
    params
  })
}

// 获取报表数据
export function getReportData(params) {
  return request({
    url: '/reports',
    method: 'get',
    params
  })
}

// 导出报表
export function exportReport(params) {
  return request({
    url: '/reports/export',
    method: 'get',
    params,
    responseType: 'blob'
  })
}
