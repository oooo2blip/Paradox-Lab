<template>
  <div v-if="loading" class="flex justify-center items-center py-20">
    <p class="text-gray-400">加载中...</p>
  </div>

  <div v-else-if="!experiment" class="card text-center py-12">
    <p class="text-gray-400">实验不存在</p>
  </div>

  <div v-else class="space-y-6">
    <div class="card">
      <div class="flex items-start justify-between mb-4">
        <div>
          <h1 class="text-2xl font-bold mb-2">{{ experiment.title }}</h1>
          <div class="flex items-center gap-4 text-sm text-gray-400">
            <span>创建者: {{ experiment.is_anonymous ? '匿名' : experiment.creator_name }}</span>
            <span>{{ experiment.participant_count }} 人参与</span>
            <span>{{ formatDate(experiment.created_at) }}</span>
          </div>
        </div>
        <div class="flex flex-col items-end gap-2">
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
      
      <p class="text-gray-300 mb-6">{{ experiment.description }}</p>

      <div v-if="!experiment.user_voted && !experiment.is_expired" class="space-y-3">
        <h3 class="text-lg font-semibold mb-3">选择你的答案</h3>
        <div 
          v-for="option in experiment.options" 
          :key="option.id"
          class="flex items-center p-4 bg-dark-700 rounded-lg cursor-pointer hover:bg-dark-600 transition-colors border border-dark-600 hover:border-primary-500"
          @click="handleVote(option.id)"
        >
          <span class="text-lg mr-4 text-gray-400">{{ String.fromCharCode(65 + option.option_index) }}.</span>
          <span class="text-white">{{ option.option_text }}</span>
        </div>
      </div>

      <div v-if="!experiment.user_voted && experiment.is_expired" class="space-y-3">
        <div class="p-4 bg-gray-600/20 border border-gray-600 rounded-lg text-center">
          <p class="text-gray-400">该实验已结束，无法参与投票</p>
        </div>
        <div class="space-y-2">
          <h3 class="text-lg font-semibold mb-3 text-gray-400">实验选项（已结束）</h3>
          <div 
            v-for="option in experiment.options" 
            :key="option.id"
            class="flex items-center p-4 bg-dark-700/50 rounded-lg border border-dark-600 opacity-60"
          >
            <span class="text-lg mr-4 text-gray-500">{{ String.fromCharCode(65 + option.option_index) }}.</span>
            <span class="text-gray-400">{{ option.option_text }}</span>
          </div>
        </div>
      </div>

      <div v-if="showResults" class="space-y-3">
        <h3 class="text-lg font-semibold mb-3">投票结果</h3>
        <div 
          v-for="result in results" 
          :key="result.id"
          class="space-y-2"
        >
          <div class="flex justify-between text-sm">
            <span class="text-gray-300">{{ result.option_text }}</span>
            <span class="text-gray-400">{{ result.count }} 票 ({{ result.percentage }}%)</span>
          </div>
          <div class="h-2 bg-dark-600 rounded-full overflow-hidden">
            <div 
              class="h-full bg-primary-500 rounded-full transition-all duration-500"
              :style="{ width: result.percentage + '%' }"
            ></div>
          </div>
        </div>
      </div>
    </div>

    <div v-if="showResults && chartData.length > 0" class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div class="card">
        <PieChart :data="chartData" title="选项分布" />
      </div>
      <div v-if="trendData.xAxis.length > 0" class="card">
        <LineChart 
          :x-axis="trendData.xAxis" 
          :series="trendData.series" 
          title="投票趋势" 
        />
      </div>
    </div>

    <div class="card">
      <div class="flex items-center justify-between mb-6">
        <h3 class="text-xl font-semibold">评论区</h3>
        <div class="flex gap-2">
          <button 
            @click="commentSort = 'hot'"
            :class="['px-3 py-1 text-sm rounded transition-colors', commentSort === 'hot' ? 'bg-primary-600 text-white' : 'bg-dark-600 text-gray-300 hover:bg-dark-500']"
          >
            按热度
          </button>
          <button 
            @click="commentSort = 'new'"
            :class="['px-3 py-1 text-sm rounded transition-colors', commentSort === 'new' ? 'bg-primary-600 text-white' : 'bg-dark-600 text-gray-300 hover:bg-dark-500']"
          >
            按时间
          </button>
        </div>
      </div>

      <div v-if="userStore.isLoggedIn" class="mb-6">
        <textarea 
          v-model="newComment"
          class="input-field resize-none"
          rows="3"
          placeholder="发表你的看法..."
        ></textarea>
        <div class="flex justify-end mt-3">
          <button 
            @click="submitComment"
            class="btn-primary"
            :disabled="!newComment.trim()"
          >
            发表评论
          </button>
        </div>
      </div>

      <div class="space-y-4">
        <div 
          v-for="comment in comments" 
          :key="comment.id"
          class="p-4 bg-dark-700 rounded-lg"
        >
          <div class="flex items-center justify-between mb-2">
            <span class="text-primary-400 font-medium">{{ comment.author_name }}</span>
            <span class="text-gray-500 text-sm">{{ formatDate(comment.created_at) }}</span>
          </div>
          <p class="text-gray-300 mb-3">{{ comment.content }}</p>
          <button 
            @click="handleLike(comment)"
            :class="['flex items-center gap-2 text-sm transition-colors', comment.is_liked ? 'text-red-400' : 'text-gray-400 hover:text-red-400']"
          >
            <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
              <path fill-rule="evenodd" d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" clip-rule="evenodd" />
            </svg>
            <span>{{ comment.likes }}</span>
          </button>
        </div>

        <div v-if="comments.length === 0" class="text-center py-8 text-gray-400">
          暂无评论，来发表第一条评论吧
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useUserStore } from '@/stores/user'
import api from '@/api'
import PieChart from '@/components/PieChart.vue'
import LineChart from '@/components/LineChart.vue'

