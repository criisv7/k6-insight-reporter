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

  // Create a gauge showing overall performance
  const gradeValue = grade.charCodeAt(0) - 65; // A=0, B=1, C=2, D=3, F=5
  const score = 100 - (gradeValue * 20);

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
                const remaining = 100 - score;
                return [
                  'Grade: ' + grade,
                  'Score: ' + score + '/100',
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
 * Create VU utilization gauge
 */
function createVUUtilizationGaugeConfig(processedData) {
  const metrics = processedData.keyMetrics;
  const currentVUs = metrics.vus;
  const maxVUs = metrics.vusMax;

  if (maxVUs === 0) {
    return null;
  }

  const utilized = currentVUs;
  const available = maxVUs - currentVUs;

  return {
    type: 'doughnut',
    data: {
      labels: ['Utilized', 'Available'],
      datasets: [{
        data: [utilized, available],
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
          text: 'Virtual Users',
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
              return label + ': ' + value + ' VUs';
            }
          }
        },
        subtitle: {
          display: true,
          text: currentVUs + ' / ' + maxVUs + ' VUs',
          font: { size: 14 },
          padding: { top: 10 }
        }
      }
    }
  };
}

module.exports = {
  createChecksPassRateGaugeConfig,
  createOverallStatusGaugeConfig,
  createThresholdStatusGaugeConfig,
  createVUUtilizationGaugeConfig
};

// ES module exports (for k6 bundle)
export {
  createChecksPassRateGaugeConfig,
  createOverallStatusGaugeConfig,
  createThresholdStatusGaugeConfig,
  createVUUtilizationGaugeConfig
};
