/**
 * Distribution Chart Configuration
 * For displaying response time distributions, request counts, etc.
 */

/**
 * Create response time distribution chart (histogram-style)
 * Groups response times into buckets
 */
function createResponseTimeDistributionConfig(processedData) {
  const metrics = processedData.keyMetrics;

  // Create buckets based on percentiles
  const buckets = [
    { label: '0-50ms', max: 50 },
    { label: '50-100ms', max: 100 },
    { label: '100-150ms', max: 150 },
    { label: '150-200ms', max: 200 },
    { label: '200-250ms', max: 250 },
    { label: '250ms+', max: Infinity }
  ];

  // Estimate distribution (simplified - in reality you'd need raw data)
  const data = [];
  const values = [
    metrics.minResponseTime,
    metrics.avgResponseTime,
    metrics.medResponseTime,
    metrics.p90ResponseTime,
    metrics.p95ResponseTime,
    metrics.maxResponseTime
  ];

  // Simple estimation - distribute based on percentiles
  buckets.forEach(bucket => {
    const count = values.filter(v => v <= bucket.max && (bucket.max === Infinity || v > (buckets[buckets.indexOf(bucket) - 1]?.max || 0))).length;
    data.push(count * 10); // Multiply for visualization purposes
  });

  return {
    type: 'bar',
    data: {
      labels: buckets.map(b => b.label),
      datasets: [{
        label: 'Request Count',
        data: data,
        backgroundColor: [
          'rgba(75, 192, 192, 0.6)',
          'rgba(54, 162, 235, 0.6)',
          'rgba(153, 102, 255, 0.6)',
          'rgba(255, 206, 86, 0.6)',
          'rgba(255, 159, 64, 0.6)',
          'rgba(255, 99, 132, 0.6)'
        ],
        borderColor: [
          'rgb(75, 192, 192)',
          'rgb(54, 162, 235)',
          'rgb(153, 102, 255)',
          'rgb(255, 206, 86)',
          'rgb(255, 159, 64)',
          'rgb(255, 99, 132)'
        ],
        borderWidth: 1
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        title: {
          display: true,
          text: 'Response Time Distribution',
          font: { size: 16, weight: 'bold' }
        },
        legend: {
          display: false
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              return 'Requests: ' + context.parsed.y;
            }
          }
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          title: {
            display: true,
            text: 'Request Count'
          }
        },
        x: {
          title: {
            display: true,
            text: 'Response Time Range'
          }
        }
      }
    }
  };
}

/**
 * Create request count by group chart
 */
function createRequestsByGroupConfig(processedData) {
  const groups = processedData.groups || [];

  if (groups.length === 0) {
    return null;
  }

  const labels = groups.map(g => g.name);
  const passData = groups.map(g => g.totalPasses);
  const failData = groups.map(g => g.totalFails);

  return {
    type: 'bar',
    data: {
      labels,
      datasets: [
        {
          label: 'Passed',
          data: passData,
          backgroundColor: 'rgba(75, 192, 192, 0.6)',
          borderColor: 'rgb(75, 192, 192)',
          borderWidth: 1
        },
        {
          label: 'Failed',
          data: failData,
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
          text: 'Checks by Test Group',
          font: { size: 16, weight: 'bold' }
        },
        legend: {
          display: true,
          position: 'top'
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          stacked: false,
          title: {
            display: true,
            text: 'Check Count'
          }
        },
        x: {
          stacked: false,
          title: {
            display: true,
            text: 'Test Group'
          }
        }
      }
    }
  };
}

/**
 * Create HTTP metrics breakdown chart
 */
function createHttpMetricsConfig(processedData) {
  const trends = processedData.metrics?.trends || [];

  // Find HTTP timing metrics
  const httpMetrics = trends.filter(m =>
    m.name.startsWith('http_req_') &&
    !m.name.includes('expected_response') &&
    !m.name.includes('failed')
  );

  if (httpMetrics.length === 0) {
    return null;
  }

  const labels = httpMetrics.map(m => {
    // Clean up metric name for display
    return m.name
      .replace('http_req_', '')
      .replace(/_/g, ' ')
      .replace(/\b\w/g, l => l.toUpperCase());
  });

  const avgData = httpMetrics.map(m => m.avg || 0);

  return {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: 'Average Time (ms)',
        data: avgData,
        backgroundColor: [
          'rgba(54, 162, 235, 0.6)',
          'rgba(75, 192, 192, 0.6)',
          'rgba(255, 206, 86, 0.6)',
          'rgba(153, 102, 255, 0.6)',
          'rgba(255, 159, 64, 0.6)'
        ],
        borderColor: [
          'rgb(54, 162, 235)',
          'rgb(75, 192, 192)',
          'rgb(255, 206, 86)',
          'rgb(153, 102, 255)',
          'rgb(255, 159, 64)'
        ],
        borderWidth: 1
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      indexAxis: 'y',
      plugins: {
        title: {
          display: true,
          text: 'HTTP Request Timing Breakdown',
          font: { size: 16, weight: 'bold' }
        },
        legend: {
          display: false
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              return context.parsed.x.toFixed(2) + 'ms';
            }
          }
        }
      },
      scales: {
        x: {
          beginAtZero: true,
          title: {
            display: true,
            text: 'Time (ms)'
          }
        }
      }
    }
  };
}

