<template>
  <div ref="chartRef" :style="{ height, width }"></div>
</template>

<script setup>
import { ref, onMounted, watch, onUnmounted } from 'vue'
import * as echarts from 'echarts'

const props = defineProps({
  data: {
    type: Array,
    default: () => []
  },
  height: {
    type: String,
    default: '300px'
  },
  width: {
    type: String,
    default: '100%'
  },
  title: {
    type: String,
    default: ''
  }
})

const chartRef = ref(null)
let chartInstance = null

const initChart = () => {
  if (!chartRef.value) return

  chartInstance = echarts.init(chartRef.value)
  
  const options = {
    backgroundColor: 'transparent',
    title: {
      text: props.title,
      left: 'center',
      textStyle: {
        color: '#e5e7eb'
      }
    },
    tooltip: {
      trigger: 'item',
      formatter: '{a} <br/>{b}: {c} ({d}%)',
      backgroundColor: '#252525',
      borderColor: '#3f3f3f',
      textStyle: {
        color: '#e5e7eb'
      }
    },
    legend: {
      orient: 'vertical',
      left: 'left',
      textStyle: {
        color: '#9ca3af'
      }
    },
    series: [
      {
        name: '投票统计',
        type: 'pie',
        radius: ['40%', '70%'],
        avoidLabelOverlap: false,
        itemStyle: {
          borderRadius: 10,
          borderColor: '#1a1a1a',
          borderWidth: 2
        },
        label: {
          show: false,
          position: 'center'
        },
        emphasis: {
          label: {
            show: true,
            fontSize: 16,
            fontWeight: 'bold',
            color: '#e5e7eb'
          }
        },
        labelLine: {
          show: false
        },
        data: props.data.map(item => ({
          name: item.name,
          value: item.value,
          itemStyle: {
            color: getColor(item.name)
          }
        }))
      }
    ]
  }

  chartInstance.setOption(options)
}

const colors = ['#6366f1', '#8b5cf6', '#ec4899', '#f97316', '#14b8a6']
const getColor = (name) => {
  const index = props.data.findIndex(item => item.name === name)
  return colors[index % colors.length]
}

const updateChart = () => {
  if (chartInstance) {
    chartInstance.setOption({
      series: [{
        data: props.data.map(item => ({
          name: item.name,
          value: item.value,
          itemStyle: {
            color: getColor(item.name)
          }
        }))
      }]
    })
  }
}

const handleResize = () => {
  chartInstance?.resize()
}

watch(() => props.data, () => {
  updateChart()
}, { deep: true })

onMounted(() => {
  initChart()
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
  chartInstance?.dispose()
})
</script>
