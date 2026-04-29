<template>
  <div>
    <h1 class="text-2xl font-bold mb-6">我的参与历史</h1>

    <div v-if="loading" class="card text-center py-12">
      <p class="text-gray-400">加载中...</p>
    </div>

    <div v-else class="space-y-4">
      <div 
        v-for="item in history" 
        :key="`${item.id}-${item.voted_at}`"
        class="card hover:border-primary-500 cursor-pointer transition-colors"
        @click="goToDetail(item.id)"
      >
        <div class="flex items-start justify-between">
          <div class="flex-1">
            <h3 class="text-lg font-semibold text-white mb-2">{{ item.title }}</h3>
            <p class="text-gray-400 text-sm mb-3 line-clamp-2">{{ item.description }}</p>
            
            <div class="flex items-center gap-4 text-sm">
              <div class="flex items-center gap-2">
                <span class="text-gray-500">我的选择:</span>
                <span class="px-3 py-1 bg-primary-500/20 text-primary-400 rounded-full">
                  {{ item.selected_option }}
                </span>
              </div>
              <div class="text-gray-500">
                投票时间: {{ formatDate(item.voted_at) }}
              </div>
            </div>
          </div>
          
          <div class="ml-4 flex flex-col items-end gap-2">
            <div class="text-sm text-gray-500">
              实验创建于 {{ formatDate(item.experiment_created_at) }}
            </div>
          </div>
        </div>
      </div>

      <div v-if="history.length === 0 && !loading" class="card text-center py-12">
        <div class="text-6xl mb-4">📝</div>
        <p class="text-gray-400 mb-2">还没有参与过任何实验</p>
        <router-link 
          to="/experiments"
          class="text-primary-500 hover:text-primary-400 text-sm"
        >
          去看看有什么有趣的实验 →
        </router-link>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import api from '@/api'

const router = useRouter()

const history = ref([])
const loading = ref(false)

const fetchHistory = async () => {
  loading.value = true
  try {
    const response = await api.get('/api/auth/history')
    if (response.code === 200) {
      history.value = response.data.history
    }
  } catch (error) {
    console.error('获取历史记录失败:', error)
  } finally {
    loading.value = false
  }
}

const goToDetail = (id) => {
  router.push(`/experiments/${id}`)
}

const formatDate = (dateString) => {
  const date = new Date(dateString)
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

onMounted(() => {
  fetchHistory()
})
</script>
