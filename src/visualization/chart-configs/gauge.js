/**
 * Gauge Chart Configuration
 * For displaying pass/fail rates, health scores using doughnut charts
 */

/**
 * Create checks pass rate gauge (doughnut chart)
 */
function createChecksPassRateGaugeConfig(processedData) {
  const metrics = processedData.keyMetrics;
  const passed = metrics.checksPassed;
  const failed = metrics.checksFailed;
  const total = passed + failed;

  if (total === 0) {
    return null;
  }

  const passRate = metrics.checksPassRate;

  return {
    type: 'doughnut',
    data: {
      labels: ['Passed', 'Failed'],
      datasets: [{
        data: [passed, failed],
        backgroundColor: [
          'rgba(75, 192, 192, 0.8)',
          'rgba(255, 99, 132, 0.8)'
        ],
        borderColor: [
          'rgb(75, 192, 192)',
          'rgb(255, 99, 132)'
        ],
        borderWidth: 2
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        title: {
          display: true,
          text: 'Checks Pass Rate',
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
              const calculatedTotal = datasetValues.reduce((a, b) => a + b, 0);
              const percentage = ((value / calculatedTotal) * 100).toFixed(1);
              return label + ': ' + value + ' (' + percentage + '%)';
            }
          }
        },
        subtitle: {
          display: true,
          text: passRate.toFixed(1) + '% Pass Rate',
          font: { size: 14 },
          padding: { top: 10 }
        }
      }
    }
  };
}

/**
 * Create overall status gauge
 */
function createOverallStatusGaugeConfig(processedData) {
  const status = processedData.status;
  const grade = processedData.performanceGrade;
  const score = processedData.overallScore || 0;

  return {
    type: 'doughnut',
    data: {
      labels: ['Score', 'Remaining'],
      datasets: [{
        data: [score, 100 - score],
        backgroundColor: [
          score >= 90 ? 'rgba(75, 192, 192, 0.8)' :
          score >= 70 ? 'rgba(255, 206, 86, 0.8)' :
          score >= 50 ? 'rgba(255, 159, 64, 0.8)' :
          'rgba(255, 99, 132, 0.8)',
          'rgba(201, 203, 207, 0.3)'
        ],
        borderColor: [
          score >= 90 ? 'rgb(75, 192, 192)' :
          score >= 70 ? 'rgb(255, 206, 86)' :
          score >= 50 ? 'rgb(255, 159, 64)' :
          'rgb(255, 99, 132)',
          'rgb(201, 203, 207)'
        ],
        borderWidth: 2,
        circumference: 180,
        rotation: 270
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        title: {
          display: true,
          text: 'Overall Performance',
          font: { size: 16, weight: 'bold' }
        },
        legend: {
          display: false
        },
        tooltip: {
          enabled: true,
          callbacks: {
            label: function(context) {
              if (context.dataIndex === 0) {
                // Get score from chart data
                const scoreValue = context.chart.data.datasets[0].data[0];
                const remaining = 100 - scoreValue;
                // Get grade and status from subtitle text (stored in options)
                const subtitleText = context.chart.options.plugins.subtitle.text;
                return [
                  subtitleText,
                  'Score: ' + scoreValue + '/100',
                  'Remaining: ' + remaining + '/100'
                ];
              }
              return '';
            }
          }
        },
        subtitle: {
          display: true,
          text: 'Grade: ' + grade + ' | Score: ' + score + '/100 | Status: ' + status,
          font: { size: 14 },
          padding: { top: 10 }
        }
      },
      // Add center text for the score
      layout: {
        padding: 20
      }
    }
  };
}

/**
 * Create threshold status gauge
 */
function createThresholdStatusGaugeConfig(processedData) {
  const thresholds = processedData.thresholds;

  if (!thresholds || thresholds.total === 0) {
    return null;
  }

  const passed = thresholds.passed;
  const failed = thresholds.failed;
  const total = thresholds.total;

  return {
    type: 'doughnut',
    data: {
      labels: ['Passed', 'Failed'],
      datasets: [{
        data: [passed, failed],
        backgroundColor: [
          'rgba(75, 192, 192, 0.8)',
          'rgba(255, 99, 132, 0.8)'
        ],
        borderColor: [
          'rgb(75, 192, 192)',
          'rgb(255, 99, 132)'
        ],
        borderWidth: 2
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        title: {
          display: true,
          text: 'Thresholds Status',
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
        },
        subtitle: {
          display: true,
          text: total + ' Total Thresholds',
          font: { size: 14 },
          padding: { top: 10 }
        }
      }
    }
  };
}

/**
 * Create VU utilization gauge - shows peak VUs reached during test
 */
function createVUUtilizationGaugeConfig(processedData) {
  const metrics = processedData.keyMetrics;
  const maxVUs = metrics.vusMax;

  if (maxVUs === 0) {
    return null;
  }

  // Show peak VUs as a simple single-value gauge
  // Using 100 as a reference scale for visualization
  const peakVUs = maxVUs;
  const displayValue = Math.min(peakVUs, 100); // Cap at 100 for display
  const remaining = 100 - displayValue;

  return {
    type: 'doughnut',
    data: {
      labels: ['Peak VUs', 'Scale'],
      datasets: [{
        data: [displayValue, remaining],
        backgroundColor: [
          'rgba(153, 102, 255, 0.8)',
          'rgba(201, 203, 207, 0.3)'
        ],
        borderColor: [
          'rgb(153, 102, 255)',
          'rgb(201, 203, 207)'
        ],
        borderWidth: 2
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        title: {
          display: true,
          text: 'Peak Virtual Users',
          font: { size: 16, weight: 'bold' }
        },
        legend: {
          display: false
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              if (context.dataIndex === 0) {
                // Get peak VUs from subtitle text
                const subtitleText = context.chart.options.plugins.subtitle.text;
                return subtitleText;
              }
              return '';
            }
          }
        },
        subtitle: {
          display: true,
          text: peakVUs + ' VUs (Peak)',
          font: { size: 14 },
          padding: { top: 10 }
        }
      }
    }
  };
}

// module.exports = {
//   createChecksPassRateGaugeConfig,
//   createOverallStatusGaugeConfig,
//   createThresholdStatusGaugeConfig,
//   createVUUtilizationGaugeConfig
// };

// ES module exports (for k6 bundle)
export {
  createChecksPassRateGaugeConfig,
  createOverallStatusGaugeConfig,
  createThresholdStatusGaugeConfig,
  createVUUtilizationGaugeConfig
};
