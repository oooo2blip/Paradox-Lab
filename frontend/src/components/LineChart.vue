<template>
  <div ref="chartRef" :style="{ height, width }"></div>
</template>

<script setup>
import { ref, onMounted, watch, onUnmounted } from 'vue'
import * as echarts from 'echarts'

const props = defineProps({
  xAxis: {
    type: Array,
    default: () => []
  },
  series: {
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

const colors = ['#6366f1', '#8b5cf6', '#ec4899', '#f97316', '#14b8a6']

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
      trigger: 'axis',
      backgroundColor: '#252525',
      borderColor: '#3f3f3f',
      textStyle: {
        color: '#e5e7eb'
      }
    },
    legend: {
      data: props.series.map(s => s.name),
      textStyle: {
        color: '#9ca3af'
      },
      bottom: 10
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '15%',
      top: '15%',
      containLabel: true
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: props.xAxis,
      axisLine: {
        lineStyle: {
          color: '#3f3f3f'
        }
      },
      axisLabel: {
        color: '#9ca3af',
        rotate: 45,
        fontSize: 10
      }
    },
    yAxis: {
      type: 'value',
      axisLine: {
        lineStyle: {
          color: '#3f3f3f'
        }
      },
      axisLabel: {
        color: '#9ca3af'
      },
      splitLine: {
        lineStyle: {
          color: '#252525'
        }
      }
    },
    series: props.series.map((s, index) => ({
      name: s.name,
      type: 'line',
      smooth: true,
      data: s.data,
      lineStyle: {
        color: colors[index % colors.length],
        width: 2
      },
      itemStyle: {
        color: colors[index % colors.length]
      },
      areaStyle: {
        color: {
          type: 'linear',
          x: 0,
          y: 0,
          x2: 0,
          y2: 1,
          colorStops: [
            {
              offset: 0,
              color: colors[index % colors.length] + '40'
            },
            {
              offset: 1,
              color: colors[index % colors.length] + '00'
            }
          ]
        }
      }
    }))
  }

  chartInstance.setOption(options)
}

const updateChart = () => {
  if (chartInstance) {
    chartInstance.setOption({
      xAxis: {
        data: props.xAxis
      },
      series: props.series.map((s, index) => ({
        name: s.name,
        type: 'line',
        smooth: true,
        data: s.data,
        lineStyle: {
          color: colors[index % colors.length],
          width: 2
        },
        itemStyle: {
          color: colors[index % colors.length]
        },
        areaStyle: {
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              {
                offset: 0,
                color: colors[index % colors.length] + '40'
              },
              {
                offset: 1,
                color: colors[index % colors.length] + '00'
              }
            ]
          }
        }
      }))
    })
  }
}

const handleResize = () => {
  chartInstance?.resize()
}

watch(() => [props.xAxis, props.series], () => {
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
