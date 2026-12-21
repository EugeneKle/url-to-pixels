import { createRouter, createWebHashHistory } from 'vue-router'

export const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', name: 'home', component: () => import('@/pages/HomePage.vue') },
    { path: '/station/:id', name: 'station', component: () => import('@/pages/StationPage.vue') },
    { path: '/lab', name: 'lab', component: () => import('@/pages/LabPage.vue') },
    { path: '/cheatsheet', name: 'cheatsheet', component: () => import('@/pages/CheatsheetPage.vue') },
    { path: '/glossary', name: 'glossary', component: () => import('@/pages/GlossaryPage.vue') },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) return savedPosition
    // GlossaryPage scrolls to the requested term itself
    if (to.name === 'glossary' && to.query.term) return false
    // LabPage mirrors the open panel in ?open= and scrolls to it itself
    if (to.name === 'lab' && from.name === 'lab') return false
    return { top: 0 }
  },
})
