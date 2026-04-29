import { useUserStore } from '@/stores/user'

const BASE_URL = ''

const request = async (url, options = {}) => {
  const userStore = useUserStore()
  
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers
  }

  if (userStore.token) {
    headers['Authorization'] = `Bearer ${userStore.token}`
  }

  const config = {
    method: options.method || 'GET',
    headers,
    ...(options.method !== 'GET' && options.body && {
      body: JSON.stringify(options.body)
    })
  }

  try {
    const response = await fetch(`${BASE_URL}${url}`, config)
    const data = await response.json()

    if (response.status === 401) {
      userStore.logout()
      window.location.href = '/login'
    }

    return data
  } catch (error) {
    console.error('请求错误:', error)
    return {
      code: 500,
      message: '网络错误',
      data: null
    }
  }
}

const api = {
  get: (url, params = {}) => {
    const queryString = new URLSearchParams(params).toString()
    const fullUrl = queryString ? `${url}?${queryString}` : url
    return request(fullUrl, { method: 'GET' })
  },

  post: (url, body = {}) => {
    return request(url, { method: 'POST', body })
  },

  put: (url, body = {}) => {
    return request(url, { method: 'PUT', body })
  },

  delete: (url) => {
    return request(url, { method: 'DELETE' })
  }
}

export default api
