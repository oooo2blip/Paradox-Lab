<template>
  <div>
    <div class="flex items-center justify-between mb-6">
      <h1 class="text-2xl font-bold">实验列表</h1>
      <router-link 
        v-if="userStore.isLoggedIn"
        to="/create"
        class="btn-primary"
      >
        创建实验
      </router-link>
    </div>

    <div class="space-y-4">
      <div 
        v-for="experiment in experiments" 
        :key="experiment.id"
        class="card hover:border-primary-500 cursor-pointer transition-colors"
        @click="goToDetail(experiment.id)"
      >
        <div class="flex items-start justify-between">
          <div class="flex-1">
            <h3 class="text-lg font-semibold text-white mb-2">{{ experiment.title }}</h3>
            <p class="text-gray-400 text-sm mb-4 line-clamp-2">{{ experiment.description }}</p>
            <div class="flex items-center gap-4 text-sm text-gray-500">
              <span>创建者: {{ experiment.is_anonymous ? '匿名' : experiment.creator_name }}</span>
              <span>{{ experiment.participant_count }} 人参与</span>
              <span>{{ formatDate(experiment.created_at) }}</span>
            </div>
          </div>
          <div class="ml-4 flex flex-col items-end gap-2">
            <span 
              v-if="experiment.is_expired"
              class="inline-block px-3 py-1 bg-gray-600/30 text-gray-400 text-sm rounded-full"
            >
              已结束
            </span>
            <span 
              v-else
              class="inline-block px-3 py-1 bg-green-500/20 text-green-400 text-sm rounded-full"
            >
              进行中
            </span>
            <span 
              v-if="experiment.user_voted"
              class="inline-block px-3 py-1 bg-primary-500/20 text-primary-400 text-sm rounded-full"
            >
              已参与
            </span>
          </div>
        </div>
      </div>

      <div v-if="experiments.length === 0 && !loading" class="card text-center py-12">
        <p class="text-gray-400">暂无实验</p>
      </div>

      <div v-if="loading" class="card text-center py-12">
        <p class="text-gray-400">加载中...</p>
      </div>
    </div>

    <div v-if="pagination.totalPages > 1" class="flex justify-center items-center gap-2 mt-8">
      <button 
        @click="changePage(pagination.page - 1)"
        :disabled="pagination.page <= 1"
        class="btn-secondary disabled:opacity-50 disabled:cursor-not-allowed"
      >
        上一页
      </button>
      <span class="text-gray-400 px-4">
        第 {{ pagination.page }} 页 / 共 {{ pagination.totalPages }} 页
      </span>
      <button 
        @click="changePage(pagination.page + 1)"
        :disabled="pagination.page >= pagination.totalPages"
        class="btn-secondary disabled:opacity-50 disabled:cursor-not-allowed"
      >
        下一页
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'
import api from '@/api'

const router = useRouter()
const userStore = useUserStore()

const experiments = ref([])
const loading = ref(false)
const pagination = ref({
  page: 1,
  limit: 10,
  total: 0,
  totalPages: 0
})

const fetchExperiments = async () => {
  loading.value = true
  try {
    const response = await api.get('/api/experiments', {
      page: pagination.value.page,
      limit: pagination.value.limit
    })
    
    if (response.code === 200) {
      experiments.value = response.data.experiments
      pagination.value = response.data.pagination
    }
  } catch (error) {
    console.error('获取实验列表失败:', error)
  } finally {
    loading.value = false
  }
}

const changePage = (newPage) => {
  pagination.value.page = newPage
  fetchExperiments()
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
  fetchExperiments()
})
</script>
