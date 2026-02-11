/**
 * Time Series Chart Configuration
 * For displaying trends over multiple test runs or during a single test
 */

/**
 * Create request rate trend chart for single test run (real-time)
 * Shows request rate over the duration of the test
 */
function createRequestRateTrendConfig(timeSeriesData) {
  if (!timeSeriesData || !timeSeriesData.timeSeries || timeSeriesData.timeSeries.length === 0) {
    return null;
  }

  const data = timeSeriesData.timeSeries;
  const labels = data.map(d => d.time + 's');
  const requestRates = data.map(d => d.requestRate || 0);
  const vus = data.map(d => d.vus || 0);

  return {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: 'Request Rate (req/s)',
          data: requestRates,
          borderColor: 'rgb(54, 162, 235)',
          backgroundColor: 'rgba(54, 162, 235, 0.1)',
          borderWidth: 2,
          tension: 0.4,
          fill: true,
          yAxisID: 'y'
        },
        {
          label: 'Virtual Users',
          data: vus,
          borderColor: 'rgb(255, 159, 64)',
          backgroundColor: 'rgba(255, 159, 64, 0.1)',
          borderWidth: 2,
          tension: 0.4,
          fill: true,
          yAxisID: 'y1'
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: 'index',
        intersect: false
      },
      plugins: {
        title: {
          display: true,
          text: 'Request Rate Over Time',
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
              const value = context.parsed.y.toFixed(2);
              return label + ': ' + value;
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
          beginAtZero: true,
          title: {
            display: true,
            text: 'Request Rate (req/s)'
          }
        },
        y1: {
          type: 'linear',
          display: true,
          position: 'right',
          beginAtZero: true,
          title: {
            display: true,
            text: 'Virtual Users'
          },
          grid: {
            drawOnChartArea: false
          }
        }
      }
    }
  };
}

/**
 * Create time series chart config for response time trends
 */
