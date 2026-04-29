<template>
  <div class="min-h-screen bg-dark-900">
    <nav class="bg-dark-800 border-b border-dark-700 sticky top-0 z-50">
      <div class="max-w-6xl mx-auto px-4 py-3">
        <div class="flex items-center justify-between">
          <router-link to="/" class="text-xl font-bold text-primary-500 hover:text-primary-400 transition-colors">
            悖论实验室
          </router-link>
          <div class="flex items-center gap-6">
            <router-link 
              to="/experiments" 
              class="text-gray-300 hover:text-white transition-colors"
              active-class="text-primary-500"
            >
              实验列表
            </router-link>
            <router-link 
              to="/rankings" 
              class="text-gray-300 hover:text-white transition-colors"
              active-class="text-primary-500"
            >
              排行榜
            </router-link>
            <template v-if="userStore.isLoggedIn">
              <router-link 
                to="/create" 
                class="text-gray-300 hover:text-white transition-colors"
                active-class="text-primary-500"
              >
                创建实验
              </router-link>
              <router-link 
                to="/history" 
                class="text-gray-300 hover:text-white transition-colors"
                active-class="text-primary-500"
              >
                我的历史
              </router-link>
              <div class="flex items-center gap-3">
                <span class="text-gray-300">{{ userStore.userInfo?.username }}</span>
                <button 
                  @click="handleLogout"
                  class="text-gray-400 hover:text-red-400 transition-colors"
                >
                  退出
                </button>
              </div>
            </template>
            <template v-else>
              <router-link 
                to="/login" 
                class="text-gray-300 hover:text-white transition-colors"
              >
                登录
              </router-link>
            </template>
          </div>
        </div>
      </div>
    </nav>
    <main class="max-w-6xl mx-auto px-4 py-8">
      <router-view />
    </main>
  </div>
</template>

<script setup>
import { useUserStore } from '@/stores/user'
import { useRouter } from 'vue-router'

const userStore = useUserStore()
const router = useRouter()

const handleLogout = () => {
  userStore.logout()
  router.push('/login')
}
</script>
