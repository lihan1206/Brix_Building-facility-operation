<template>
  <router-view />
</template>

<script setup>
import { onMounted } from 'vue'

// 初始化主题
onMounted(() => {
  const savedTheme = localStorage.getItem('themeMode') || 'dark'
  const root = document.documentElement
  if (savedTheme === 'light') {
    root.setAttribute('data-theme', 'light')
  } else {
    root.removeAttribute('data-theme')
  }
})
</script>

<style>
#app {
  width: 100%;
  height: 100vh;
  overflow: hidden;
}
</style>