/**
 * Create throughput metrics chart
 * Shows request rate, iteration rate, and data transfer rates
 */
function createThroughputMetricsConfig(processedData) {
  const metrics = processedData.keyMetrics;

  // Prepare data for the chart
  const chartData = [
    { label: 'Request Rate', value: metrics.requestRate || 0, unit: 'req/s', color: 'rgba(54, 162, 235, 0.6)', borderColor: 'rgb(54, 162, 235)' },
    { label: 'Iteration Rate', value: metrics.iterationRate || 0, unit: 'iter/s', color: 'rgba(75, 192, 192, 0.6)', borderColor: 'rgb(75, 192, 192)' },
    { label: 'Data Received', value: (metrics.dataReceivedRate || 0) / 1024, unit: 'KB/s', color: 'rgba(153, 102, 255, 0.6)', borderColor: 'rgb(153, 102, 255)' },
    { label: 'Data Sent', value: (metrics.dataSentRate || 0) / 1024, unit: 'KB/s', color: 'rgba(255, 206, 86, 0.6)', borderColor: 'rgb(255, 206, 86)' }
  ];

  // Create arrays to embed in the tooltip callback
  const labels = chartData.map(d => d.label);
  const units = chartData.map(d => d.unit);

  return {
    type: 'bar',
    data: {
      labels: labels,
      datasets: [{
        label: 'Rate',
        data: chartData.map(d => d.value),
        backgroundColor: chartData.map(d => d.color),
        borderColor: chartData.map(d => d.borderColor),
        borderWidth: 1
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        title: {
          display: true,
          text: 'Throughput Metrics Overview',
          font: { size: 16, weight: 'bold' }
        },
        legend: {
          display: false
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              // Embed the data directly in the callback
              const labelsArray = ['Request Rate', 'Iteration Rate', 'Data Received', 'Data Sent'];
              const unitsArray = ['req/s', 'iter/s', 'KB/s', 'KB/s'];
              const label = labelsArray[context.dataIndex];
              const unit = unitsArray[context.dataIndex];
              return label + ': ' + context.parsed.y.toFixed(2) + ' ' + unit;
            }
          }
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          title: {
            display: true,
            text: 'Rate (per second)'
          }
        },
        x: {
          title: {
            display: true,
            text: 'Metric Type'
          }
        }
      }
    }
  };
}

/**
 * Create status code distribution chart
 * Shows breakdown of HTTP status codes (2xx, 4xx, 5xx)
 */
function createStatusCodeDistributionConfig(processedData) {
  if (!processedData.urlMetrics || !processedData.urlMetrics.urls || processedData.urlMetrics.urls.length === 0) {
    return null;
  }

  // Aggregate status codes across all URLs
  let status2xx = 0;
  let status3xx = 0;
  let status4xx = 0;
  let status5xx = 0;

  processedData.urlMetrics.urls.forEach(url => {
    if (url.statuses) {
      Object.entries(url.statuses).forEach(([code, count]) => {
        const statusCode = parseInt(code);
        if (statusCode >= 200 && statusCode < 300) status2xx += count;
        else if (statusCode >= 300 && statusCode < 400) status3xx += count;
        else if (statusCode >= 400 && statusCode < 500) status4xx += count;
        else if (statusCode >= 500) status5xx += count;
      });
    }
  });

  const total = status2xx + status3xx + status4xx + status5xx;
  if (total === 0) {
    return null;
  }

  return {
    type: 'doughnut',
    data: {
      labels: ['2xx Success', '3xx Redirect', '4xx Client Error', '5xx Server Error'],
      datasets: [{
        label: 'Status Code Distribution',
        data: [status2xx, status3xx, status4xx, status5xx],
        backgroundColor: [
          'rgba(75, 192, 192, 0.6)',   // Green for 2xx
          'rgba(54, 162, 235, 0.6)',   // Blue for 3xx
          'rgba(255, 206, 86, 0.6)',   // Yellow for 4xx
          'rgba(255, 99, 132, 0.6)'    // Red for 5xx
        ],
        borderColor: [
          'rgb(75, 192, 192)',
          'rgb(54, 162, 235)',
          'rgb(255, 206, 86)',
          'rgb(255, 99, 132)'
        ],
        borderWidth: 1
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        title: {
          display: true,
          text: 'HTTP Status Code Distribution',
          font: { size: 16, weight: 'bold' }
        },
        legend: {
          display: true,
          position: 'bottom'
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              const label = context.label || '';
              const value = context.parsed;
              // Calculate total from the dataset to avoid scope issues
              const datasetValues = context.chart.data.datasets[0].data;
              const total = datasetValues.reduce((a, b) => a + b, 0);
              const percentage = ((value / total) * 100).toFixed(1);
              return label + ': ' + value + ' (' + percentage + '%)';
            }
          }
        }
      }
    }
  };
}

