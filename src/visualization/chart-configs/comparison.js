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

/**
 * Create URL Performance Comparison Chart
 */
function createUrlPerformanceComparisonConfig(processedData) {
  if (!processedData.urlMetrics || !processedData.urlMetrics.urls || processedData.urlMetrics.urls.length === 0) {
    return null;
  }

  const urls = processedData.urlMetrics.urls.slice(0, 10); // Top 10 URLs
  const labels = urls.map(url => url.name || url.url);

  return {
    type: 'bar',
    data: {
      labels,
      datasets: [
        {
          label: 'p95 Response Time (ms)',
          data: urls.map(url => url.responseTime?.p95 || 0),
          backgroundColor: 'rgba(54, 162, 235, 0.6)',
          borderColor: 'rgb(54, 162, 235)',
          borderWidth: 1,
          yAxisID: 'y'
        },
        {
          label: 'Error Rate (%)',
          data: urls.map(url => url.errors?.rate || 0),
          backgroundColor: 'rgba(255, 99, 132, 0.6)',
          borderColor: 'rgb(255, 99, 132)',
          borderWidth: 1,
          yAxisID: 'y1'
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: 'index',
        intersect: false,
      },
      plugins: {
        title: {
          display: true,
          text: 'URL Performance Comparison',
          font: { size: 16, weight: 'bold' }
        },
        legend: {
          display: true,
          position: 'top'
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              let label = context.dataset.label || '';
              if (label) {
                label += ': ';
              }
              label += context.parsed.y.toFixed(2);
              if (context.dataset.label.includes('Response')) {
                label += ' ms';
              } else if (context.dataset.label.includes('Rate')) {
                label += '%';
              }
              return label;
            }
          }
        }
      },
      scales: {
        y: {
          type: 'linear',
          display: true,
          position: 'left',
          title: {
            display: true,
            text: 'Response Time (ms)'
          }
        },
        y1: {
          type: 'linear',
          display: true,
          position: 'right',
          title: {
            display: true,
            text: 'Error Rate (%)'
          },
          grid: {
            drawOnChartArea: false,
          },
        },
        x: {
          ticks: {
            maxRotation: 45,
            minRotation: 45
          }
        }
      }
    }
  };
}

/**
 * Create URL Error Breakdown Chart
 */
function createUrlErrorBreakdownConfig(processedData) {
  if (!processedData.urlMetrics || !processedData.urlMetrics.urls) {
    return null;
  }

  const urlsWithErrors = processedData.urlMetrics.urls.filter(url =>
    (url.errors?.['4xx'] || 0) > 0 || (url.errors?.['5xx'] || 0) > 0
  ).slice(0, 10);

  if (urlsWithErrors.length === 0) {
    return null;
  }

  const labels = urlsWithErrors.map(url => url.name || url.url);

  return {
    type: 'bar',
    data: {
      labels,
      datasets: [
        {
          label: '4xx Errors',
          data: urlsWithErrors.map(url => url.errors?.['4xx'] || 0),
          backgroundColor: 'rgba(255, 206, 86, 0.6)',
          borderColor: 'rgb(255, 206, 86)',
          borderWidth: 1
        },
        {
          label: '5xx Errors',
          data: urlsWithErrors.map(url => url.errors?.['5xx'] || 0),
          backgroundColor: 'rgba(255, 99, 132, 0.6)',
          borderColor: 'rgb(255, 99, 132)',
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
          text: 'URL Error Breakdown (4xx vs 5xx)',
          font: { size: 16, weight: 'bold' }
        },
        legend: {
          display: true,
          position: 'top'
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              return context.dataset.label + ': ' + context.parsed.y + ' errors';
            }
          }
        }
      },
      scales: {
        x: {
          stacked: true,
          ticks: {
            maxRotation: 45,
            minRotation: 45
          }
        },
        y: {
          stacked: true,
          beginAtZero: true,
          title: {
            display: true,
            text: 'Error Count'
          }
        }
      }
    }
  };
}

/**
 * Create Threshold Breach Analysis Chart
 */
