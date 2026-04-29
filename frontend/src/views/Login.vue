<template>
  <div class="max-w-md mx-auto mt-16">
    <div class="card">
      <h1 class="text-2xl font-bold text-center mb-8">
        {{ isLogin ? '登录' : '注册' }}
      </h1>
      
      <form @submit.prevent="handleSubmit" class="space-y-4">
        <div v-if="!isLogin">
          <label class="label">邮箱</label>
          <input 
            v-model="formData.email"
            type="email"
            class="input-field"
            placeholder="请输入邮箱"
            required
          />
        </div>
        
        <div>
          <label class="label">用户名</label>
          <input 
            v-model="formData.username"
            type="text"
            class="input-field"
            placeholder="请输入用户名"
            required
          />
        </div>
        
        <div>
          <label class="label">密码</label>
          <input 
            v-model="formData.password"
            type="password"
            class="input-field"
            placeholder="请输入密码"
            required
          />
        </div>
        
        <div v-if="!isLogin">
          <label class="label">确认密码</label>
          <input 
            v-model="formData.confirmPassword"
            type="password"
            class="input-field"
            placeholder="请再次输入密码"
            required
          />
        </div>
        
        <div v-if="errorMessage" class="text-red-400 text-sm text-center">
          {{ errorMessage }}
        </div>
        
        <button 
          type="submit"
          class="btn-primary w-full"
          :disabled="loading"
        >
          {{ loading ? '处理中...' : (isLogin ? '登录' : '注册') }}
        </button>
      </form>
      
      <div class="mt-6 text-center text-sm text-gray-400">
        <span>{{ isLogin ? '还没有账号？' : '已有账号？' }}</span>
        <button 
          @click="toggleMode"
          class="text-primary-500 hover:text-primary-400 ml-1"
        >
          {{ isLogin ? '立即注册' : '立即登录' }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'

const router = useRouter()
const userStore = useUserStore()

const isLogin = ref(true)
const loading = ref(false)
const errorMessage = ref('')

const formData = reactive({
  username: '',
  email: '',
  password: '',
  confirmPassword: ''
})

const toggleMode = () => {
  isLogin.value = !isLogin.value
  errorMessage.value = ''
}

const handleSubmit = async () => {
  errorMessage.value = ''
  loading.value = true

  try {
    if (!isLogin.value) {
      if (formData.password !== formData.confirmPassword) {
        errorMessage.value = '两次输入的密码不一致'
        loading.value = false
        return
      }
    }

    const credentials = {
      username: formData.username,
      password: formData.password
    }

    if (!isLogin.value) {
      credentials.email = formData.email
    }

    const response = isLogin.value 
      ? await userStore.login(credentials)
      : await userStore.register(credentials)

    if (response.code === 200 || response.code === 201) {
      router.push('/experiments')
    } else {
      errorMessage.value = response.message || '操作失败'
    }
  } catch (error) {
    errorMessage.value = '网络错误，请重试'
  } finally {
    loading.value = false
  }
}
</script>