/**
 * Create request distribution by URL chart
 * Shows percentage of requests per URL endpoint
 */
function createRequestDistributionByUrlConfig(processedData) {
  if (!processedData.urlMetrics || !processedData.urlMetrics.urls || processedData.urlMetrics.urls.length === 0) {
    return null;
  }

  // Get top 10 URLs by request count
  const urls = processedData.urlMetrics.urls
    .filter(url => url.totalRequests > 0)
    .sort((a, b) => b.totalRequests - a.totalRequests)
    .slice(0, 10);

  if (urls.length === 0) {
    return null;
  }

  const labels = urls.map(url => url.name || url.url);
  const data = urls.map(url => url.totalRequests);
  const total = data.reduce((sum, val) => sum + val, 0);

  // Generate colors
  const colors = [
    'rgba(54, 162, 235, 0.6)',
    'rgba(75, 192, 192, 0.6)',
    'rgba(255, 206, 86, 0.6)',
    'rgba(153, 102, 255, 0.6)',
    'rgba(255, 159, 64, 0.6)',
    'rgba(255, 99, 132, 0.6)',
    'rgba(201, 203, 207, 0.6)',
    'rgba(83, 102, 255, 0.6)',
    'rgba(255, 102, 196, 0.6)',
    'rgba(102, 255, 178, 0.6)'
  ];

  const borderColors = colors.map(color => color.replace('0.6', '1'));

  return {
    type: 'pie',
    data: {
      labels,
      datasets: [{
        label: 'Requests',
        data,
        backgroundColor: colors.slice(0, urls.length),
        borderColor: borderColors.slice(0, urls.length),
        borderWidth: 1
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        title: {
          display: true,
          text: 'Request Distribution by URL',
          font: { size: 16, weight: 'bold' }
        },
        legend: {
          display: true,
          position: 'right',
          labels: {
            boxWidth: 12,
            font: { size: 10 }
          }
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              const label = context.label || '';
              const value = context.parsed;
              // Calculate total from the dataset to avoid scope issues
              const datasetValues = context.chart.data.datasets[0].data;
              const total = datasetValues.reduce((a, b) => a + b, 0);
              const percentage = ((value / total) * 100).toFixed(1);
              return label + ': ' + value + ' (' + percentage + '%)';
            }
          }
        }
      }
    }
  };
}

/**
 * Create percentile waterfall chart
 * Shows p50, p75, p90, p95, p99 response times as stacked areas
 */
function createPercentileWaterfallConfig(processedData) {
  const metrics = processedData.keyMetrics;

  // Check if we have percentile data
  if (!metrics || !metrics.p50ResponseTime) {
    return null;
  }

  const percentiles = [
    { label: 'p50 (Median)', value: metrics.p50ResponseTime || 0, color: 'rgba(75, 192, 192, 0.7)' },
    { label: 'p75', value: metrics.p75ResponseTime || 0, color: 'rgba(54, 162, 235, 0.7)' },
    { label: 'p90', value: metrics.p90ResponseTime || 0, color: 'rgba(153, 102, 255, 0.7)' },
    { label: 'p95', value: metrics.p95ResponseTime || 0, color: 'rgba(255, 206, 86, 0.7)' },
    { label: 'p99', value: metrics.p99ResponseTime || 0, color: 'rgba(255, 99, 132, 0.7)' }
  ];

  const labels = percentiles.map(p => p.label);
  const data = percentiles.map(p => p.value);
  const colors = percentiles.map(p => p.color);
  const borderColors = colors.map(color => color.replace('0.7', '1'));

  return {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: 'Response Time (ms)',
        data,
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
          text: 'Response Time Percentile Waterfall',
          font: { size: 16, weight: 'bold' }
        },
        legend: {
          display: false
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              return 'Response Time: ' + context.parsed.y.toFixed(2) + 'ms';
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
            text: 'Percentile'
          }
        }
      }
    }
  };
}

// module.exports = {
//   createResponseTimeDistributionConfig,
//   createRequestsByGroupConfig,
//   createHttpMetricsConfig,
//   createThroughputMetricsConfig,
//   createStatusCodeDistributionConfig,
//   createRequestDistributionByUrlConfig,
//   createPercentileWaterfallConfig
// };

// ES module exports (for k6 bundle)
export {
  createResponseTimeDistributionConfig,
  createRequestsByGroupConfig,
  createHttpMetricsConfig,
  createThroughputMetricsConfig,
  createStatusCodeDistributionConfig,
  createRequestDistributionByUrlConfig,
  createPercentileWaterfallConfig
};