function createThresholdBreachAnalysisConfig(processedData) {
  if (!processedData.thresholds || processedData.thresholds.total === 0) {
    return null;
  }

  // Group thresholds by metric
  const metricGroups = {};
  processedData.thresholds.list.forEach(threshold => {
    const metric = threshold.baseMetric || threshold.metric;
    if (!metricGroups[metric]) {
      metricGroups[metric] = { passed: 0, failed: 0 };
    }
    if (threshold.passed) {
      metricGroups[metric].passed++;
    } else {
      metricGroups[metric].failed++;
    }
  });

  const labels = Object.keys(metricGroups);
  const passedData = labels.map(metric => metricGroups[metric].passed);
  const failedData = labels.map(metric => metricGroups[metric].failed);

  return {
    type: 'bar',
    data: {
      labels,
      datasets: [
        {
          label: 'Passed',
          data: passedData,
          backgroundColor: 'rgba(75, 192, 192, 0.6)',
          borderColor: 'rgb(75, 192, 192)',
          borderWidth: 1
        },
        {
          label: 'Failed',
          data: failedData,
          backgroundColor: 'rgba(255, 99, 132, 0.6)',
          borderColor: 'rgb(255, 99, 132)',
          borderWidth: 1
        }
      ]
    },
    options: {
      indexAxis: 'y', // Horizontal bar chart
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        title: {
          display: true,
          text: 'Threshold Pass/Fail Analysis by Metric',
          font: { size: 16, weight: 'bold' }
        },
        legend: {
          display: true,
          position: 'top'
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              return context.dataset.label + ': ' + context.parsed.x + ' thresholds';
            }
          }
        }
      },
      scales: {
        x: {
          stacked: true,
          beginAtZero: true,
          title: {
            display: true,
            text: 'Number of Thresholds'
          }
        },
        y: {
          stacked: true
        }
      }
    }
  };
}

/**
 * Create VU Correlation Chart
 */
function createVUCorrelationConfig(processedData) {
  if (!processedData.timeSeriesData || !processedData.timeSeriesData.timeSeries) {
    return null;
  }

  const timeSeries = processedData.timeSeriesData.timeSeries;

  if (!timeSeries || timeSeries.length === 0) {
    return null;
  }

  // Format labels (relative time in seconds)
  const labels = timeSeries.map((_, idx) => `${idx}s`);

  return {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: 'Active VUs',
          data: timeSeries.map(p => p.vus),
          borderColor: 'rgb(75, 192, 192)',
          backgroundColor: 'rgba(75, 192, 192, 0.1)',
          borderWidth: 2,
          yAxisID: 'y',
          tension: 0.4
        },
        {
          label: 'Request Rate (req/s)',
          data: timeSeries.map(p => p.requestRate),
          borderColor: 'rgb(255, 99, 132)',
          backgroundColor: 'rgba(255, 99, 132, 0.1)',
          borderWidth: 2,
          yAxisID: 'y1',
          tension: 0.4
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: 'index',
        intersect: false,
      },
      plugins: {
        title: {
          display: true,
          text: 'VU Count vs Request Rate Correlation',
          font: { size: 16, weight: 'bold' }
        },
        legend: {
          display: true,
          position: 'top'
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              let label = context.dataset.label || '';
              if (label) {
                label += ': ';
              }
              label += context.parsed.y.toFixed(2);
              if (context.dataset.label.includes('Request Rate')) {
                label += ' req/s';
              }
              return label;
            }
          }
        }
      },
      scales: {
        x: {
          title: {
            display: true,
            text: 'Time (seconds)'
          }
        },
        y: {
          type: 'linear',
          display: true,
          position: 'left',
          title: {
            display: true,
            text: 'Virtual Users'
          },
          beginAtZero: true
        },
        y1: {
          type: 'linear',
          display: true,
          position: 'right',
          title: {
            display: true,
            text: 'Request Rate (req/s)'
          },
          beginAtZero: true,
          grid: {
            drawOnChartArea: false,
          }
        }
      }
    }
  };
}

// module.exports = {
//   createCurrentVsBaselineConfig,
//   createChecksComparisonConfig,
//   createMultiRunComparisonConfig,
//   createUrlPerformanceComparisonConfig,
//   createUrlErrorBreakdownConfig,
//   createThresholdBreachAnalysisConfig,
//   createVUCorrelationConfig
// };

// ES module exports (for k6 bundle)
export {
  createCurrentVsBaselineConfig,
  createChecksComparisonConfig,
  createMultiRunComparisonConfig,
  createUrlPerformanceComparisonConfig,
  createUrlErrorBreakdownConfig,
  createThresholdBreachAnalysisConfig,
  createVUCorrelationConfig
};
