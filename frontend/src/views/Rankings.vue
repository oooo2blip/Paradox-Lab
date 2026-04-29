<template>
  <div>
    <h1 class="text-2xl font-bold mb-6">排行榜</h1>
    
    <div class="flex gap-4 mb-6">
      <button 
        @click="activeTab = 'participants'"
        :class="['px-4 py-2 rounded-lg font-medium transition-colors', activeTab === 'participants' ? 'bg-primary-600 text-white' : 'bg-dark-700 text-gray-300 hover:bg-dark-600']"
      >
        参与人数榜
      </button>
      <button 
        @click="activeTab = 'divergence'"
        :class="['px-4 py-2 rounded-lg font-medium transition-colors', activeTab === 'divergence' ? 'bg-primary-600 text-white' : 'bg-dark-700 text-gray-300 hover:bg-dark-600']"
      >
        分歧程度榜
      </button>
    </div>

    <div v-if="loading" class="card text-center py-12">
      <p class="text-gray-400">加载中...</p>
    </div>

    <div v-else class="space-y-4">
      <div 
        v-for="(experiment, index) in experiments" 
        :key="experiment.id"
        class="card hover:border-primary-500 cursor-pointer transition-colors"
        @click="goToDetail(experiment.id)"
      >
        <div class="flex items-center gap-4">
          <div 
            :class="['w-10 h-10 rounded-full flex items-center justify-center font-bold text-lg',
              index === 0 ? 'bg-yellow-500 text-yellow-900' :
              index === 1 ? 'bg-gray-400 text-gray-900' :
              index === 2 ? 'bg-orange-600 text-orange-100' :
              'bg-dark-600 text-gray-400'
            ]"
          >
            {{ index + 1 }}
          </div>
          
          <div class="flex-1">
            <h3 class="text-lg font-semibold text-white mb-1">{{ experiment.title }}</h3>
            <p class="text-gray-400 text-sm line-clamp-1">{{ experiment.description }}</p>
            
            <div class="flex items-center gap-4 mt-2 text-sm text-gray-500">
              <span>创建者: {{ experiment.is_anonymous ? '匿名' : experiment.creator_name }}</span>
              <span>{{ experiment.participant_count }} 人参与</span>
              <div v-if="activeTab === 'divergence'" class="flex items-center gap-2">
                <span>分歧程度:</span>
                <div class="w-32 h-2 bg-dark-600 rounded-full overflow-hidden">
                  <div 
                    class="h-full bg-primary-500 rounded-full"
                    :style="{ width: (experiment.divergence * 100) + '%' }"
                  ></div>
                </div>
                <span>{{ (experiment.divergence * 100).toFixed(0) }}%</span>
              </div>
            </div>
          </div>
          
          <div v-if="activeTab === 'participants'" class="text-right">
            <div class="text-2xl font-bold text-primary-500">{{ experiment.participant_count }}</div>
            <div class="text-sm text-gray-500">参与人数</div>
          </div>
          
          <div v-else class="text-right">
            <div class="text-2xl font-bold text-primary-500">{{ (experiment.divergence * 100).toFixed(0) }}%</div>
            <div class="text-sm text-gray-500">分歧指数</div>
          </div>
        </div>
      </div>

      <div v-if="experiments.length === 0" class="card text-center py-12">
        <p class="text-gray-400">暂无数据</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import api from '@/api'

const router = useRouter()

const activeTab = ref('participants')
const experiments = ref([])
const loading = ref(false)

const fetchRankings = async () => {
  loading.value = true
  try {
    const endpoint = activeTab.value === 'participants' 
      ? '/api/rankings/participants' 
      : '/api/rankings/divergence'
    
    const response = await api.get(endpoint, { limit: 20 })
    
    if (response.code === 200) {
      experiments.value = response.data.experiments
    }
  } catch (error) {
    console.error('获取排行榜失败:', error)
  } finally {
    loading.value = false
  }
}

const goToDetail = (id) => {
  router.push(`/experiments/${id}`)
}

watch(activeTab, () => {
  fetchRankings()
})

onMounted(() => {
  fetchRankings()
})
</script>
