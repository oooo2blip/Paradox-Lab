<template>
  <div class="max-w-2xl mx-auto">
    <div class="card">
      <h1 class="text-2xl font-bold mb-6">创建实验</h1>
      
      <form @submit.prevent="handleSubmit" class="space-y-6">
        <div>
          <label class="label">实验标题 <span class="text-red-400">*</span></label>
          <input 
            v-model="form.title"
            type="text"
            class="input-field"
            placeholder="请输入实验标题"
            required
          />
        </div>

        <div>
          <label class="label">实验描述</label>
          <textarea 
            v-model="form.description"
            class="input-field resize-none"
            rows="4"
            placeholder="请输入实验描述（可选）"
          ></textarea>
        </div>

        <div>
          <label class="label">选项 <span class="text-red-400">*</span> (最多5个)</label>
          <div class="space-y-3">
            <div 
              v-for="(option, index) in form.options" 
              :key="index"
              class="flex items-center gap-3"
            >
              <span class="text-gray-400 w-6">{{ String.fromCharCode(65 + index) }}.</span>
              <input 
                v-model="form.options[index]"
                type="text"
                class="input-field flex-1"
                :placeholder="`选项 ${String.fromCharCode(65 + index)}`"
              />
              <button 
                v-if="form.options.length > 2"
                type="button"
                @click="removeOption(index)"
                class="text-red-400 hover:text-red-300 p-2"
              >
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>
          <button 
            v-if="form.options.length < 5"
            type="button"
            @click="addOption"
            class="mt-3 text-primary-500 hover:text-primary-400 text-sm flex items-center gap-1"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
            添加选项
          </button>
        </div>

        <div class="grid grid-cols-2 gap-6">
          <div>
            <label class="label">持续时间（小时）</label>
            <input 
              v-model.number="form.duration_hours"
              type="number"
              min="1"
              max="168"
              class="input-field"
            />
          </div>
        </div>

        <div class="space-y-4">
          <label class="flex items-center gap-3 cursor-pointer">
            <input 
              v-model="form.is_anonymous"
              type="checkbox"
              class="w-4 h-4 rounded bg-dark-700 border-dark-600 text-primary-600 focus:ring-primary-500"
            />
            <span class="text-gray-300">匿名创建（不显示创建者名称）</span>
          </label>
          <label class="flex items-center gap-3 cursor-pointer">
            <input 
              v-model="form.show_real_time"
              type="checkbox"
              class="w-4 h-4 rounded bg-dark-700 border-dark-600 text-primary-600 focus:ring-primary-500"
            />
            <span class="text-gray-300">展示实时结果（未投票也可查看结果）</span>
          </label>
        </div>

        <div v-if="errorMessage" class="text-red-400 text-sm">
          {{ errorMessage }}
        </div>

        <div class="flex gap-4">
          <button 
            type="button"
            @click="handleCancel"
            class="btn-secondary flex-1"
          >
            取消
          </button>
          <button 
            type="submit"
            class="btn-primary flex-1"
            :disabled="loading"
          >
            {{ loading ? '创建中...' : '创建实验' }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import api from '@/api'

const router = useRouter()

const loading = ref(false)
const errorMessage = ref('')

const form = reactive({
  title: '',
  description: '',
  options: ['', ''],
  is_anonymous: false,
  show_real_time: false,
  duration_hours: 24
})

const addOption = () => {
  if (form.options.length < 5) {
    form.options.push('')
  }
}

const removeOption = (index) => {
  if (form.options.length > 2) {
    form.options.splice(index, 1)
  }
}

const handleCancel = () => {
  router.push('/experiments')
}

const handleSubmit = async () => {
  errorMessage.value = ''

  if (!form.title.trim()) {
    errorMessage.value = '请输入实验标题'
    return
  }

  const validOptions = form.options.filter(o => o.trim())
  if (validOptions.length < 2) {
    errorMessage.value = '请至少填写2个有效选项'
    return
  }

  loading.value = true

  try {
    const response = await api.post('/api/experiments', {
      title: form.title.trim(),
      description: form.description.trim(),
      options: validOptions,
      is_anonymous: form.is_anonymous,
      show_real_time: form.show_real_time,
      duration_hours: form.duration_hours
    })

    if (response.code === 201) {
      router.push(`/experiments/${response.data.id}`)
    } else {
      errorMessage.value = response.message || '创建失败'
    }
  } catch (error) {
    console.error('创建实验失败:', error)
    errorMessage.value = '网络错误，请重试'
  } finally {
    loading.value = false
  }
}
</script>
