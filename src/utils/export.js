import jsPDF from 'jspdf'
import html2canvas from 'html2canvas'
import * as XLSX from 'xlsx'
import { ElMessage } from 'element-plus'

/**
 * 导出为PDF
 * @param {HTMLElement} element - 要导出的DOM元素
 * @param {string} filename - 文件名（不含扩展名）
 */
export const exportToPDF = async (element, filename = '报表') => {
  try {
    ElMessage.info('正在生成PDF，请稍候...')
    
    // 使用html2canvas将DOM转换为canvas
    const canvas = await html2canvas(element, {
      scale: 2, // 提高清晰度
      useCORS: true,
      backgroundColor: '#1a1f25',
      logging: false
    })
    
    const imgData = canvas.toDataURL('image/png')
    const imgWidth = 190 // A4纸宽度（mm）- 留边距
    const pageHeight = 277 // A4纸高度（mm）- 留边距
    const imgHeight = (canvas.height * imgWidth) / canvas.width
    let heightLeft = imgHeight
    
    // 创建PDF文档
    const JsPDF = jsPDF.jsPDF || jsPDF
    const pdf = new JsPDF('p', 'mm', 'a4')
    let position = 10 // 顶部边距
    
    // 添加第一页
    pdf.addImage(imgData, 'PNG', 10, position, imgWidth, imgHeight)
    heightLeft -= pageHeight
    
    // 如果内容超过一页，添加新页
    while (heightLeft > 0) {
      position = heightLeft - imgHeight + 10
      pdf.addPage()
      pdf.addImage(imgData, 'PNG', 10, position, imgWidth, imgHeight)
      heightLeft -= pageHeight
    }
    
    // 保存PDF
    pdf.save(`${filename}_${Date.now()}.pdf`)
    ElMessage.success('PDF导出成功')
  } catch (error) {
    console.error('PDF导出失败:', error)
    ElMessage.error('PDF导出失败，请重试')
  }
}

/**
 * 导出为Excel
 * @param {Array} data - 表格数据
 * @param {Array} headers - 表头配置 [{label: '列名', prop: '字段名'}]
 * @param {string} filename - 文件名（不含扩展名）
 * @param {string} sheetName - 工作表名称
 */
export const exportToExcel = (data, headers, filename = '报表', sheetName = 'Sheet1') => {
  try {
    ElMessage.info('正在生成Excel，请稍候...')
    
    // 构建表头
    const headerRow = headers.map(h => h.label)
    
    // 构建数据行
    const dataRows = data.map(row => {
      return headers.map(h => {
        const value = row[h.prop]
        // 处理特殊值
        if (value === null || value === undefined) return ''
        return value
      })
    })
    
    // 合并表头和数据
    const wsData = [headerRow, ...dataRows]
    
    // 创建工作表
    const ws = XLSX.utils.aoa_to_sheet(wsData)
    
    // 设置列宽
    const colWidths = headers.map(() => ({ wch: 15 }))
    ws['!cols'] = colWidths
    
    // 创建工作簿
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, sheetName)
    
    // 导出文件
    XLSX.writeFile(wb, `${filename}_${Date.now()}.xlsx`)
    ElMessage.success('Excel导出成功')
  } catch (error) {
    console.error('Excel导出失败:', error)
    ElMessage.error('Excel导出失败，请重试')
  }
}

/**
 * 将数据导出为PDF (DOM渲染方式，支持中文)
 * @param {Object} reportData - 报表数据
 * @param {string} filename - 文件名
 */
