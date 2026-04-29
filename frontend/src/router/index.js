import { createRouter, createWebHistory } from 'vue-router'
import { useUserStore } from '@/stores/user'

const routes = [
  {
    path: '/',
    redirect: '/experiments'
  },
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/Login.vue'),
    meta: { guest: true }
  },
  {
    path: '/experiments',
    name: 'Experiments',
    component: () => import('@/views/Experiments.vue')
  },
  {
    path: '/experiments/:id',
    name: 'ExperimentDetail',
    component: () => import('@/views/ExperimentDetail.vue')
  },
  {
    path: '/create',
    name: 'CreateExperiment',
    component: () => import('@/views/CreateExperiment.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/rankings',
    name: 'Rankings',
    component: () => import('@/views/Rankings.vue')
  },
  {
    path: '/history',
    name: 'History',
    component: () => import('@/views/History.vue'),
    meta: { requiresAuth: true }
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

router.beforeEach((to, from, next) => {
  const userStore = useUserStore()
  
  if (to.meta.requiresAuth && !userStore.isLoggedIn) {
    next('/login')
  } else if (to.meta.guest && userStore.isLoggedIn) {
    next('/experiments')
  } else {
    next()
  }
})

export default router
