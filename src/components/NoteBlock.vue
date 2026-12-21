<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    label: string
    /** @mdi/js path */
    icon?: string
    /** theme color name */
    color?: string
  }>(),
  { icon: undefined, color: 'primary' },
)
</script>

<template>
  <section class="note-block" :style="{ '--note-color': `var(--v-theme-${props.color})` }">
    <header class="note-block__label text-label-large">
      <v-icon v-if="props.icon" :icon="props.icon" size="18" />
      {{ props.label }}
    </header>
    <div class="note-block__body text-body-medium">
      <slot />
    </div>
  </section>
</template>

<style scoped>
.note-block {
  border-radius: 18px;
  padding: 16px;
  background: color-mix(in srgb, rgb(var(--note-color)) 9%, transparent);
}

.note-block__label {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 6px;
  color: rgb(var(--note-color));
  font-weight: 600;
}
</style>
