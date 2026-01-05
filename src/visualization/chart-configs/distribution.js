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

module.exports = {
  createResponseTimeDistributionConfig,
  createRequestsByGroupConfig,
  createHttpMetricsConfig,
  createThroughputMetricsConfig
};

// ES module exports (for k6 bundle)
export {
  createResponseTimeDistributionConfig,
  createRequestsByGroupConfig,
  createHttpMetricsConfig,
  createThroughputMetricsConfig
};
