import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import api from '@/api'

export const useUserStore = defineStore('user', () => {
  const token = ref(null)
  const userInfo = ref(null)
  const isLoggedIn = computed(() => !!token.value)

  const setToken = (newToken) => {
    token.value = newToken
  }

  const setUserInfo = (info) => {
    userInfo.value = info
  }

  const login = async (credentials) => {
    const response = await api.post('/api/auth/login', credentials)
    if (response.code === 200) {
      setToken(response.data.token)
      setUserInfo(response.data.user)
    }
    return response
  }

  const register = async (userData) => {
    const response = await api.post('/api/auth/register', userData)
    if (response.code === 201) {
      setToken(response.data.token)
      setUserInfo(response.data.user)
    }
    return response
  }

  const logout = () => {
    token.value = null
    userInfo.value = null
  }

  const fetchUserInfo = async () => {
    if (!token.value) return
    try {
      const response = await api.get('/api/auth/me')
      if (response.code === 200) {
        setUserInfo(response.data.user)
      }
    } catch (error) {
      console.error('获取用户信息失败:', error)
    }
  }

  return {
    token,
    userInfo,
    isLoggedIn,
    setToken,
    setUserInfo,
    login,
    register,
    logout,
    fetchUserInfo
  }
}, {
  persist: {
    key: 'user-store',
    paths: ['token', 'userInfo']
  }
})
