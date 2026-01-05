/* k6-reporter v1.0.0 - k6-compatible bundle */
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __esm = (fn, res) => function __init() {
  return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/visualization/chart-configs/time-series.js
var time_series_exports = {};
__export(time_series_exports, {
  createErrorRateTrendConfig: () => createErrorRateTrendConfig,
  createRequestRateTrendConfig: () => createRequestRateTrendConfig,
  createResponseTimeTrendConfig: () => createResponseTimeTrendConfig,
  createThroughputTrendConfig: () => createThroughputTrendConfig
});
function createRequestRateTrendConfig(timeSeriesData) {
  if (!timeSeriesData || !timeSeriesData.timeSeries || timeSeriesData.timeSeries.length === 0) {
    return null;
  }
  const data = timeSeriesData.timeSeries;
  const labels = data.map((d) => d.time + "s");
  const requestRates = data.map((d) => d.requestRate || 0);
  const vus = data.map((d) => d.vus || 0);
  return {
    type: "line",
    data: {
      labels,
      datasets: [
        {
          label: "Request Rate (req/s)",
          data: requestRates,
          borderColor: "rgb(54, 162, 235)",
          backgroundColor: "rgba(54, 162, 235, 0.1)",
          borderWidth: 2,
          tension: 0.4,
          fill: true,
          yAxisID: "y"
        },
        {
          label: "Virtual Users",
          data: vus,
          borderColor: "rgb(255, 159, 64)",
          backgroundColor: "rgba(255, 159, 64, 0.1)",
          borderWidth: 2,
          tension: 0.4,
          fill: true,
          yAxisID: "y1"
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: "index",
        intersect: false
      },
      plugins: {
        title: {
          display: true,
          text: "Request Rate Over Time",
          font: { size: 16, weight: "bold" }
        },
        legend: {
          display: true,
          position: "top"
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              const label = context.dataset.label || "";
              const value = context.parsed.y.toFixed(2);
              return label + ": " + value;
            }
          }
        }
      },
      scales: {
        x: {
          title: {
            display: true,
            text: "Time (seconds)"
          }
        },
        y: {
          type: "linear",
          display: true,
          position: "left",
          beginAtZero: true,
          title: {
            display: true,
            text: "Request Rate (req/s)"
          }
        },
        y1: {
          type: "linear",
          display: true,
          position: "right",
          beginAtZero: true,
          title: {
            display: true,
            text: "Virtual Users"
          },
          grid: {
            drawOnChartArea: false
          }
        }
      }
    }
  };
}
function createResponseTimeTrendConfig(historicalData) {
  if (!historicalData || historicalData.length === 0) {
    return null;
  }
  const labels = historicalData.map((run) => {
    const date = new Date(run.timestamp);
    return date.toLocaleDateString() + " " + date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  });
  const avgData = historicalData.map((run) => run.keyMetrics?.avgResponseTime || 0);
  const p90Data = historicalData.map((run) => run.keyMetrics?.p90ResponseTime || 0);
  const p95Data = historicalData.map((run) => run.keyMetrics?.p95ResponseTime || 0);
  const p99Data = historicalData.map((run) => run.keyMetrics?.p99ResponseTime || 0);
  return {
    type: "line",
    data: {
      labels,
      datasets: [
        {
          label: "Average",
          data: avgData,
          borderColor: "rgb(54, 162, 235)",
          backgroundColor: "rgba(54, 162, 235, 0.1)",
          borderWidth: 2,
          tension: 0.4,
          fill: true
        },
        {
          label: "p90",
          data: p90Data,
          borderColor: "rgb(75, 192, 192)",
          backgroundColor: "rgba(75, 192, 192, 0.1)",
          borderWidth: 2,
          tension: 0.4,
          fill: false
        },
        {
          label: "p95",
          data: p95Data,
          borderColor: "rgb(255, 206, 86)",
          backgroundColor: "rgba(255, 206, 86, 0.1)",
          borderWidth: 2,
          tension: 0.4,
          fill: false
        },
        {
          label: "p99",
          data: p99Data,
          borderColor: "rgb(255, 99, 132)",
          backgroundColor: "rgba(255, 99, 132, 0.1)",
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
        mode: "index",
        intersect: false
      },
      plugins: {
        title: {
          display: true,
          text: "Response Time Trends",
          font: { size: 16, weight: "bold" }
        },
        legend: {
          display: true,
          position: "top"
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              return context.dataset.label + ": " + context.parsed.y.toFixed(2) + "ms";
            }
          }
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          title: {
            display: true,
            text: "Response Time (ms)"
          }
        },
        x: {
          title: {
            display: true,
            text: "Test Run"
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
function createThroughputTrendConfig(historicalData) {
  if (!historicalData || historicalData.length === 0) {
    return null;
  }
  const labels = historicalData.map((run) => {
    const date = new Date(run.timestamp);
    return date.toLocaleDateString() + " " + date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  });
  const requestRateData = historicalData.map((run) => run.keyMetrics?.requestRate || 0);
  const totalRequestsData = historicalData.map((run) => run.keyMetrics?.totalRequests || 0);
  return {
    type: "line",
    data: {
      labels,
      datasets: [
        {
          label: "Request Rate (req/s)",
          data: requestRateData,
          borderColor: "rgb(75, 192, 192)",
          backgroundColor: "rgba(75, 192, 192, 0.1)",
          borderWidth: 2,
          tension: 0.4,
          yAxisID: "y",
          fill: true
        },
        {
          label: "Total Requests",
          data: totalRequestsData,
          borderColor: "rgb(153, 102, 255)",
          backgroundColor: "rgba(153, 102, 255, 0.1)",
          borderWidth: 2,
          tension: 0.4,
          yAxisID: "y1",
          fill: false
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: "index",
        intersect: false
      },
      plugins: {
        title: {
          display: true,
          text: "Throughput Trends",
          font: { size: 16, weight: "bold" }
        },
        legend: {
          display: true,
          position: "top"
        }
      },
      scales: {
        y: {
          type: "linear",
          display: true,
          position: "left",
          title: {
            display: true,
            text: "Request Rate (req/s)"
          }
        },
        y1: {
          type: "linear",
          display: true,
          position: "right",
          title: {
            display: true,
            text: "Total Requests"
          },
          grid: {
            drawOnChartArea: false
          }
        },
        x: {
          title: {
            display: true,
            text: "Test Run"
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
function createErrorRateTrendConfig(historicalData) {
  if (!historicalData || historicalData.length === 0) {
    return null;
  }
  const labels = historicalData.map((run) => {
    const date = new Date(run.timestamp);
    return date.toLocaleDateString() + " " + date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  });
  const errorRateData = historicalData.map((run) => run.keyMetrics?.errorRate || 0);
  const checksPassRateData = historicalData.map((run) => run.keyMetrics?.checksPassRate || 0);
  return {
    type: "line",
    data: {
      labels,
      datasets: [
        {
          label: "Error Rate (%)",
          data: errorRateData,
          borderColor: "rgb(255, 99, 132)",
          backgroundColor: "rgba(255, 99, 132, 0.1)",
          borderWidth: 2,
          tension: 0.4,
          yAxisID: "y",
          fill: true
        },
        {
          label: "Checks Pass Rate (%)",
          data: checksPassRateData,
          borderColor: "rgb(75, 192, 192)",
          backgroundColor: "rgba(75, 192, 192, 0.1)",
          borderWidth: 2,
          tension: 0.4,
          yAxisID: "y1",
          fill: false
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: "index",
        intersect: false
      },
      plugins: {
        title: {
          display: true,
          text: "Error Rate & Checks Pass Rate Trends",
          font: { size: 16, weight: "bold" }
        },
        legend: {
          display: true,
          position: "top"
        }
      },
      scales: {
        y: {
          type: "linear",
          display: true,
          position: "left",
          beginAtZero: true,
          title: {
            display: true,
            text: "Error Rate (%)"
          }
        },
        y1: {
          type: "linear",
          display: true,
          position: "right",
          beginAtZero: true,
          max: 100,
          title: {
            display: true,
            text: "Checks Pass Rate (%)"
          },
          grid: {
            drawOnChartArea: false
          }
        },
        x: {
          title: {
            display: true,
            text: "Test Run"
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
var init_time_series = __esm({
  "src/visualization/chart-configs/time-series.js"() {
    /* module.exports = {
      createRequestRateTrendConfig,
      createResponseTimeTrendConfig,
      createThroughputTrendConfig,
      createErrorRateTrendConfig
    }; */
  }
});

// src/visualization/chart-configs/distribution.js
var distribution_exports = {};
__export(distribution_exports, {
  createHttpMetricsConfig: () => createHttpMetricsConfig,
  createRequestsByGroupConfig: () => createRequestsByGroupConfig,
  createResponseTimeDistributionConfig: () => createResponseTimeDistributionConfig,
  createThroughputMetricsConfig: () => createThroughputMetricsConfig
});
function createResponseTimeDistributionConfig(processedData) {
  const metrics = processedData.keyMetrics;
  const buckets = [
    { label: "0-50ms", max: 50 },
    { label: "50-100ms", max: 100 },
    { label: "100-150ms", max: 150 },
    { label: "150-200ms", max: 200 },
    { label: "200-250ms", max: 250 },
    { label: "250ms+", max: Infinity }
  ];
  const data = [];
  const values = [
    metrics.minResponseTime,
    metrics.avgResponseTime,
    metrics.medResponseTime,
    metrics.p90ResponseTime,
    metrics.p95ResponseTime,
    metrics.maxResponseTime
  ];
  buckets.forEach((bucket) => {
    const count = values.filter((v) => v <= bucket.max && (bucket.max === Infinity || v > (buckets[buckets.indexOf(bucket) - 1]?.max || 0))).length;
    data.push(count * 10);
  });
  return {
    type: "bar",
    data: {
      labels: buckets.map((b) => b.label),
      datasets: [{
        label: "Request Count",
        data,
        backgroundColor: [
          "rgba(75, 192, 192, 0.6)",
          "rgba(54, 162, 235, 0.6)",
          "rgba(153, 102, 255, 0.6)",
          "rgba(255, 206, 86, 0.6)",
          "rgba(255, 159, 64, 0.6)",
          "rgba(255, 99, 132, 0.6)"
        ],
        borderColor: [
          "rgb(75, 192, 192)",
          "rgb(54, 162, 235)",
          "rgb(153, 102, 255)",
          "rgb(255, 206, 86)",
          "rgb(255, 159, 64)",
          "rgb(255, 99, 132)"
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
          text: "Response Time Distribution",
          font: { size: 16, weight: "bold" }
        },
        legend: {
          display: false
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              return "Requests: " + context.parsed.y;
            }
          }
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          title: {
            display: true,
            text: "Request Count"
          }
        },
        x: {
          title: {
            display: true,
            text: "Response Time Range"
          }
        }
      }
    }
  };
}
function createRequestsByGroupConfig(processedData) {
  const groups = processedData.groups || [];
  if (groups.length === 0) {
    return null;
  }
  const labels = groups.map((g) => g.name);
  const passData = groups.map((g) => g.totalPasses);
  const failData = groups.map((g) => g.totalFails);
  return {
    type: "bar",
    data: {
      labels,
      datasets: [
        {
          label: "Passed",
          data: passData,
          backgroundColor: "rgba(75, 192, 192, 0.6)",
          borderColor: "rgb(75, 192, 192)",
          borderWidth: 1
        },
        {
          label: "Failed",
          data: failData,
          backgroundColor: "rgba(255, 99, 132, 0.6)",
          borderColor: "rgb(255, 99, 132)",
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
          text: "Checks by Test Group",
          font: { size: 16, weight: "bold" }
        },
        legend: {
          display: true,
          position: "top"
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          stacked: false,
          title: {
            display: true,
            text: "Check Count"
          }
        },
        x: {
          stacked: false,
          title: {
            display: true,
            text: "Test Group"
          }
        }
      }
    }
  };
}
function createHttpMetricsConfig(processedData) {
  const trends = processedData.metrics?.trends || [];
  const httpMetrics = trends.filter(
    (m) => m.name.startsWith("http_req_") && !m.name.includes("expected_response") && !m.name.includes("failed")
  );
  if (httpMetrics.length === 0) {
    return null;
  }
  const labels = httpMetrics.map((m) => {
    return m.name.replace("http_req_", "").replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase());
  });
  const avgData = httpMetrics.map((m) => m.avg || 0);
  return {
    type: "bar",
    data: {
      labels,
      datasets: [{
        label: "Average Time (ms)",
        data: avgData,
        backgroundColor: [
          "rgba(54, 162, 235, 0.6)",
          "rgba(75, 192, 192, 0.6)",
          "rgba(255, 206, 86, 0.6)",
          "rgba(153, 102, 255, 0.6)",
          "rgba(255, 159, 64, 0.6)"
        ],
        borderColor: [
          "rgb(54, 162, 235)",
          "rgb(75, 192, 192)",
          "rgb(255, 206, 86)",
          "rgb(153, 102, 255)",
          "rgb(255, 159, 64)"
        ],
        borderWidth: 1
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      indexAxis: "y",
      plugins: {
        title: {
          display: true,
          text: "HTTP Request Timing Breakdown",
          font: { size: 16, weight: "bold" }
        },
        legend: {
          display: false
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              return context.parsed.x.toFixed(2) + "ms";
            }
          }
        }
      },
      scales: {
        x: {
          beginAtZero: true,
          title: {
            display: true,
            text: "Time (ms)"
          }
        }
      }
    }
  };
}
function createThroughputMetricsConfig(processedData) {
  const metrics = processedData.keyMetrics;
  const chartData = [
    { label: "Request Rate", value: metrics.requestRate || 0, unit: "req/s", color: "rgba(54, 162, 235, 0.6)", borderColor: "rgb(54, 162, 235)" },
    { label: "Iteration Rate", value: metrics.iterationRate || 0, unit: "iter/s", color: "rgba(75, 192, 192, 0.6)", borderColor: "rgb(75, 192, 192)" },
    { label: "Data Received", value: (metrics.dataReceivedRate || 0) / 1024, unit: "KB/s", color: "rgba(153, 102, 255, 0.6)", borderColor: "rgb(153, 102, 255)" },
    { label: "Data Sent", value: (metrics.dataSentRate || 0) / 1024, unit: "KB/s", color: "rgba(255, 206, 86, 0.6)", borderColor: "rgb(255, 206, 86)" }
  ];
  const labels = chartData.map((d) => d.label);
  const units = chartData.map((d) => d.unit);
  return {
    type: "bar",
    data: {
      labels,
      datasets: [{
        label: "Rate",
        data: chartData.map((d) => d.value),
        backgroundColor: chartData.map((d) => d.color),
        borderColor: chartData.map((d) => d.borderColor),
        borderWidth: 1
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        title: {
          display: true,
          text: "Throughput Metrics Overview",
          font: { size: 16, weight: "bold" }
        },
        legend: {
          display: false
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              const labelsArray = ["Request Rate", "Iteration Rate", "Data Received", "Data Sent"];
              const unitsArray = ["req/s", "iter/s", "KB/s", "KB/s"];
              const label = labelsArray[context.dataIndex];
              const unit = unitsArray[context.dataIndex];
              return label + ": " + context.parsed.y.toFixed(2) + " " + unit;
            }
          }
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          title: {
            display: true,
            text: "Rate (per second)"
          }
        },
        x: {
          title: {
            display: true,
            text: "Metric Type"
          }
        }
      }
    }
  };
}
var init_distribution = __esm({
  "src/visualization/chart-configs/distribution.js"() {
    /* module.exports = {
      createResponseTimeDistributionConfig,
      createRequestsByGroupConfig,
      createHttpMetricsConfig,
      createThroughputMetricsConfig
    }; */
  }
});

// src/visualization/chart-configs/comparison.js
var comparison_exports = {};
__export(comparison_exports, {
  createChecksComparisonConfig: () => createChecksComparisonConfig,
  createCurrentVsBaselineConfig: () => createCurrentVsBaselineConfig,
  createMultiRunComparisonConfig: () => createMultiRunComparisonConfig
});
function createCurrentVsBaselineConfig(currentRun, baselineRun) {
  if (!baselineRun) {
    return null;
  }
  const current = currentRun.keyMetrics;
  const baseline = baselineRun.keyMetrics;
  const labels = [
    "Avg Response",
    "p95",
    "p99",
    "Throughput",
    "Error Rate"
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
    type: "bar",
    data: {
      labels,
      datasets: [
        {
          label: "Current Run",
          data: currentData,
          backgroundColor: "rgba(54, 162, 235, 0.6)",
          borderColor: "rgb(54, 162, 235)",
          borderWidth: 1
        },
        {
          label: "Baseline",
          data: baselineData,
          backgroundColor: "rgba(201, 203, 207, 0.6)",
          borderColor: "rgb(201, 203, 207)",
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
          text: "Current Run vs Baseline",
          font: { size: 16, weight: "bold" }
        },
        legend: {
          display: true,
          position: "top"
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              const label = context.dataset.label || "";
              const value = context.parsed.y;
              const metricName = context.label;
              if (metricName.includes("Response") || metricName.includes("p9")) {
                return label + ": " + value.toFixed(2) + "ms";
              } else if (metricName === "Throughput") {
                return label + ": " + value.toFixed(2) + " req/s";
              } else if (metricName === "Error Rate") {
                return label + ": " + value.toFixed(2) + "%";
              }
              return label + ": " + value.toFixed(2);
            }
          }
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          title: {
            display: true,
            text: "Value"
          }
        }
      }
    }
  };
}
function createChecksComparisonConfig(currentRun, baselineRun) {
  if (!baselineRun) {
    return null;
  }
  const current = currentRun.keyMetrics;
  const baseline = baselineRun.keyMetrics;
  return {
    type: "bar",
    data: {
      labels: ["Checks Pass Rate"],
      datasets: [
        {
          label: "Current Run",
          data: [current.checksPassRate],
          backgroundColor: current.checksPassRate >= baseline.checksPassRate ? "rgba(75, 192, 192, 0.6)" : "rgba(255, 99, 132, 0.6)",
          borderColor: current.checksPassRate >= baseline.checksPassRate ? "rgb(75, 192, 192)" : "rgb(255, 99, 132)",
          borderWidth: 1
        },
        {
          label: "Baseline",
          data: [baseline.checksPassRate],
          backgroundColor: "rgba(201, 203, 207, 0.6)",
          borderColor: "rgb(201, 203, 207)",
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
          text: "Checks Pass Rate Comparison",
          font: { size: 16, weight: "bold" }
        },
        legend: {
          display: true,
          position: "top"
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              return context.dataset.label + ": " + context.parsed.y.toFixed(2) + "%";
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
            text: "Pass Rate (%)"
          }
        }
      }
    }
  };
}
function createMultiRunComparisonConfig(runs, metricName = "avgResponseTime") {
  if (!runs || runs.length < 2) {
    return null;
  }
  const labels = runs.map((run) => {
    const date = new Date(run.timestamp);
    return date.toLocaleDateString() + " " + date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  });
  let data = [];
  let title = "";
  let yAxisLabel = "";
  switch (metricName) {
    case "avgResponseTime":
      data = runs.map((run) => run.keyMetrics.avgResponseTime);
      title = "Average Response Time Comparison";
      yAxisLabel = "Response Time (ms)";
      break;
    case "p95ResponseTime":
      data = runs.map((run) => run.keyMetrics.p95ResponseTime);
      title = "p95 Response Time Comparison";
      yAxisLabel = "Response Time (ms)";
      break;
    case "throughput":
      data = runs.map((run) => run.keyMetrics.requestRate);
      title = "Throughput Comparison";
      yAxisLabel = "Requests/sec";
      break;
    case "errorRate":
      data = runs.map((run) => run.keyMetrics.errorRate);
      title = "Error Rate Comparison";
      yAxisLabel = "Error Rate (%)";
      break;
    case "checksPassRate":
      data = runs.map((run) => run.keyMetrics.checksPassRate);
      title = "Checks Pass Rate Comparison";
      yAxisLabel = "Pass Rate (%)";
      break;
    default:
      data = runs.map((run) => run.keyMetrics.avgResponseTime);
      title = "Metric Comparison";
      yAxisLabel = "Value";
  }
  const colors = data.map((value, index) => {
    if (index === 0)
      return "rgba(201, 203, 207, 0.6)";
    const previousValue = data[index - 1];
    const isImprovement = metricName === "checksPassRate" || metricName === "throughput" ? value > previousValue : value < previousValue;
    return isImprovement ? "rgba(75, 192, 192, 0.6)" : "rgba(255, 99, 132, 0.6)";
  });
  const borderColors = colors.map((c) => c.replace("0.6", "1"));
  return {
    type: "bar",
    data: {
      labels,
      datasets: [{
        label: yAxisLabel,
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
          text: title,
          font: { size: 16, weight: "bold" }
        },
        legend: {
          display: false
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              const value = context.parsed.y;
              if (metricName.includes("ResponseTime")) {
                return value.toFixed(2) + "ms";
              } else if (metricName === "throughput") {
                return value.toFixed(2) + " req/s";
              } else if (metricName.includes("Rate")) {
                return value.toFixed(2) + "%";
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
            text: "Test Run"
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
var init_comparison = __esm({
  "src/visualization/chart-configs/comparison.js"() {
    /* module.exports = {
      createCurrentVsBaselineConfig,
      createChecksComparisonConfig,
      createMultiRunComparisonConfig
    }; */
  }
});

// src/visualization/chart-configs/gauge.js
var gauge_exports = {};
__export(gauge_exports, {
  createChecksPassRateGaugeConfig: () => createChecksPassRateGaugeConfig,
  createOverallStatusGaugeConfig: () => createOverallStatusGaugeConfig,
  createThresholdStatusGaugeConfig: () => createThresholdStatusGaugeConfig,
  createVUUtilizationGaugeConfig: () => createVUUtilizationGaugeConfig
});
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
    type: "doughnut",
    data: {
      labels: ["Passed", "Failed"],
      datasets: [{
        data: [passed, failed],
        backgroundColor: [
          "rgba(75, 192, 192, 0.8)",
          "rgba(255, 99, 132, 0.8)"
        ],
        borderColor: [
          "rgb(75, 192, 192)",
          "rgb(255, 99, 132)"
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
          text: "Checks Pass Rate",
          font: { size: 16, weight: "bold" }
        },
        legend: {
          display: true,
          position: "bottom"
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              const label = context.label || "";
              const value = context.parsed;
              const datasetValues = context.chart.data.datasets[0].data;
              const calculatedTotal = datasetValues.reduce((a, b) => a + b, 0);
              const percentage = (value / calculatedTotal * 100).toFixed(1);
              return label + ": " + value + " (" + percentage + "%)";
            }
          }
        },
        subtitle: {
          display: true,
          text: passRate.toFixed(1) + "% Pass Rate",
          font: { size: 14 },
          padding: { top: 10 }
        }
      }
    }
  };
}
function createOverallStatusGaugeConfig(processedData) {
  const status = processedData.status;
  const grade = processedData.performanceGrade;
  const gradeValue = grade.charCodeAt(0) - 65;
  const score = 100 - gradeValue * 20;
  return {
    type: "doughnut",
    data: {
      labels: ["Score", "Remaining"],
      datasets: [{
        data: [score, 100 - score],
        backgroundColor: [
          score >= 90 ? "rgba(75, 192, 192, 0.8)" : score >= 70 ? "rgba(255, 206, 86, 0.8)" : score >= 50 ? "rgba(255, 159, 64, 0.8)" : "rgba(255, 99, 132, 0.8)",
          "rgba(201, 203, 207, 0.3)"
        ],
        borderColor: [
          score >= 90 ? "rgb(75, 192, 192)" : score >= 70 ? "rgb(255, 206, 86)" : score >= 50 ? "rgb(255, 159, 64)" : "rgb(255, 99, 132)",
          "rgb(201, 203, 207)"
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
          text: "Overall Performance",
          font: { size: 16, weight: "bold" }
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
                  "Grade: " + grade,
                  "Score: " + score + "/100",
                  "Remaining: " + remaining + "/100"
                ];
              }
              return "";
            }
          }
        },
        subtitle: {
          display: true,
          text: "Grade: " + grade + " | Score: " + score + "/100 | Status: " + status,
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
function createThresholdStatusGaugeConfig(processedData) {
  const thresholds = processedData.thresholds;
  if (!thresholds || thresholds.total === 0) {
    return null;
  }
  const passed = thresholds.passed;
  const failed = thresholds.failed;
  const total = thresholds.total;
  return {
    type: "doughnut",
    data: {
      labels: ["Passed", "Failed"],
      datasets: [{
        data: [passed, failed],
        backgroundColor: [
          "rgba(75, 192, 192, 0.8)",
          "rgba(255, 99, 132, 0.8)"
        ],
        borderColor: [
          "rgb(75, 192, 192)",
          "rgb(255, 99, 132)"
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
          text: "Thresholds Status",
          font: { size: 16, weight: "bold" }
        },
        legend: {
          display: true,
          position: "bottom"
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              const label = context.label || "";
              const value = context.parsed;
              const percentage = (value / total * 100).toFixed(1);
              return label + ": " + value + " (" + percentage + "%)";
            }
          }
        },
        subtitle: {
          display: true,
          text: total + " Total Thresholds",
          font: { size: 14 },
          padding: { top: 10 }
        }
      }
    }
  };
}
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
    type: "doughnut",
    data: {
      labels: ["Utilized", "Available"],
      datasets: [{
        data: [utilized, available],
        backgroundColor: [
          "rgba(153, 102, 255, 0.8)",
          "rgba(201, 203, 207, 0.3)"
        ],
        borderColor: [
          "rgb(153, 102, 255)",
          "rgb(201, 203, 207)"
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
          text: "Virtual Users",
          font: { size: 16, weight: "bold" }
        },
        legend: {
          display: true,
          position: "bottom"
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              const label = context.label || "";
              const value = context.parsed;
              return label + ": " + value + " VUs";
            }
          }
        },
        subtitle: {
          display: true,
          text: currentVUs + " / " + maxVUs + " VUs",
          font: { size: 14 },
          padding: { top: 10 }
        }
      }
    }
  };
}
var init_gauge = __esm({
  "src/visualization/chart-configs/gauge.js"() {
    /* module.exports = {
      createChecksPassRateGaugeConfig,
      createOverallStatusGaugeConfig,
      createThresholdStatusGaugeConfig,
      createVUUtilizationGaugeConfig
    }; */
  }
});

// src/bundle/template-engine.js
var MicroTemplateEngine = class {
  constructor() {
    this.helpers = {};
    this.registerDefaultHelpers();
  }
  /**
   * Register a helper function
   */
  registerHelper(name, fn) {
    this.helpers[name] = fn;
  }
  /**
   * Main rendering function - processes template with data
   * Uses multi-pass approach for clean separation of concerns
   */
  render(template, data) {
    const context = { ...data, helpers: this.helpers };
    let result = template;
    result = this.processEach(result, context);
    result = this.processIf(result, context);
    result = this.processHelpers(result, context);
    result = this.processRawVariables(result, context);
    result = this.processVariables(result, context);
    return result;
  }
  /**
   * Process {{#each collection}}...{{/each}} loops
   * Handles nested loops by matching balanced blocks
   */
  processEach(template, context) {
    let result = template;
    let hasMatch = true;
    while (hasMatch) {
      hasMatch = false;
      const startRegex = /\{\{#each\s+([^\}]+)\}\}/;
      const match = result.match(startRegex);
      if (match) {
        const startPos = match.index;
        const path = match[1].trim();
        const startTag = match[0];
        let depth = 1;
        let pos = startPos + startTag.length;
        let endPos = -1;
        while (pos < result.length && depth > 0) {
          const remaining = result.slice(pos);
          const nextStart = remaining.match(/\{\{#each\s+/);
          const nextEnd = remaining.match(/\{\{\/each\}\}/);
          const nextStartPos = nextStart ? pos + nextStart.index : Infinity;
          const nextEndPos = nextEnd ? pos + nextEnd.index : Infinity;
          if (nextEndPos < nextStartPos) {
            depth--;
            if (depth === 0) {
              endPos = nextEndPos;
              break;
            }
            pos = nextEndPos + 9;
          } else if (nextStartPos < Infinity) {
            depth++;
            pos = nextStartPos + 7;
          } else {
            break;
          }
        }
        if (endPos !== -1) {
          const bodyStart = startPos + startTag.length;
          const body = result.slice(bodyStart, endPos);
          const fullMatch = result.slice(startPos, endPos + 9);
          const collection = this.resolvePath(path, context);
          let replacement = "";
          if (collection && Array.isArray(collection)) {
            replacement = collection.map((item, index) => {
              const itemContext = {
                ...context,
                ...typeof item === "object" && item !== null ? item : {},
                this: item,
                "@index": index,
                "@first": index === 0,
                "@last": index === collection.length - 1
              };
              return this.render(body, itemContext);
            }).join("");
          }
          result = result.slice(0, startPos) + replacement + result.slice(endPos + 9);
          hasMatch = true;
        }
      }
    }
    return result;
  }
  /**
   * Process {{#if condition}}...{{else}}...{{/if}} conditionals
   */
  processIf(template, context) {
    const ifRegex = /\{\{#if\s+([^\}]+)\}\}([\s\S]*?)(?:\{\{else\}\}([\s\S]*?))?\{\{\/if\}\}/g;
    return template.replace(ifRegex, (match, condition, trueBranch, falseBranch = "") => {
      try {
        const result = this.evaluateCondition(condition.trim(), context);
        return result ? trueBranch : falseBranch;
      } catch (e) {
        console.warn("Conditional evaluation error:", condition, e);
        return "";
      }
    });
  }
  /**
   * Process helper functions
   * Supports: {{helperName arg1 arg2}} and {{(helperName arg1 arg2)}}
   * Now with proper nested parenthesis handling
   */
  processHelpers(template, context) {
    const helperRegex = /\{\{(\w+)\s+(.+?)\}\}/gs;
    let lastIndex = 0;
    let output = "";
    let match;
    while ((match = helperRegex.exec(template)) !== null) {
      const helperName = match[1];
      let argsString = match[2];
      output += template.slice(lastIndex, match.index);
      lastIndex = helperRegex.lastIndex;
      if (!this.helpers[helperName]) {
        output += match[0];
        continue;
      }
      try {
        const args = this.parseArguments(argsString.trim(), context);
        const helperResult = this.helpers[helperName](...args);
        output += helperResult !== void 0 && helperResult !== null ? String(helperResult) : "";
      } catch (e) {
        console.warn("Helper execution error:", helperName, e);
        output += "";
      }
    }
    output += template.slice(lastIndex);
    return output;
  }
  /**
   * Process raw/unescaped variables: {{{variableName}}}
   * Triple braces are used for raw output (no escaping) - similar to Handlebars
   */
  processRawVariables(template, context) {
    const rawVarRegex = /\{\{\{([^\{\}#\/\(]+?)\}\}\}/g;
    return template.replace(rawVarRegex, (match, path) => {
      try {
        const value = this.resolvePath(path.trim(), context);
        return value !== void 0 && value !== null ? String(value) : "";
      } catch (e) {
        console.warn("Raw variable resolution error:", path, e);
        return "";
      }
    });
  }
  /**
   * Process simple variables: {{variableName}} or {{object.property}}
   */
  processVariables(template, context) {
    const varRegex = /\{\{([^\{\}#\/\(]+?)\}\}/g;
    return template.replace(varRegex, (match, path) => {
      try {
        const value = this.resolvePath(path.trim(), context);
        return value !== void 0 && value !== null ? String(value) : "";
      } catch (e) {
        console.warn("Variable resolution error:", path, e);
        return "";
      }
    });
  }
  /**
   * Resolve dot-notation paths: "keyMetrics.avgResponseTime"
   */
  resolvePath(path, context) {
    const parts = path.split(".");
    let current = context;
    for (const part of parts) {
      if (current === void 0 || current === null) {
        return void 0;
      }
      current = current[part];
    }
    return current;
  }
  /**
   * Evaluate conditions for {{#if}}
   * Supports: simple paths and helper expressions
   */
  evaluateCondition(condition, context) {
    if (condition.startsWith("(") && condition.endsWith(")")) {
      const inner = condition.slice(1, -1);
      const parts = this.parseArguments(inner, context);
      if (parts.length > 0 && this.helpers[parts[0]]) {
        const helperName = parts[0];
        const args = parts.slice(1);
        return this.helpers[helperName](...args);
      }
    }
    const value = this.resolvePath(condition, context);
    return !!value;
  }
  /**
   * Parse function arguments from string
   * Handles: space-separated values, quoted strings, numbers, paths, subexpressions
   */
  parseArguments(argsString, context) {
    const args = [];
    let i = 0;
    while (i < argsString.length) {
      while (i < argsString.length && /\s/.test(argsString[i])) {
        i++;
      }
      if (i >= argsString.length)
        break;
      if (argsString[i] === "(") {
        let depth = 1;
        let start2 = i + 1;
        i++;
        while (i < argsString.length && depth > 0) {
          if (argsString[i] === "(")
            depth++;
          else if (argsString[i] === ")")
            depth--;
          if (depth > 0)
            i++;
        }
        if (depth === 0) {
          const subexpr = argsString.slice(start2, i);
          i++;
          const parts = subexpr.trim().split(/\s+/);
          if (parts.length > 0 && this.helpers[parts[0]]) {
            const helperName = parts[0];
            const helperArgs = this.parseArguments(parts.slice(1).join(" "), context);
            const result = this.helpers[helperName](...helperArgs);
            args.push(result);
          } else {
            args.push(void 0);
          }
        }
        continue;
      }
      if (argsString[i] === "'" || argsString[i] === '"') {
        const quote = argsString[i];
        const start2 = i + 1;
        i++;
        while (i < argsString.length && argsString[i] !== quote) {
          i++;
        }
        const str = argsString.slice(start2, i);
        args.push(str);
        i++;
        continue;
      }
      const start = i;
      while (i < argsString.length && !/[\s()'"]/.test(argsString[i])) {
        i++;
      }
      const token = argsString.slice(start, i);
      const resolved = this.resolvePath(token, context);
      if (resolved !== void 0) {
        args.push(resolved);
      } else if (!isNaN(token) && token !== "") {
        args.push(Number(token));
      } else {
        args.push(token);
      }
    }
    return args;
  }
  /**
   * Register default helpers (from template-renderer.js)
   */
  registerDefaultHelpers() {
    this.registerHelper("eq", (a, b) => a === b);
    this.registerHelper("gt", (a, b) => a > b);
    this.registerHelper("lt", (a, b) => a < b);
    this.registerHelper("gte", (a, b) => a >= b);
    this.registerHelper("lte", (a, b) => a <= b);
    this.registerHelper("formatDuration", (ms) => {
      if (ms === void 0 || ms === null)
        return "N/A";
      if (ms < 1)
        return `${(ms * 1e3).toFixed(2)}\xB5s`;
      if (ms < 1e3)
        return `${ms.toFixed(2)}ms`;
      if (ms < 6e4)
        return `${(ms / 1e3).toFixed(2)}s`;
      if (ms < 36e5)
        return `${(ms / 6e4).toFixed(2)}min`;
      return `${(ms / 36e5).toFixed(2)}h`;
    });
    this.registerHelper("formatPercentage", (value) => {
      if (value === void 0 || value === null)
        return "N/A";
      return `${value.toFixed(1)}%`;
    });
    this.registerHelper("formatRate", (rate) => {
      if (rate === void 0 || rate === null)
        return "N/A";
      if (rate < 1)
        return `${rate.toFixed(4)}/s`;
      if (rate < 1e3)
        return `${rate.toFixed(2)}/s`;
      return `${(rate / 1e3).toFixed(2)}k/s`;
    });
    this.registerHelper("formatBytes", (bytes) => {
      if (bytes === void 0 || bytes === null)
        return "N/A";
      if (bytes === 0)
        return "0 B";
      const k = 1024;
      const sizes = ["B", "KB", "MB", "GB"];
      const i = Math.floor(Math.log(bytes) / Math.log(k));
      return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
    });
    this.registerHelper("formatValue", (value) => {
      if (value === void 0 || value === null)
        return "N/A";
      if (typeof value === "number") {
        return value.toFixed(2);
      }
      return value;
    });
    this.registerHelper("lookup", (obj, field) => {
      if (!obj || field === void 0)
        return void 0;
      return obj[field];
    });
    this.registerHelper("json", (context) => {
      return JSON.stringify(context);
    });
  }
};

// src/bundle/template.js
var HTML_TEMPLATE = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{{testName}} - k6 Performance Report</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        :root {
            --primary-color: #4c51bf;
            --success-color: #48bb78;
            --error-color: #f56565;
            --warning-color: #ed8936;
            --info-color: #4299e1;
            --background-color: #f7fafc;
            --card-background: #ffffff;
            --text-primary: #2d3748;
            --text-secondary: #718096;
            --border-color: #e2e8f0;
            --shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06);
            --shadow-lg: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05);
        }

        [data-theme="dark"] {
            --primary-color: #667eea;
            --success-color: #48bb78;
            --error-color: #fc8181;
            --warning-color: #f6ad55;
            --info-color: #63b3ed;
            --background-color: #1a202c;
            --card-background: #2d3748;
            --text-primary: #e2e8f0;
            --text-secondary: #a0aec0;
            --border-color: #4a5568;
            --shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.3), 0 1px 2px 0 rgba(0, 0, 0, 0.2);
            --shadow-lg: 0 10px 15px -3px rgba(0, 0, 0, 0.3), 0 4px 6px -2px rgba(0, 0, 0, 0.2);
        }

        [data-theme="dark"] header {
            background: linear-gradient(135deg, #4c51bf 0%, #6b46c1 100%);
        }

        [data-theme="dark"] .metrics-table th {
            background-color: #374151;
        }

        [data-theme="dark"] .metrics-table tr:hover {
            background-color: #374151;
        }

        [data-theme="dark"] .group-header {
            background-color: #374151;
        }

        [data-theme="dark"] .group-header:hover {
            background-color: #1f2937;
        }

        body {
            font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen', 'Ubuntu', sans-serif;
            background-color: var(--background-color);
            color: var(--text-primary);
            line-height: 1.6;
        }

        .container {
            max-width: 1400px;
            margin: 0 auto;
            padding: 2rem;
        }

        header {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 2rem;
            margin-bottom: 2rem;
            border-radius: 0.5rem;
            box-shadow: var(--shadow-lg);
        }

        header h1 {
            font-size: 2rem;
            font-weight: 700;
            margin-bottom: 0.5rem;
        }

        header .meta {
            display: flex;
            gap: 2rem;
            flex-wrap: wrap;
            font-size: 0.9rem;
            opacity: 0.9;
        }

        header .meta-item {
            display: flex;
            align-items: center;
            gap: 0.5rem;
        }

        .status-badge {
            display: inline-block;
            padding: 0.5rem 1rem;
            border-radius: 0.25rem;
            font-weight: 600;
            font-size: 0.875rem;
            text-transform: uppercase;
            letter-spacing: 0.05em;
        }

        .status-badge.passed {
            background-color: var(--success-color);
            color: white;
        }

        .status-badge.failed {
            background-color: var(--error-color);
            color: white;
        }

        .summary-cards {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
            gap: 1.5rem;
            margin-bottom: 2rem;
        }

        .card {
            background: var(--card-background);
            border-radius: 0.5rem;
            padding: 1.5rem;
            box-shadow: var(--shadow);
            transition: transform 0.2s, box-shadow 0.2s;
        }

        .card:hover {
            transform: translateY(-2px);
            box-shadow: var(--shadow-lg);
        }

        .card-title {
            font-size: 0.875rem;
            font-weight: 600;
            color: var(--text-secondary);
            text-transform: uppercase;
            letter-spacing: 0.05em;
            margin-bottom: 0.5rem;
        }

        .card-value {
            font-size: 2rem;
            font-weight: 700;
            margin-bottom: 0.25rem;
        }

        .card-label {
            font-size: 0.875rem;
            color: var(--text-secondary);
        }

        .card-trend {
            display: flex;
            align-items: center;
            gap: 0.25rem;
            font-size: 0.875rem;
            margin-top: 0.5rem;
        }

        .card-trend.positive {
            color: var(--success-color);
        }

        .card-trend.negative {
            color: var(--error-color);
        }

        .charts-section {
            margin-bottom: 2rem;
        }

        .section-title {
            font-size: 1.5rem;
            font-weight: 700;
            margin-bottom: 1.5rem;
            color: var(--text-primary);
        }

        .charts-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(500px, 1fr));
            gap: 2rem;
            margin-bottom: 2rem;
        }

        .chart-container {
            background: var(--card-background);
            border-radius: 0.5rem;
            padding: 1.5rem;
            box-shadow: var(--shadow);
            height: 400px;
        }

        .chart-container.full-width {
            grid-column: 1 / -1;
        }

        .chart-container canvas {
            max-height: 100%;
        }

        .metrics-table {
            width: 100%;
            background: var(--card-background);
            border-radius: 0.5rem;
            overflow: hidden;
            box-shadow: var(--shadow);
            margin-bottom: 2rem;
        }

        .metrics-table table {
            width: 100%;
            border-collapse: collapse;
        }

        .metrics-table th {
            background-color: #f7fafc;
            padding: 1rem;
            text-align: left;
            font-weight: 600;
            font-size: 0.875rem;
            color: var(--text-secondary);
            text-transform: uppercase;
            letter-spacing: 0.05em;
            border-bottom: 2px solid var(--border-color);
        }

        .metrics-table td {
            padding: 1rem;
            border-bottom: 1px solid var(--border-color);
            font-size: 0.875rem;
        }

        .metrics-table tr:hover {
            background-color: #f7fafc;
        }

        .metrics-table tr:last-child td {
            border-bottom: none;
        }

        .group-section {
            background: var(--card-background);
            border-radius: 0.5rem;
            padding: 1.5rem;
            box-shadow: var(--shadow);
            margin-bottom: 2rem;
        }

        .group-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 1rem;
            background-color: #f7fafc;
            border-radius: 0.25rem;
            cursor: pointer;
            margin-bottom: 0.5rem;
            transition: background-color 0.2s;
        }

        .group-header:hover {
            background-color: #edf2f7;
        }

        .group-name {
            font-weight: 600;
            font-size: 1rem;
        }

        .group-stats {
            display: flex;
            gap: 1rem;
            font-size: 0.875rem;
        }

        .group-stats .passed {
            color: var(--success-color);
            font-weight: 600;
        }

        .group-stats .failed {
            color: var(--error-color);
            font-weight: 600;
        }

        .checks-list {
            padding-left: 2rem;
        }

        .check-item {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 0.75rem 1rem;
            border-left: 3px solid transparent;
        }

        .check-item.passed {
            border-left-color: var(--success-color);
        }

        .check-item.failed {
            border-left-color: var(--error-color);
        }

        .check-name {
            flex: 1;
        }

        .check-result {
            display: flex;
            gap: 1rem;
            font-size: 0.875rem;
        }

        footer {
            text-align: center;
            padding: 2rem;
            color: var(--text-secondary);
            font-size: 0.875rem;
            border-top: 1px solid var(--border-color);
            margin-top: 4rem;
        }

        @media (max-width: 768px) {
            .container {
                padding: 1rem;
            }

            .summary-cards {
                grid-template-columns: 1fr;
            }

            .charts-grid {
                grid-template-columns: 1fr;
            }

            header h1 {
                font-size: 1.5rem;
            }

            header .meta {
                gap: 1rem;
            }
        }

        .no-data {
            text-align: center;
            padding: 3rem;
            color: var(--text-secondary);
            background: var(--card-background);
            border-radius: 0.5rem;
            box-shadow: var(--shadow);
        }

        /* Theme Toggle Button */
        .theme-toggle {
            position: fixed;
            top: 1rem;
            right: 1rem;
            z-index: 1000;
            background: var(--card-background);
            border: 1px solid var(--border-color);
            border-radius: 1.5rem;
            padding: 0.25rem;
            display: flex;
            gap: 0.25rem;
            box-shadow: var(--shadow);
            transition: all 0.3s ease;
        }

        .theme-toggle:hover {
            box-shadow: var(--shadow-lg);
            border-color: var(--primary-color);
        }

        .theme-btn {
            background: transparent;
            border: none;
            padding: 0.4rem 0.7rem;
            border-radius: 1.25rem;
            cursor: pointer;
            font-size: 0.8rem;
            font-weight: 500;
            color: var(--text-secondary);
            transition: all 0.2s ease;
            display: flex;
            align-items: center;
            gap: 0.4rem;
        }

        .theme-btn span:first-child {
            font-size: 1rem;
        }

        .theme-btn:hover {
            background: rgba(76, 81, 191, 0.1);
            color: var(--text-primary);
        }

        .theme-btn.active {
            background: var(--primary-color);
            color: white;
            box-shadow: 0 2px 4px -1px rgba(0, 0, 0, 0.1);
        }

        @media (max-width: 768px) {
            .theme-toggle {
                top: 0.75rem;
                right: 0.75rem;
                padding: 0.2rem;
            }

            .theme-btn {
                padding: 0.35rem 0.6rem;
                font-size: 0.75rem;
                gap: 0.3rem;
            }

            .theme-btn span:first-child {
                font-size: 0.9rem;
            }
        }
    </style>
</head>
<body>
    <!-- Theme Toggle -->
    <div class="theme-toggle">
        <button class="theme-btn" id="lightThemeBtn" onclick="setTheme('light')">
            <span>\u2600\uFE0F</span>
            <span>Light</span>
        </button>
        <button class="theme-btn" id="darkThemeBtn" onclick="setTheme('dark')">
            <span>\u{1F319}</span>
            <span>Dark</span>
        </button>
    </div>

    <div class="container">
        <header>
            <h1>{{testName}}</h1>
            <div class="meta">
                <div class="meta-item">
                    <span>Status:</span>
                    <span class="status-badge {{#if (eq status 'PASSED')}}passed{{else}}failed{{/if}}">{{status}}</span>
                </div>
                <div class="meta-item">
                    <span>Grade: {{performanceGrade}}</span>
                </div>
                <div class="meta-item">
                    <span>{{timestamp}}</span>
                </div>
                {{#if environment}}
                <div class="meta-item">
                    <span>Environment: {{environment}}</span>
                </div>
                {{/if}}
                {{#if gitCommit}}
                <div class="meta-item">
                    <span>Commit: {{gitCommit}}</span>
                </div>
                {{/if}}
            </div>
        </header>

        <div class="summary-cards">
            <div class="card">
                <div class="card-title">Total Requests</div>
                <div class="card-value">{{keyMetrics.totalRequests}}</div>
                <div class="card-label">total requests made</div>
            </div>

            <div class="card">
                <div class="card-title">Request Rate</div>
                <div class="card-value">{{formatRate keyMetrics.requestRate}}</div>
                <div class="card-label">requests per second</div>
            </div>

            <div class="card">
                <div class="card-title">Average Response Time</div>
                <div class="card-value">{{formatDuration keyMetrics.avgResponseTime}}</div>
                <div class="card-label">mean response time</div>
            </div>

            <div class="card">
                <div class="card-title">p95 Response Time</div>
                <div class="card-value">{{formatDuration keyMetrics.p95ResponseTime}}</div>
                <div class="card-label">95th percentile</div>
            </div>

            <div class="card">
                <div class="card-title">Checks</div>
                <div class="card-value">{{formatPercentage keyMetrics.checksPassRate}}</div>
                <div class="card-label">{{keyMetrics.checksPassed}} passed, {{keyMetrics.checksFailed}} failed</div>
            </div>

            <div class="card">
                <div class="card-title">Error Rate</div>
                <div class="card-value">{{formatPercentage keyMetrics.errorRate}}</div>
                <div class="card-label">{{keyMetrics.errorCount}} errors</div>
            </div>

            <div class="card">
                <div class="card-title">Virtual Users</div>
                <div class="card-value">{{keyMetrics.vusMax}}</div>
                <div class="card-label">max concurrent users</div>
            </div>
        </div>

        {{#if hasCharts}}
        <div class="charts-section">
            <h2 class="section-title">Performance Visualizations</h2>
            <div class="charts-grid">
                {{#each chartIds}}
                <div class="chart-container {{#if (eq this 'responseTimeTrend' 'throughputTrend' 'errorRateTrend')}}full-width{{/if}}">
                    <canvas id="chart-{{this}}"></canvas>
                </div>
                {{/each}}
            </div>
        </div>
        {{/if}}

        <div class="metrics-section">
            <h2 class="section-title">Detailed Metrics</h2>
            <div class="metrics-table">
                <table>
                    <thead>
                        <tr>
                            <th>Metric</th>
                            <th>Avg</th>
                            <th>Min</th>
                            <th>Med</th>
                            <th>Max</th>
                            <th>p(90)</th>
                            <th>p(95)</th>
                        </tr>
                    </thead>
                    <tbody>
                        {{#each metrics.trends}}
                        <tr>
                            <td>{{name}}</td>
                            <td>{{formatValue avg}}</td>
                            <td>{{formatValue min}}</td>
                            <td>{{formatValue med}}</td>
                            <td>{{formatValue max}}</td>
                            <td>{{formatValue (lookup this 'p(90)')}}</td>
                            <td>{{formatValue (lookup this 'p(95)')}}</td>
                        </tr>
                        {{/each}}
                    </tbody>
                </table>
            </div>
        </div>

        {{#if groups}}
        <div class="groups-section">
            <h2 class="section-title">Test Groups & Checks</h2>
            {{#each groups}}
            <div class="group-section">
                <div class="group-header">
                    <div class="group-name">{{name}}</div>
                    <div class="group-stats">
                        <span class="passed">\u2713 {{totalPasses}}</span>
                        <span class="failed">\u2717 {{totalFails}}</span>
                        <span>{{formatPercentage totalPassRate}}</span>
                    </div>
                </div>
                {{#if checks}}
                <div class="checks-list">
                    {{#each checks}}
                    <div class="check-item {{#if (gt fails 0)}}failed{{else}}passed{{/if}}">
                        <div class="check-name">{{name}}</div>
                        <div class="check-result">
                            <span class="passed">\u2713 {{passes}}</span>
                            <span class="failed">\u2717 {{fails}}</span>
                            <span>{{formatPercentage passRate}}</span>
                        </div>
                    </div>
                    {{/each}}
                </div>
                {{/if}}
            </div>
            {{/each}}
        </div>
        {{/if}}

        <footer>
            <p>Generated with k6-html-reporter \u2022 {{generatedAt}}</p>
        </footer>
    </div>

    <script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js"><\/script>
    <script src="https://cdn.jsdelivr.net/npm/chartjs-plugin-zoom@2.0.0/dist/chartjs-plugin-zoom.min.js"><\/script>
    <script>
        // Chart data injected by the template renderer
        const chartConfigs = {{{chartConfigsJson}}};

        // Initialize all charts
        document.addEventListener('DOMContentLoaded', function() {
            for (const [chartId, config] of Object.entries(chartConfigs)) {
                const canvas = document.getElementById('chart-' + chartId);
                if (canvas) {
                    // Process callback functions that were serialized as strings
                    processCallbacks(config);

                    new Chart(canvas, config);
                }
            }

            // Mark charts as loaded (for PDF export)
            document.body.classList.add('charts-loaded');
        });

        // Helper function to restore callback functions from strings
        function processCallbacks(obj) {
            if (typeof obj !== 'object' || obj === null) return;

            for (const key in obj) {
                if (typeof obj[key] === 'string' && obj[key].startsWith('function')) {
                    try {
                        obj[key] = eval('(' + obj[key] + ')');
                    } catch (e) {
                        console.warn('Failed to parse function:', key, e);
                    }
                } else if (typeof obj[key] === 'object') {
                    processCallbacks(obj[key]);
                }
            }
        }
    <\/script>

    <!-- Theme Toggle Script -->
    <script>
        // Theme management
        function setTheme(theme) {
            document.documentElement.setAttribute('data-theme', theme);
            localStorage.setItem('k6-report-theme', theme);
            updateThemeButtons(theme);

            // Update Chart.js charts to use new theme colors
            updateChartThemes(theme);
        }

        function updateThemeButtons(theme) {
            const lightBtn = document.getElementById('lightThemeBtn');
            const darkBtn = document.getElementById('darkThemeBtn');

            if (lightBtn && darkBtn) {
                lightBtn.classList.toggle('active', theme === 'light');
                darkBtn.classList.toggle('active', theme === 'dark');
            }
        }

        function updateChartThemes(theme) {
            // Get computed CSS variables for the current theme
            const root = document.documentElement;
            const styles = getComputedStyle(root);

            const textColor = styles.getPropertyValue('--text-primary').trim();
            const borderColor = styles.getPropertyValue('--border-color').trim();

            // Update all Chart.js instances
            if (window.Chart && Chart.instances) {
                Object.values(Chart.instances).forEach(chart => {
                    // Update text colors
                    if (chart.options.plugins?.legend?.labels) {
                        chart.options.plugins.legend.labels.color = textColor;
                    }
                    if (chart.options.plugins?.title) {
                        chart.options.plugins.title.color = textColor;
                    }
                    if (chart.options.plugins?.subtitle) {
                        chart.options.plugins.subtitle.color = textColor;
                    }

                    // Update scale colors
                    if (chart.options.scales) {
                        Object.values(chart.options.scales).forEach(scale => {
                            if (scale.ticks) scale.ticks.color = textColor;
                            if (scale.grid) scale.grid.color = borderColor;
                        });
                    }

                    // Redraw chart
                    chart.update();
                });
            }
        }

        // Initialize theme on page load
        (function initTheme() {
            const savedTheme = localStorage.getItem('k6-report-theme') || 'light';
            setTheme(savedTheme);
        })();
    <\/script>
</body>
</html>
`;

// src/core/data-processor.js
var METRIC_TYPES = {
  TREND: "trend",
  // Has percentiles (p90, p95, p99), avg, min, max, med
  RATE: "rate",
  // Has passes, fails, value
  COUNTER: "counter",
  // Has count, rate
  GAUGE: "gauge"
  // Has value, min, max
};
var SPECIAL_METRICS = {
  HTTP_REQ_DURATION: "http_req_duration",
  HTTP_REQ_FAILED: "http_req_failed",
  HTTP_REQS: "http_reqs",
  CHECKS: "checks",
  ITERATIONS: "iterations",
  VUS: "vus",
  VUS_MAX: "vus_max",
  DATA_SENT: "data_sent",
  DATA_RECEIVED: "data_received"
};
function getMetricType(metric) {
  if (metric.type) {
    return metric.type;
  }
  const values = metric.values || metric;
  if (values.hasOwnProperty("passes") && values.hasOwnProperty("fails")) {
    return METRIC_TYPES.RATE;
  }
  if (values.hasOwnProperty("count") && values.hasOwnProperty("rate")) {
    return METRIC_TYPES.COUNTER;
  }
  if (values.hasOwnProperty("avg") || values.hasOwnProperty("p(90)")) {
    return METRIC_TYPES.TREND;
  }
  if (values.hasOwnProperty("value")) {
    return METRIC_TYPES.GAUGE;
  }
  return null;
}
function categorizeMetrics(metrics) {
  const categorized = {
    trends: [],
    rates: [],
    counters: [],
    gauges: []
  };
  for (const [name, metric] of Object.entries(metrics)) {
    const type = getMetricType(metric);
    const values = metric.values || metric;
    const metricData = { name, ...values };
    switch (type) {
      case METRIC_TYPES.TREND:
      case "trend":
        categorized.trends.push(metricData);
        break;
      case METRIC_TYPES.RATE:
      case "rate":
        categorized.rates.push(metricData);
        break;
      case METRIC_TYPES.COUNTER:
      case "counter":
        categorized.counters.push(metricData);
        break;
      case METRIC_TYPES.GAUGE:
      case "gauge":
        categorized.gauges.push(metricData);
        break;
    }
  }
  return categorized;
}
function getMetricValues(metric) {
  if (!metric)
    return null;
  if (metric.values)
    return metric.values;
  return metric;
}
function extractKeyMetrics(metrics) {
  const httpReqDuration = getMetricValues(
    metrics[SPECIAL_METRICS.HTTP_REQ_DURATION] || metrics["http_req_duration"]
  );
  const httpReqs = getMetricValues(metrics[SPECIAL_METRICS.HTTP_REQS]);
  const checks = getMetricValues(metrics[SPECIAL_METRICS.CHECKS]);
  const httpReqFailed = getMetricValues(metrics[SPECIAL_METRICS.HTTP_REQ_FAILED]);
  const vus = getMetricValues(metrics[SPECIAL_METRICS.VUS]);
  const vusMax = getMetricValues(metrics[SPECIAL_METRICS.VUS_MAX]);
  const iterations = getMetricValues(metrics[SPECIAL_METRICS.ITERATIONS]);
  const dataSent = getMetricValues(metrics[SPECIAL_METRICS.DATA_SENT]);
  const dataReceived = getMetricValues(metrics[SPECIAL_METRICS.DATA_RECEIVED]);
  return {
    avgResponseTime: httpReqDuration?.avg || 0,
    p90ResponseTime: httpReqDuration?.["p(90)"] || 0,
    p95ResponseTime: httpReqDuration?.["p(95)"] || 0,
    p99ResponseTime: httpReqDuration?.["p(99)"] || 0,
    minResponseTime: httpReqDuration?.min || 0,
    maxResponseTime: httpReqDuration?.max || 0,
    medResponseTime: httpReqDuration?.med || 0,
    totalRequests: httpReqs?.count || 0,
    requestRate: httpReqs?.rate || 0,
    checksPassed: checks?.passes || 0,
    checksFailed: checks?.fails || 0,
    checksPassRate: checks?.rate ? checks.rate * 100 : checks?.value ? checks.value * 100 : 0,
    errorCount: httpReqFailed?.passes || 0,
    errorRate: httpReqFailed?.rate ? httpReqFailed.rate * 100 : httpReqFailed?.value ? httpReqFailed.value * 100 : 0,
    vus: vus?.value || 0,
    vusMax: vusMax?.value || vusMax?.max || 0,
    iterations: iterations?.count || 0,
    iterationRate: iterations?.rate || 0,
    dataSent: dataSent?.count || 0,
    dataSentRate: dataSent?.rate || 0,
    dataReceived: dataReceived?.count || 0,
    dataReceivedRate: dataReceived?.rate || 0
  };
}
function countChecksInGroup(group) {
  let passes = 0;
  let fails = 0;
  if (group.checks) {
    const checksArray = Array.isArray(group.checks) ? group.checks : Object.values(group.checks);
    for (const check of checksArray) {
      passes += check.passes || 0;
      fails += check.fails || 0;
    }
  }
  if (group.groups) {
    const groupsArray = Array.isArray(group.groups) ? group.groups : Object.values(group.groups);
    for (const subGroup of groupsArray) {
      const subCounts = countChecksInGroup(subGroup);
      passes += subCounts.passes;
      fails += subCounts.fails;
    }
  }
  return { passes, fails };
}
function processGroups(rootGroup) {
  const groups = [];
  function traverse(group, depth = 0, parentPath = "") {
    if (!group.groups)
      return;
    const groupsArray = Array.isArray(group.groups) ? group.groups : Object.entries(group.groups).map(([name, data]) => ({ ...data, name }));
    for (const groupData of groupsArray) {
      const checks = [];
      const groupName = groupData.name || "Unnamed Group";
      if (groupData.checks) {
        const checksArray = Array.isArray(groupData.checks) ? groupData.checks : Object.entries(groupData.checks).map(([name, data]) => ({ ...data, name }));
        for (const checkData of checksArray) {
          const checkName = checkData.name || "Unnamed Check";
          checks.push({
            name: checkName,
            passes: checkData.passes || 0,
            fails: checkData.fails || 0,
            passRate: (checkData.passes || 0) / ((checkData.passes || 0) + (checkData.fails || 0)) * 100 || 0
          });
        }
      }
      const totalCounts = countChecksInGroup(groupData);
      groups.push({
        name: groupName,
        path: groupData.path || parentPath + "::" + groupName,
        depth,
        checks,
        totalPasses: totalCounts.passes,
        totalFails: totalCounts.fails,
        totalPassRate: totalCounts.passes / (totalCounts.passes + totalCounts.fails) * 100 || 0,
        hasSubGroups: groupData.groups && (Array.isArray(groupData.groups) ? groupData.groups.length > 0 : Object.keys(groupData.groups).length > 0)
      });
      traverse(groupData, depth + 1, groupData.path || parentPath + "::" + groupName);
    }
  }
  traverse(rootGroup);
  return groups;
}
function processThresholds(metrics) {
  const thresholds = {
    total: 0,
    passed: 0,
    failed: 0,
    list: []
  };
  for (const [metricName, metricData] of Object.entries(metrics)) {
    if (metricData.thresholds) {
      for (const [thresholdName, thresholdData] of Object.entries(metricData.thresholds)) {
        thresholds.total++;
        if (thresholdData.ok) {
          thresholds.passed++;
        } else {
          thresholds.failed++;
        }
        thresholds.list.push({
          metric: metricName,
          threshold: thresholdName,
          passed: thresholdData.ok
        });
      }
    }
  }
  return thresholds;
}
function calculateStatus(keyMetrics, thresholds, groups) {
  if (thresholds.failed > 0) {
    return "FAILED";
  }
  if (keyMetrics.checksFailed > 0) {
    return "FAILED";
  }
  const hasGroupFailures = groups.some((g) => g.totalFails > 0);
  if (hasGroupFailures) {
    return "FAILED";
  }
  return "PASSED";
}
function calculatePerformanceGrade(keyMetrics) {
  let score = 100;
  if (keyMetrics.p95ResponseTime > 1e3)
    score -= 30;
  else if (keyMetrics.p95ResponseTime > 500)
    score -= 20;
  else if (keyMetrics.p95ResponseTime > 300)
    score -= 10;
  if (keyMetrics.errorRate > 5)
    score -= 30;
  else if (keyMetrics.errorRate > 2)
    score -= 20;
  else if (keyMetrics.errorRate > 0.5)
    score -= 10;
  if (keyMetrics.checksPassRate < 95)
    score -= 20;
  else if (keyMetrics.checksPassRate < 98)
    score -= 10;
  if (score >= 90)
    return "A";
  if (score >= 80)
    return "B";
  if (score >= 70)
    return "C";
  if (score >= 60)
    return "D";
  return "F";
}
function processK6Data(k6Data, metadata = {}) {
  if (!k6Data || !k6Data.metrics) {
    throw new Error("Invalid k6 data: missing metrics");
  }
  const categorized = categorizeMetrics(k6Data.metrics);
  const keyMetrics = extractKeyMetrics(k6Data.metrics);
  const groups = processGroups(k6Data.root_group || {});
  const thresholds = processThresholds(k6Data.metrics);
  const status = calculateStatus(keyMetrics, thresholds, groups);
  const performanceGrade = calculatePerformanceGrade(keyMetrics);
  return {
    // Metadata
    timestamp: metadata.timestamp || (/* @__PURE__ */ new Date()).toISOString(),
    testName: metadata.testName || "k6 Load Test",
    environment: metadata.environment || "unknown",
    gitCommit: metadata.gitCommit || null,
    gitBranch: metadata.gitBranch || null,
    buildNumber: metadata.buildNumber || null,
    // Overall status
    status,
    performanceGrade,
    overallScore: status === "PASSED" ? 100 - (performanceGrade.charCodeAt(0) - 65) * 10 : 0,
    // Key metrics for summary cards
    keyMetrics,
    // Categorized metrics
    metrics: categorized,
    // Groups and checks
    groups,
    // Thresholds
    thresholds,
    // Raw data (for advanced use cases)
    raw: k6Data
  };
}
/* module.exports = {
  processK6Data,
  categorizeMetrics,
  extractKeyMetrics,
  processGroups,
  countChecksInGroup,
  processThresholds,
  calculateStatus,
  calculatePerformanceGrade,
  METRIC_TYPES,
  SPECIAL_METRICS
}; */

// src/visualization/chart-factory.js
var timeSeriesConfigs = (init_time_series(), __toCommonJS(time_series_exports));
var distributionConfigs = (init_distribution(), __toCommonJS(distribution_exports));
var comparisonConfigs = (init_comparison(), __toCommonJS(comparison_exports));
var gaugeConfigs = (init_gauge(), __toCommonJS(gauge_exports));
function generateChartConfigs(processedData, options = {}) {
  const {
    historicalData = null,
    baselineRun = null,
    enableHistory = false,
    chartTypes = []
  } = options;
  const charts = {};
  addSingleRunCharts(charts, processedData, chartTypes);
  if (enableHistory && historicalData && historicalData.length > 0) {
    addHistoricalCharts(charts, historicalData, chartTypes);
  }
  if (baselineRun) {
    addComparisonCharts(charts, processedData, baselineRun, chartTypes);
  }
  return charts;
}
function addSingleRunCharts(charts, processedData, chartTypes) {
  if (processedData.timeSeriesData) {
    const requestRateTrendConfig = timeSeriesConfigs.createRequestRateTrendConfig(processedData.timeSeriesData);
    if (requestRateTrendConfig) {
      charts.requestRateTrend = requestRateTrendConfig;
    }
  }
  if (shouldIncludeChart("distribution", chartTypes)) {
    const responseTimeDistConfig = distributionConfigs.createResponseTimeDistributionConfig(processedData);
    if (responseTimeDistConfig) {
      charts.responseTimeDistribution = responseTimeDistConfig;
    }
    const requestsByGroupConfig = distributionConfigs.createRequestsByGroupConfig(processedData);
    if (requestsByGroupConfig) {
      charts.requestsByGroup = requestsByGroupConfig;
    }
    const httpMetricsConfig = distributionConfigs.createHttpMetricsConfig(processedData);
    if (httpMetricsConfig) {
      charts.httpMetrics = httpMetricsConfig;
    }
    const throughputMetricsConfig = distributionConfigs.createThroughputMetricsConfig(processedData);
    if (throughputMetricsConfig) {
      charts.throughputMetrics = throughputMetricsConfig;
    }
  }
  if (shouldIncludeChart("gauge", chartTypes) || shouldIncludeChart("doughnut", chartTypes)) {
    const checksPassRateConfig = gaugeConfigs.createChecksPassRateGaugeConfig(processedData);
    if (checksPassRateConfig) {
      charts.checksPassRate = checksPassRateConfig;
    }
    const overallStatusConfig = gaugeConfigs.createOverallStatusGaugeConfig(processedData);
    if (overallStatusConfig) {
      charts.overallStatus = overallStatusConfig;
    }
    const thresholdStatusConfig = gaugeConfigs.createThresholdStatusGaugeConfig(processedData);
    if (thresholdStatusConfig) {
      charts.thresholdStatus = thresholdStatusConfig;
    }
    const vuUtilizationConfig = gaugeConfigs.createVUUtilizationGaugeConfig(processedData);
    if (vuUtilizationConfig) {
      charts.vuUtilization = vuUtilizationConfig;
    }
  }
}
function addHistoricalCharts(charts, historicalData, chartTypes) {
  if (!shouldIncludeChart("line", chartTypes)) {
    return;
  }
  const responseTimeTrendConfig = timeSeriesConfigs.createResponseTimeTrendConfig(historicalData);
  if (responseTimeTrendConfig) {
    charts.responseTimeTrend = responseTimeTrendConfig;
  }
  const throughputTrendConfig = timeSeriesConfigs.createThroughputTrendConfig(historicalData);
  if (throughputTrendConfig) {
    charts.throughputTrend = throughputTrendConfig;
  }
  const errorRateTrendConfig = timeSeriesConfigs.createErrorRateTrendConfig(historicalData);
  if (errorRateTrendConfig) {
    charts.errorRateTrend = errorRateTrendConfig;
  }
}
function addComparisonCharts(charts, currentRun, baselineRun, chartTypes) {
  if (!shouldIncludeChart("bar", chartTypes) && !shouldIncludeChart("comparison", chartTypes)) {
    return;
  }
  const currentVsBaselineConfig = comparisonConfigs.createCurrentVsBaselineConfig(currentRun, baselineRun);
  if (currentVsBaselineConfig) {
    charts.currentVsBaseline = currentVsBaselineConfig;
  }
  const checksComparisonConfig = comparisonConfigs.createChecksComparisonConfig(currentRun, baselineRun);
  if (checksComparisonConfig) {
    charts.checksComparison = checksComparisonConfig;
  }
}
function generateMultiRunComparisonChart(runs, metricName) {
  return comparisonConfigs.createMultiRunComparisonConfig(runs, metricName);
}
function shouldIncludeChart(chartType, allowedTypes) {
  if (!allowedTypes || allowedTypes.length === 0) {
    return true;
  }
  return allowedTypes.includes(chartType);
}
function serializeChartsForHTML(charts) {
  const serialized = {};
  for (const [chartId, config] of Object.entries(charts)) {
    serialized[chartId] = JSON.parse(JSON.stringify(config, (key, value) => {
      if (typeof value === "function") {
        return value.toString();
      }
      return value;
    }));
  }
  return serialized;
}
function getChartConfig(chartId, processedData, options = {}) {
  const allCharts = generateChartConfigs(processedData, options);
  return allCharts[chartId] || null;
}
function getAvailableChartIds(processedData, options = {}) {
  const allCharts = generateChartConfigs(processedData, options);
  return Object.keys(allCharts);
}
/* module.exports = {
  generateChartConfigs,
  generateMultiRunComparisonChart,
  serializeChartsForHTML,
  getChartConfig,
  getAvailableChartIds
}; */

// src/bundle/entry.js
function htmlReport(k6Data, options = {}) {
  try {
    const metadata = {
      timestamp: Date.now(),
      testName: options.title || "k6 Performance Report",
      environment: options.environment || "unknown",
      gitCommit: options.gitCommit || null,
      gitBranch: options.gitBranch || null,
      buildNumber: options.buildNumber || null
    };
    const processedData = processK6Data(k6Data, metadata);
    const chartConfigs = generateChartConfigs(processedData, {
      enableHistory: false,
      // No history in k6 bundle (single-run only)
      chartTypes: []
      // Generate all chart types
    });
    const chartConfigsJson = JSON.stringify(chartConfigs);
    const templateData = {
      // Metadata
      testName: processedData.testName,
      timestamp: formatTimestamp(processedData.timestamp),
      environment: processedData.environment,
      gitCommit: processedData.gitCommit ? processedData.gitCommit.substring(0, 7) : null,
      gitBranch: processedData.gitBranch,
      buildNumber: processedData.buildNumber,
      // Overall status
      status: processedData.status,
      performanceGrade: processedData.performanceGrade,
      overallScore: processedData.overallScore,
      // Key metrics
      keyMetrics: processedData.keyMetrics,
      // Metrics by category
      metrics: processedData.metrics,
      // Groups and checks
      groups: processedData.groups,
      hasGroups: processedData.groups && processedData.groups.length > 0,
      // Thresholds
      thresholds: processedData.thresholds,
      hasThresholds: processedData.thresholds && processedData.thresholds.total > 0,
      // Charts
      chartConfigsJson,
      chartIds: Object.keys(chartConfigs),
      hasCharts: Object.keys(chartConfigs).length > 0,
      // Footer
      generatedAt: (/* @__PURE__ */ new Date()).toLocaleString()
    };
    const engine = new MicroTemplateEngine();
    const html = engine.render(HTML_TEMPLATE, templateData);
    return html;
  } catch (error) {
    console.error("Error generating k6 report:", error);
    return generateErrorReport(error, k6Data);
  }
}
function formatTimestamp(timestamp) {
  if (!timestamp)
    return (/* @__PURE__ */ new Date()).toLocaleString();
  const date = new Date(timestamp);
  return date.toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false
  });
}
function generateErrorReport(error, k6Data) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>k6 Report Error</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
            max-width: 900px;
            margin: 50px auto;
            padding: 20px;
            background: #f5f5f5;
        }
        .error-container {
            background: white;
            border-radius: 8px;
            padding: 30px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
        }
        h1 {
            color: #e53e3e;
            margin-top: 0;
        }
        pre {
            background: #f7fafc;
            border: 1px solid #e2e8f0;
            border-radius: 4px;
            padding: 15px;
            overflow-x: auto;
        }
        .stack-trace {
            font-size: 12px;
            color: #4a5568;
        }
    </style>
</head>
<body>
    <div class="error-container">
        <h1>\u274C Error Generating k6 Report</h1>
        <p><strong>Error Message:</strong></p>
        <pre>${error.message || String(error)}</pre>

        ${error.stack ? `
        <p><strong>Stack Trace:</strong></p>
        <pre class="stack-trace">${error.stack}</pre>
        ` : ""}

        <h2>k6 Summary Data</h2>
        <pre>${JSON.stringify(k6Data, null, 2)}</pre>

        <p>
            <strong>Tip:</strong> This error report is generated when the main report template fails to render.
            Check the error message above for details, and ensure your k6 data is in the expected format.
        </p>
    </div>
</body>
</html>`;
}
var entry_default = htmlReport;
export {
  entry_default as default,
  htmlReport
};
