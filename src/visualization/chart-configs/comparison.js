/**
 * Comparison Chart Configuration
 * For comparing current run against baseline or previous runs
 */

/**
 * Create comparison chart for current vs baseline
 */
function createCurrentVsBaselineConfig(currentRun, baselineRun) {
  if (!baselineRun) {
    return null;
  }

  const current = currentRun.keyMetrics;
  const baseline = baselineRun.keyMetrics;

  const labels = [
    'Avg Response',
    'p95',
    'p99',
    'Throughput',
    'Error Rate'
  ];

  const currentData = [
    current.avgResponseTime,
    current.p95ResponseTime,
    current.p99ResponseTime || current.p95ResponseTime,
    current.requestRate,
    current.errorRate
  ];

  const baselineData = [
    baseline.avgResponseTime,
    baseline.p95ResponseTime,
    baseline.p99ResponseTime || baseline.p95ResponseTime,
    baseline.requestRate,
    baseline.errorRate
  ];

  return {
    type: 'bar',
    data: {
      labels,
      datasets: [
        {
          label: 'Current Run',
          data: currentData,
          backgroundColor: 'rgba(54, 162, 235, 0.6)',
          borderColor: 'rgb(54, 162, 235)',
          borderWidth: 1
        },
        {
          label: 'Baseline',
          data: baselineData,
          backgroundColor: 'rgba(201, 203, 207, 0.6)',
          borderColor: 'rgb(201, 203, 207)',
          borderWidth: 1
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        title: {
          display: true,
          text: 'Current Run vs Baseline',
          font: { size: 16, weight: 'bold' }
        },
        legend: {
          display: true,
          position: 'top'
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              const label = context.dataset.label || '';
              const value = context.parsed.y;
              const metricName = context.label;

              if (metricName.includes('Response') || metricName.includes('p9')) {
                return label + ': ' + value.toFixed(2) + 'ms';
              } else if (metricName === 'Throughput') {
                return label + ': ' + value.toFixed(2) + ' req/s';
              } else if (metricName === 'Error Rate') {
                return label + ': ' + value.toFixed(2) + '%';
              }
              return label + ': ' + value.toFixed(2);
            }
          }
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          title: {
            display: true,
            text: 'Value'
          }
        }
      }
    }
  };
}

/**
 * Create comparison chart for checks pass rate
 */
function createChecksComparisonConfig(currentRun, baselineRun) {
  if (!baselineRun) {
    return null;
  }

  const current = currentRun.keyMetrics;
  const baseline = baselineRun.keyMetrics;

  return {
    type: 'bar',
    data: {
      labels: ['Checks Pass Rate'],
      datasets: [
        {
          label: 'Current Run',
          data: [current.checksPassRate],
          backgroundColor: current.checksPassRate >= baseline.checksPassRate
            ? 'rgba(75, 192, 192, 0.6)'
            : 'rgba(255, 99, 132, 0.6)',
          borderColor: current.checksPassRate >= baseline.checksPassRate
            ? 'rgb(75, 192, 192)'
            : 'rgb(255, 99, 132)',
          borderWidth: 1
        },
        {
          label: 'Baseline',
          data: [baseline.checksPassRate],
          backgroundColor: 'rgba(201, 203, 207, 0.6)',
          borderColor: 'rgb(201, 203, 207)',
          borderWidth: 1
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        title: {
          display: true,
          text: 'Checks Pass Rate Comparison',
          font: { size: 16, weight: 'bold' }
        },
        legend: {
          display: true,
          position: 'top'
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              return context.dataset.label + ': ' + context.parsed.y.toFixed(2) + '%';
            }
          }
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          max: 100,
          title: {
            display: true,
            text: 'Pass Rate (%)'
          }
        }
      }
    }
  };
}

/**
 * Create multi-run comparison chart
 */
function createMultiRunComparisonConfig(runs, metricName = 'avgResponseTime') {
  if (!runs || runs.length < 2) {
    return null;
  }

  const labels = runs.map(run => {
    const date = new Date(run.timestamp);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  });

  let data = [];
  let title = '';
  let yAxisLabel = '';

  switch (metricName) {
    case 'avgResponseTime':
      data = runs.map(run => run.keyMetrics.avgResponseTime);
      title = 'Average Response Time Comparison';
      yAxisLabel = 'Response Time (ms)';
      break;
    case 'p95ResponseTime':
      data = runs.map(run => run.keyMetrics.p95ResponseTime);
      title = 'p95 Response Time Comparison';
      yAxisLabel = 'Response Time (ms)';
      break;
    case 'throughput':
      data = runs.map(run => run.keyMetrics.requestRate);
      title = 'Throughput Comparison';
      yAxisLabel = 'Requests/sec';
      break;
    case 'errorRate':
      data = runs.map(run => run.keyMetrics.errorRate);
      title = 'Error Rate Comparison';
      yAxisLabel = 'Error Rate (%)';
      break;
    case 'checksPassRate':
      data = runs.map(run => run.keyMetrics.checksPassRate);
      title = 'Checks Pass Rate Comparison';
      yAxisLabel = 'Pass Rate (%)';
      break;
    default:
      data = runs.map(run => run.keyMetrics.avgResponseTime);
      title = 'Metric Comparison';
      yAxisLabel = 'Value';
  }

  // Color bars based on performance (green for good, red for bad)
  const colors = data.map((value, index) => {
    if (index === 0) return 'rgba(201, 203, 207, 0.6)'; // First run is neutral

    const previousValue = data[index - 1];
    const isImprovement = metricName === 'checksPassRate' || metricName === 'throughput'
      ? value > previousValue
      : value < previousValue;

    return isImprovement
      ? 'rgba(75, 192, 192, 0.6)'
      : 'rgba(255, 99, 132, 0.6)';
  });

  const borderColors = colors.map(c => c.replace('0.6', '1'));

  return {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: yAxisLabel,
        data: data,
        backgroundColor: colors,
        borderColor: borderColors,
        borderWidth: 1
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        title: {
          display: true,
          text: title,
          font: { size: 16, weight: 'bold' }
        },
        legend: {
          display: false
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              const value = context.parsed.y;
              if (metricName.includes('ResponseTime')) {
                return value.toFixed(2) + 'ms';
              } else if (metricName === 'throughput') {
                return value.toFixed(2) + ' req/s';
              } else if (metricName.includes('Rate')) {
                return value.toFixed(2) + '%';
              }
              return value.toFixed(2);
            }
          }
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          title: {
            display: true,
            text: yAxisLabel
          }
        },
        x: {
          title: {
            display: true,
            text: 'Test Run'
          },
          ticks: {
            maxRotation: 45,
            minRotation: 45
          }
        }
      }
    }
  };
}

module.exports = {
  createCurrentVsBaselineConfig,
  createChecksComparisonConfig,
  createMultiRunComparisonConfig
};

// ES module exports (for k6 bundle)
export {
  createCurrentVsBaselineConfig,
  createChecksComparisonConfig,
  createMultiRunComparisonConfig
};
