// ECharts 通用配置
// 注意：为了支持主题切换，颜色使用 CSS 变量，但 ECharts 对 CSS 变量支持有限，
// 这里尝试直接使用 var()，如果不行可能需要监听主题变化重新 setOption
// 获取当前主题对应的文字颜色
export const getChartTextColor = () => {
  return getComputedStyle(document.documentElement).getPropertyValue('--chart-text-color').trim() || '#E0E0E0'
}

// ECharts 通用配置
export const getChartBaseConfig = () => ({
  backgroundColor: 'transparent',
  textStyle: {
    color: getChartTextColor()
  },
  grid: {
    left: '3%',
    right: '4%',
    bottom: '15%',
    top: '30%',
    containLabel: true
  }
})

// 折线图配置
export function getLineChartOption(data) {
  const textColor = getChartTextColor()
  return {
    ...getChartBaseConfig(),
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'var(--card-bg)',
      borderColor: 'var(--border-neon)',
      textStyle: {
        color: textColor
      }
    },
    legend: {
      textStyle: {
        color: textColor
      },
      bottom: 0,
      left: 'center'
    },
    xAxis: {
      type: 'category',
      data: data.xData,
      axisLine: {
        lineStyle: {
          color: 'var(--secondary-color)'
        }
      },
      axisLabel: {
        hideOverlap: true,
        interval: 'auto',
        color: textColor
      }
    },
    yAxis: {
      type: 'value',
      axisLine: {
        lineStyle: {
          color: 'var(--secondary-color)'
        }
      },
      splitLine: {
        lineStyle: {
          color: 'var(--border-color)'
        }
      },
      axisLabel: {
        color: textColor
      }
    },
    series: data.series.map(item => ({
      ...item,
      type: 'line',
      smooth: true,
      lineStyle: {
        width: 2
      },
      areaStyle: {
        opacity: 0.3
      }
    }))
  }
}

// 饼图配置
export function getPieChartOption(data) {
  const textColor = getChartTextColor()
  return {
    ...getChartBaseConfig(),
    tooltip: {
      trigger: 'item',
      backgroundColor: 'var(--card-bg)',
      borderColor: 'var(--border-neon)',
      textStyle: {
        color: textColor
      }
    },
    legend: {
      orient: 'vertical',
      right: '5%',
      top: 'center',
      textStyle: {
        color: textColor
      }
    },
    series: [
      {
        type: 'pie',
        radius: ['40%', '70%'],
        center: ['35%', '50%'],
        avoidLabelOverlap: true,
        itemStyle: {
          borderRadius: 10,
          borderColor: 'var(--bg-dark)',
          borderWidth: 2
        },
        data: data,
        emphasis: {
          itemStyle: {
            shadowBlur: 10,
            shadowOffsetX: 0,
            shadowColor: 'rgba(0, 0, 0, 0.5)'
          },
          label: {
            show: true,
            fontSize: 16,
            fontWeight: 'bold'
          }
        },
        label: {
          color: textColor,
          show: false,
          position: 'center'
        },
        labelLine: {
          show: false
        }
      }
    ]
  }
}

// 柱状图配置
export function getBarChartOption(data) {
  const textColor = getChartTextColor()
  return {
    ...getChartBaseConfig(),
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'var(--card-bg)',
      borderColor: 'var(--border-neon)',
      textStyle: {
        color: textColor
      }
    },
    legend: {
      textStyle: {
        color: textColor
      },
      bottom: 0,
      left: 'center'
    },
    xAxis: {
      type: 'category',
      data: data.xData,
      axisLine: {
        lineStyle: {
          color: 'var(--secondary-color)'
        }
      },
      axisLabel: {
        hideOverlap: true,
        interval: 'auto',
        color: textColor
      }
    },
    yAxis: {
      type: 'value',
      axisLine: {
        lineStyle: {
          color: 'var(--secondary-color)'
        }
      },
      splitLine: {
        lineStyle: {
          color: 'var(--border-color)'
        }
      },
      axisLabel: {
        color: textColor
      }
    },
    series: data.series.map(item => ({
      ...item,
      type: 'bar',
      barWidth: '40%',
      itemStyle: {
        borderRadius: [4, 4, 0, 0]
      }
    }))
  }
}

// 仪表盘配置
export function getGaugeChartOption(value, name) {
  const textColor = getChartTextColor()
  return {
    ...getChartBaseConfig(),
    series: [
      {
        type: 'gauge',
        startAngle: 180,
        endAngle: 0,
        min: 0,
        max: 100,
        splitNumber: 10,
        axisLine: {
          lineStyle: {
            width: 20,
            color: [
              [0.3, '#FF6E76'],
              [0.7, '#FDDD60'],
              [1, '#58D9F9']
            ]
          }
        },
        pointer: {
          itemStyle: {
            color: 'var(--primary-color)'
          }
        },
        axisTick: {
          distance: -20,
          length: 5,
          lineStyle: {
            color: '#fff',
            width: 1
          }
        },
        splitLine: {
          distance: -20,
          length: 20,
          lineStyle: {
            color: '#fff',
            width: 2
          }
        },
        axisLabel: {
          color: textColor,
          distance: 15,
          fontSize: 12
        },
        detail: {
          valueAnimation: true,
          formatter: '{value}%',
          color: 'var(--primary-color)',
          fontSize: 24,
          offsetCenter: [0, '70%']
        },
        title: {
          offsetCenter: [0, '90%'],
          fontSize: 14,
          color: textColor
        },
        data: [
          {
            value: value,
            name: name
          }
        ]
      }
    ]
  }
}