export const exportDataToPDF = async (reportData, filename = '报表') => {
  try {
    ElMessage.info('正在生成PDF，请稍候...')
    
    // 1. 创建临时容器
    const container = document.createElement('div')
    container.style.position = 'absolute'
    container.style.left = '-9999px'
    container.style.top = '0'
    container.style.width = '794px' // A4 width (210mm * 3.78px/mm approx 794px)
    container.style.minHeight = '1123px' // A4 height
    container.style.backgroundColor = '#ffffff'
    container.style.padding = '40px'
    container.style.color = '#333333'
    container.style.fontFamily = 'Arial, "Microsoft YaHei", sans-serif'
    container.style.boxSizing = 'border-box'
    
    // 2. 构建HTML内容
    let html = `
      <div style="text-align: center; margin-bottom: 30px; border-bottom: 2px solid #3E92CC; padding-bottom: 15px;">
        <h1 style="color: #333; margin: 0; font-size: 24px;">${filename}</h1>
        <p style="color: #666; margin: 10px 0 0 0; font-size: 14px;">生成时间: ${reportData.createTime || new Date().toLocaleString()}</p>
      </div>
    `
    
    // 汇总信息
    if (reportData.summary) {
      html += `
        <div style="margin-bottom: 30px;">
          <h3 style="color: #3E92CC; border-left: 4px solid #3E92CC; padding-left: 10px; margin-bottom: 15px;">汇总概览</h3>
          <div style="display: flex; flex-wrap: wrap; background: #f8f9fa; padding: 20px; border-radius: 4px;">`
      
      reportData.summary.forEach(item => {
        html += `
          <div style="width: 25%; text-align: center; margin-bottom: 10px;">
            <div style="color: #666; font-size: 14px; margin-bottom: 5px;">${item.label}</div>
            <div style="color: #333; font-size: 20px; font-weight: bold;">${item.value}</div>
          </div>`
      })
      html += `</div></div>`
    }
    
    // 详细数据表格
    if (reportData.tableData && reportData.headers) {
      html += `
        <div>
          <h3 style="color: #3E92CC; border-left: 4px solid #3E92CC; padding-left: 10px; margin-bottom: 15px;">详细数据</h3>
          <table style="width: 100%; border-collapse: collapse; font-size: 12px;">
            <thead>
              <tr style="background-color: #f0f2f5;">`
      
      reportData.headers.forEach(h => {
        html += `<th style="border: 1px solid #e8e8e8; padding: 12px 8px; text-align: left; color: #333; font-weight: bold;">${h.label}</th>`
      })
      
      html += `</tr></thead><tbody>`
      
      reportData.tableData.forEach((row, index) => {
        const bg = index % 2 === 0 ? '#fff' : '#fafafa'
        html += `<tr style="background-color: ${bg};">`
        reportData.headers.forEach(h => {
          html += `<td style="border: 1px solid #e8e8e8; padding: 10px 8px; color: #666;">${row[h.prop] || ''}</td>`
        })
        html += `</tr>`
      })
      
      html += `</tbody></table></div>`
    }
    
    container.innerHTML = html
    document.body.appendChild(container)
    
    // 等待图片等资源加载（虽然这里主要是文字）
    await new Promise(resolve => setTimeout(resolve, 100))
    
    // 3. 转换为Canvas
    const canvas = await html2canvas(container, {
      scale: 2,
      useCORS: true,
      backgroundColor: '#ffffff',
      logging: false
    })
    
    // 4. 生成PDF
    const imgData = canvas.toDataURL('image/png')
    const imgWidth = 210 // A4 width mm
    const pageHeight = 297 // A4 height mm
    const imgHeight = (canvas.height * imgWidth) / canvas.width
    let heightLeft = imgHeight
    
    // 兼容不同的导入方式
    const JsPDF = jsPDF.jsPDF || jsPDF
    const pdf = new JsPDF('p', 'mm', 'a4')
    
    let position = 0
    
    pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight)
    heightLeft -= pageHeight
    
    while (heightLeft > 0) {
      position = heightLeft - imgHeight
      pdf.addPage()
      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight)
      heightLeft -= pageHeight
    }
    
    pdf.save(`${filename}_${Date.now()}.pdf`)
    ElMessage.success('PDF导出成功')
    
    // 清理
    document.body.removeChild(container)
    
  } catch (error) {
    console.error('PDF导出失败:', error)
    ElMessage.error('PDF导出失败，请重试')
  }
}

