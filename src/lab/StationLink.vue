<script setup lang="ts">
import { computed } from 'vue'
import { mdiMapMarkerOutline } from '@mdi/js'
import { getStation } from '@/stations'

const props = defineProps<{
  id: string
}>()

const title = computed(() => getStation(props.id)?.title ?? props.id)
</script>

<template>
  <v-chip
    class="station-link"
    :to="`/station/${props.id}`"
    size="small"
    variant="tonal"
    color="primary"
    :prepend-icon="mdiMapMarkerOutline"
  >
    {{ title }}
  </v-chip>
</template>

<style scoped>
.station-link {
  max-width: 100%;
}
</style>