function createResponseTimeTrendConfig(historicalData) {
  if (!historicalData || historicalData.length === 0) {
    return null;
  }

  const labels = historicalData.map(run => {
    const date = new Date(run.timestamp);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  });

  const avgData = historicalData.map(run => run.keyMetrics?.avgResponseTime || 0);
  const p90Data = historicalData.map(run => run.keyMetrics?.p90ResponseTime || 0);
  const p95Data = historicalData.map(run => run.keyMetrics?.p95ResponseTime || 0);
  const p99Data = historicalData.map(run => run.keyMetrics?.p99ResponseTime || 0);

  return {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: 'Average',
          data: avgData,
          borderColor: 'rgb(54, 162, 235)',
          backgroundColor: 'rgba(54, 162, 235, 0.1)',
          borderWidth: 2,
          tension: 0.4,
          fill: true
        },
        {
          label: 'p90',
          data: p90Data,
          borderColor: 'rgb(75, 192, 192)',
          backgroundColor: 'rgba(75, 192, 192, 0.1)',
          borderWidth: 2,
          tension: 0.4,
          fill: false
        },
        {
          label: 'p95',
          data: p95Data,
          borderColor: 'rgb(255, 206, 86)',
          backgroundColor: 'rgba(255, 206, 86, 0.1)',
          borderWidth: 2,
          tension: 0.4,
          fill: false
        },
        {
          label: 'p99',
          data: p99Data,
          borderColor: 'rgb(255, 99, 132)',
          backgroundColor: 'rgba(255, 99, 132, 0.1)',
          borderWidth: 2,
          tension: 0.4,
          fill: false
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: 'index',
        intersect: false
      },
      plugins: {
        title: {
          display: true,
          text: 'Response Time Trends',
          font: { size: 16, weight: 'bold' }
        },
        legend: {
          display: true,
          position: 'top'
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              return context.dataset.label + ': ' + context.parsed.y.toFixed(2) + 'ms';
            }
          }
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          title: {
            display: true,
            text: 'Response Time (ms)'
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
 * Create time series chart for throughput trends
 */
function createThroughputTrendConfig(historicalData) {
  if (!historicalData || historicalData.length === 0) {
    return null;
  }

  const labels = historicalData.map(run => {
    const date = new Date(run.timestamp);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  });

  const requestRateData = historicalData.map(run => run.keyMetrics?.requestRate || 0);
  const totalRequestsData = historicalData.map(run => run.keyMetrics?.totalRequests || 0);

  return {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: 'Request Rate (req/s)',
          data: requestRateData,
          borderColor: 'rgb(75, 192, 192)',
          backgroundColor: 'rgba(75, 192, 192, 0.1)',
          borderWidth: 2,
          tension: 0.4,
          yAxisID: 'y',
          fill: true
        },
        {
          label: 'Total Requests',
          data: totalRequestsData,
          borderColor: 'rgb(153, 102, 255)',
          backgroundColor: 'rgba(153, 102, 255, 0.1)',
          borderWidth: 2,
          tension: 0.4,
          yAxisID: 'y1',
          fill: false
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: 'index',
        intersect: false
      },
      plugins: {
        title: {
          display: true,
          text: 'Throughput Trends',
          font: { size: 16, weight: 'bold' }
        },
        legend: {
          display: true,
          position: 'top'
        }
      },
      scales: {
        y: {
          type: 'linear',
          display: true,
          position: 'left',
          title: {
            display: true,
            text: 'Request Rate (req/s)'
          }
        },
        y1: {
          type: 'linear',
          display: true,
          position: 'right',
          title: {
            display: true,
            text: 'Total Requests'
          },
          grid: {
            drawOnChartArea: false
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
 * Create time series chart for error rate trends
 */
function createErrorRateTrendConfig(historicalData) {
  if (!historicalData || historicalData.length === 0) {
    return null;
  }

  const labels = historicalData.map(run => {
    const date = new Date(run.timestamp);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  });

  const errorRateData = historicalData.map(run => run.keyMetrics?.errorRate || 0);
  const checksPassRateData = historicalData.map(run => run.keyMetrics?.checksPassRate || 0);

  return {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: 'Error Rate (%)',
          data: errorRateData,
          borderColor: 'rgb(255, 99, 132)',
          backgroundColor: 'rgba(255, 99, 132, 0.1)',
          borderWidth: 2,
          tension: 0.4,
          yAxisID: 'y',
          fill: true
        },
        {
          label: 'Checks Pass Rate (%)',
          data: checksPassRateData,
          borderColor: 'rgb(75, 192, 192)',
          backgroundColor: 'rgba(75, 192, 192, 0.1)',
          borderWidth: 2,
          tension: 0.4,
          yAxisID: 'y1',
          fill: false
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: 'index',
        intersect: false
      },
      plugins: {
        title: {
          display: true,
          text: 'Error Rate & Checks Pass Rate Trends',
          font: { size: 16, weight: 'bold' }
        },
        legend: {
          display: true,
          position: 'top'
        }
      },
      scales: {
        y: {
          type: 'linear',
          display: true,
          position: 'left',
          beginAtZero: true,
          title: {
            display: true,
            text: 'Error Rate (%)'
          }
        },
        y1: {
          type: 'linear',
          display: true,
          position: 'right',
          beginAtZero: true,
          max: 100,
          title: {
            display: true,
            text: 'Checks Pass Rate (%)'
          },
          grid: {
            drawOnChartArea: false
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

// CommonJS exports (for backward compatibility)
// module.exports = {
//   createRequestRateTrendConfig,
//   createResponseTimeTrendConfig,
//   createThroughputTrendConfig,
//   createErrorRateTrendConfig
// };

// ES module exports (for k6 bundle)
export {
  createRequestRateTrendConfig,
  createResponseTimeTrendConfig,
  createThroughputTrendConfig,
  createErrorRateTrendConfig
};
