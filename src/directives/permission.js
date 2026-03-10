import { checkPermission } from '@/utils/auth'

/**
 * 权限指令
 * 用法：v-permission="'facilities:create'"
 * 或：v-permission="['facilities:create', 'facilities:edit']"
 */
export default {
  mounted(el, binding) {
    const { value } = binding
    
    if (value) {
      let hasPermission = false
      
      if (Array.isArray(value)) {
        // 数组形式：只要有一个权限即可
        hasPermission = value.some(permission => checkPermission(permission))
      } else {
        // 字符串形式：检查单个权限
        hasPermission = checkPermission(value)
      }
      
      if (!hasPermission) {
        // 没有权限则移除元素
        el.parentNode && el.parentNode.removeChild(el)
      }
    }
  }
}
