<script setup lang="ts">
import { computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import StationPlayer from '@/components/StationPlayer.vue'
import { getStation } from '@/stations'

const route = useRoute()
const router = useRouter()

const station = computed(() => (route.name === 'station' ? getStation(String(route.params.id)) : undefined))

watch(
  () => route.params.id,
  () => {
    if (route.name === 'station' && !station.value) router.replace('/')
  },
  { immediate: true },
)
</script>

<template>
  <StationPlayer v-if="station" :key="station.id" :station="station" />
</template>