const route = useRoute()
const userStore = useUserStore()

const experiment = ref(null)
const results = ref([])
const comments = ref([])
const commentSort = ref('hot')
const newComment = ref('')
const loading = ref(true)
const showResults = ref(false)

const experimentId = computed(() => route.params.id)

const chartData = computed(() => {
  return results.value.map(r => ({
    name: r.option_text,
    value: r.count
  }))
})

const trendData = ref({
  xAxis: [],
  series: []
})

const fetchExperiment = async () => {
  loading.value = true
  try {
    const response = await api.get(`/api/experiments/${experimentId.value}`)
    if (response.code === 200) {
      experiment.value = response.data.experiment
      showResults.value = experiment.value.user_voted || experiment.value.show_real_time
      
      if (showResults.value) {
        fetchResults()
        fetchTrendData()
      }
    }
  } catch (error) {
    console.error('获取实验详情失败:', error)
  } finally {
    loading.value = false
  }
}

const fetchResults = async () => {
  try {
    const response = await api.get(`/api/experiments/${experimentId.value}/results`)
    if (response.code === 200) {
      results.value = response.data.results
    }
  } catch (error) {
    console.error('获取结果失败:', error)
  }
}

const fetchTrendData = async () => {
  try {
    const response = await api.get(`/api/stats/${experimentId.value}/trend`)
    if (response.code === 200) {
      trendData.value = {
        xAxis: response.data.xAxis,
        series: response.data.cumulativeSeries
      }
    }
  } catch (error) {
    console.error('获取趋势数据失败:', error)
  }
}

const fetchComments = async () => {
  try {
    const response = await api.get(`/api/comments/experiment/${experimentId.value}`, {
      sort: commentSort.value
    })
    if (response.code === 200) {
      comments.value = response.data.comments
    }
  } catch (error) {
    console.error('获取评论失败:', error)
  }
}

const handleVote = async (optionId) => {
  if (!userStore.isLoggedIn) {
    window.location.href = '/login'
    return
  }

  try {
    const response = await api.post(`/api/experiments/${experimentId.value}/vote`, {
      option_id: optionId
    })
    
    if (response.code === 200) {
      results.value = response.data.results
      experiment.value.user_voted = true
      experiment.value.user_option_id = optionId
      showResults.value = true
      fetchTrendData()
    } else {
      alert(response.message || '投票失败')
    }
  } catch (error) {
    console.error('投票失败:', error)
    alert('投票失败，请重试')
  }
}

const submitComment = async () => {
  if (!newComment.value.trim()) return

  try {
    const response = await api.post('/api/comments', {
      experimentId: experimentId.value,
      content: newComment.value
    })
    
    if (response.code === 201) {
      newComment.value = ''
      fetchComments()
    } else {
      alert(response.message || '发表失败')
    }
  } catch (error) {
    console.error('发表评论失败:', error)
    alert('发表失败，请重试')
  }
}

const handleLike = async (comment) => {
  if (!userStore.isLoggedIn) {
    window.location.href = '/login'
    return
  }

  try {
    const response = await api.post(`/api/comments/${comment.id}/like`)
    if (response.code === 200) {
      comment.likes = response.data.likes
      comment.is_liked = response.data.liked
    }
  } catch (error) {
    console.error('点赞失败:', error)
  }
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

watch(commentSort, () => {
  fetchComments()
})

onMounted(() => {
  fetchExperiment()
  fetchComments()
})
</script>
