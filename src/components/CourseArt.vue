<template>
  <svg viewBox="0 0 360 242" fill="none" aria-hidden="true">
    <g transform="rotate(-6 180 121)">
      <rect x="61" y="46" width="237" height="164" rx="23" fill="currentColor" />
      <rect x="53" y="36" width="237" height="164" rx="23" fill="rgb(var(--v-theme-surface))" stroke="currentColor" stroke-width="4" />
      <path d="M53 73H290" stroke="currentColor" stroke-width="3" />
      <g fill="currentColor">
        <circle v-for="i in 3" :key="i" :cx="61 + i * 14" cy="55" r="4" />
        <rect x="122" y="50" width="146" height="10" rx="5" opacity=".22" />
        <rect x="74" y="94" width="93" height="84" rx="14" opacity=".19" />
        <path fill="none" d="M99 123l-12 13 12 13m41-26 12 13-12 13m-13-34-15 42" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" />
        <rect x="185" y="98" width="76" height="11" rx="5.5" />
        <rect x="185" y="120" width="54" height="9" rx="4.5" opacity=".4" />
      </g>
      <rect x="185" y="148" width="67" height="25" rx="12.5" fill="rgb(var(--v-theme-secondary))" />
    </g>
    <g fill="rgb(var(--v-theme-tertiary))">
      <rect x="297" y="28" width="20" height="20" rx="4" />
      <rect x="324" y="54" width="14" height="14" rx="3" />
      <rect x="305" y="74" width="10" height="10" rx="2" />
    </g>
    <path d="M44 21Q47 52 78 55Q47 58 44 89Q41 58 10 55Q41 52 44 21" fill="rgb(var(--v-theme-warning))" />
    <path d="M26 158v18m-9-9h18" stroke="rgb(var(--v-theme-secondary))" stroke-width="6" stroke-linecap="round" />
    <path d="M222 143l91 28-38 12 24 31-20 14-22-33-20 29z" fill="rgb(var(--v-theme-on-surface))" stroke="rgb(var(--v-theme-surface))" stroke-width="5" stroke-linejoin="round" />
  </svg>
</template>