/**
 * 导出为图片
 * @param {HTMLElement} element - 要导出的DOM元素
 * @param {string} filename - 文件名（不含扩展名）
 * @param {string} format - 图片格式 ('png' | 'jpeg')
 */
export const exportToImage = async (element, filename = '报表', format = 'png') => {
  try {
    ElMessage.info('正在生成图片，请稍候...')
    
    // 使用html2canvas将DOM转换为canvas
    const canvas = await html2canvas(element, {
      scale: 2, // 提高清晰度
      useCORS: true,
      backgroundColor: '#1a1f25',
      logging: false
    })
    
    // 转换为图片并下载
    const imgData = canvas.toDataURL(`image/${format}`)
    const link = document.createElement('a')
    link.href = imgData
    link.download = `${filename}_${Date.now()}.${format}`
    link.click()
    
    ElMessage.success('图片导出成功')
  } catch (error) {
    console.error('图片导出失败:', error)
    ElMessage.error('图片导出失败，请重试')
  }
}

/**
 * 导出带有汇总数据的Excel
 * @param {Object} reportData - 报表数据对象
 * @param {string} filename - 文件名
 */
export const exportReportToExcel = (reportData, filename = '报表') => {
  try {
    ElMessage.info('正在生成Excel报表，请稍候...')
    
    const wb = XLSX.utils.book_new()
    
    // 创建汇总数据工作表
    if (reportData.summary) {
      const summaryData = [
        ['报表汇总'],
        ['生成时间', reportData.createTime || new Date().toLocaleString()],
        [''],
        ...reportData.summary.map(item => [item.label, item.value])
      ]
      const summaryWs = XLSX.utils.aoa_to_sheet(summaryData)
      summaryWs['!cols'] = [{ wch: 20 }, { wch: 20 }]
      XLSX.utils.book_append_sheet(wb, summaryWs, '汇总')
    }
    
    // 创建详细数据工作表
    if (reportData.tableData && reportData.headers) {
      const headerRow = reportData.headers.map(h => h.label)
      const dataRows = reportData.tableData.map(row => {
        return reportData.headers.map(h => row[h.prop] || '')
      })
      const detailData = [headerRow, ...dataRows]
      const detailWs = XLSX.utils.aoa_to_sheet(detailData)
      detailWs['!cols'] = reportData.headers.map(() => ({ wch: 15 }))
      XLSX.utils.book_append_sheet(wb, detailWs, '详细数据')
    }
    
    // 导出文件
    XLSX.writeFile(wb, `${filename}_${Date.now()}.xlsx`)
    ElMessage.success('Excel报表导出成功')
  } catch (error) {
    console.error('Excel报表导出失败:', error)
    ElMessage.error('Excel报表导出失败，请重试')
  }
}

/**
 * 批量导出多个表格到Excel的不同工作表
 * @param {Array} sheets - 工作表数组 [{name: '工作表名', data: [], headers: []}]
 * @param {string} filename - 文件名
 */
export const exportMultipleToExcel = (sheets, filename = '报表') => {
  try {
    ElMessage.info('正在生成Excel，请稍候...')
    
    const wb = XLSX.utils.book_new()
    
    sheets.forEach(sheet => {
      const headerRow = sheet.headers.map(h => h.label)
      const dataRows = sheet.data.map(row => {
        return sheet.headers.map(h => row[h.prop] || '')
      })
      const wsData = [headerRow, ...dataRows]
      const ws = XLSX.utils.aoa_to_sheet(wsData)
      ws['!cols'] = sheet.headers.map(() => ({ wch: 15 }))
      XLSX.utils.book_append_sheet(wb, ws, sheet.name)
    })
    
    XLSX.writeFile(wb, `${filename}_${Date.now()}.xlsx`)
    ElMessage.success('Excel导出成功')
  } catch (error) {
    console.error('Excel导出失败:', error)
    ElMessage.error('Excel导出失败，请重试')
  }
}
