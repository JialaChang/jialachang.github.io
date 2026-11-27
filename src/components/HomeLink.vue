<script setup lang="ts">
import { PAGE_PATHS } from '@/router/paths';
</script>

<template>
  <RouterLink :to="PAGE_PATHS.home" aria-label="返回主頁">
    <slot>← 返回主頁</slot>
  </RouterLink>
</template>
