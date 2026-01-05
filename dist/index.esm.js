var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __require = /* @__PURE__ */ ((x) => typeof require !== "undefined" ? require : typeof Proxy !== "undefined" ? new Proxy(x, {
  get: (a, b) => (typeof require !== "undefined" ? require : a)[b]
}) : x)(function(x) {
  if (typeof require !== "undefined")
    return require.apply(this, arguments);
  throw Error('Dynamic require of "' + x + '" is not supported');
});
var __esm = (fn, res) => function __init() {
  return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
};
var __commonJS = (cb, mod) => function __require2() {
  return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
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

// src/core/data-processor.js
var data_processor_exports = {};
__export(data_processor_exports, {
  METRIC_TYPES: () => METRIC_TYPES,
  SPECIAL_METRICS: () => SPECIAL_METRICS,
  calculatePerformanceGrade: () => calculatePerformanceGrade,
  calculateStatus: () => calculateStatus,
  categorizeMetrics: () => categorizeMetrics,
  countChecksInGroup: () => countChecksInGroup,
  extractKeyMetrics: () => extractKeyMetrics,
  processGroups: () => processGroups,
  processK6Data: () => processK6Data,
  processThresholds: () => processThresholds
});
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
    avgResponseTime: (httpReqDuration == null ? void 0 : httpReqDuration.avg) || 0,
    p90ResponseTime: (httpReqDuration == null ? void 0 : httpReqDuration["p(90)"]) || 0,
    p95ResponseTime: (httpReqDuration == null ? void 0 : httpReqDuration["p(95)"]) || 0,
    p99ResponseTime: (httpReqDuration == null ? void 0 : httpReqDuration["p(99)"]) || 0,
    minResponseTime: (httpReqDuration == null ? void 0 : httpReqDuration.min) || 0,
    maxResponseTime: (httpReqDuration == null ? void 0 : httpReqDuration.max) || 0,
    medResponseTime: (httpReqDuration == null ? void 0 : httpReqDuration.med) || 0,
    totalRequests: (httpReqs == null ? void 0 : httpReqs.count) || 0,
    requestRate: (httpReqs == null ? void 0 : httpReqs.rate) || 0,
    checksPassed: (checks == null ? void 0 : checks.passes) || 0,
    checksFailed: (checks == null ? void 0 : checks.fails) || 0,
    checksPassRate: (checks == null ? void 0 : checks.rate) ? checks.rate * 100 : (checks == null ? void 0 : checks.value) ? checks.value * 100 : 0,
    errorCount: (httpReqFailed == null ? void 0 : httpReqFailed.passes) || 0,
    errorRate: (httpReqFailed == null ? void 0 : httpReqFailed.rate) ? httpReqFailed.rate * 100 : (httpReqFailed == null ? void 0 : httpReqFailed.value) ? httpReqFailed.value * 100 : 0,
    vus: (vus == null ? void 0 : vus.value) || 0,
    vusMax: (vusMax == null ? void 0 : vusMax.value) || (vusMax == null ? void 0 : vusMax.max) || 0,
    iterations: (iterations == null ? void 0 : iterations.count) || 0,
    iterationRate: (iterations == null ? void 0 : iterations.rate) || 0,
    dataSent: (dataSent == null ? void 0 : dataSent.count) || 0,
    dataSentRate: (dataSent == null ? void 0 : dataSent.rate) || 0,
    dataReceived: (dataReceived == null ? void 0 : dataReceived.count) || 0,
    dataReceivedRate: (dataReceived == null ? void 0 : dataReceived.rate) || 0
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
var METRIC_TYPES, SPECIAL_METRICS;
var init_data_processor = __esm({
  "src/core/data-processor.js"() {
    METRIC_TYPES = {
      TREND: "trend",
      // Has percentiles (p90, p95, p99), avg, min, max, med
      RATE: "rate",
      // Has passes, fails, value
      COUNTER: "counter",
      // Has count, rate
      GAUGE: "gauge"
      // Has value, min, max
    };
    SPECIAL_METRICS = {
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
    module.exports = {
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
    };
  }
});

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
  const avgData = historicalData.map((run) => {
    var _a;
    return ((_a = run.keyMetrics) == null ? void 0 : _a.avgResponseTime) || 0;
  });
  const p90Data = historicalData.map((run) => {
    var _a;
    return ((_a = run.keyMetrics) == null ? void 0 : _a.p90ResponseTime) || 0;
  });
  const p95Data = historicalData.map((run) => {
    var _a;
    return ((_a = run.keyMetrics) == null ? void 0 : _a.p95ResponseTime) || 0;
  });
  const p99Data = historicalData.map((run) => {
    var _a;
    return ((_a = run.keyMetrics) == null ? void 0 : _a.p99ResponseTime) || 0;
  });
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
  const requestRateData = historicalData.map((run) => {
    var _a;
    return ((_a = run.keyMetrics) == null ? void 0 : _a.requestRate) || 0;
  });
  const totalRequestsData = historicalData.map((run) => {
    var _a;
    return ((_a = run.keyMetrics) == null ? void 0 : _a.totalRequests) || 0;
  });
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
  const errorRateData = historicalData.map((run) => {
    var _a;
    return ((_a = run.keyMetrics) == null ? void 0 : _a.errorRate) || 0;
  });
  const checksPassRateData = historicalData.map((run) => {
    var _a;
    return ((_a = run.keyMetrics) == null ? void 0 : _a.checksPassRate) || 0;
  });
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
    module.exports = {
      createRequestRateTrendConfig,
      createResponseTimeTrendConfig,
      createThroughputTrendConfig,
      createErrorRateTrendConfig
    };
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
    const count = values.filter((v) => {
      var _a;
      return v <= bucket.max && (bucket.max === Infinity || v > (((_a = buckets[buckets.indexOf(bucket) - 1]) == null ? void 0 : _a.max) || 0));
    }).length;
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
  var _a;
  const trends = ((_a = processedData.metrics) == null ? void 0 : _a.trends) || [];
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
    module.exports = {
      createResponseTimeDistributionConfig,
      createRequestsByGroupConfig,
      createHttpMetricsConfig,
      createThroughputMetricsConfig
    };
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
    module.exports = {
      createCurrentVsBaselineConfig,
      createChecksComparisonConfig,
      createMultiRunComparisonConfig
    };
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
    module.exports = {
      createChecksPassRateGaugeConfig,
      createOverallStatusGaugeConfig,
      createThresholdStatusGaugeConfig,
      createVUUtilizationGaugeConfig
    };
  }
});

// src/visualization/chart-factory.js
var chart_factory_exports = {};
__export(chart_factory_exports, {
  generateChartConfigs: () => generateChartConfigs,
  generateMultiRunComparisonChart: () => generateMultiRunComparisonChart,
  getAvailableChartIds: () => getAvailableChartIds,
  getChartConfig: () => getChartConfig,
  serializeChartsForHTML: () => serializeChartsForHTML
});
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
var timeSeriesConfigs, distributionConfigs, comparisonConfigs, gaugeConfigs;
var init_chart_factory = __esm({
  "src/visualization/chart-factory.js"() {
    timeSeriesConfigs = (init_time_series(), __toCommonJS(time_series_exports));
    distributionConfigs = (init_distribution(), __toCommonJS(distribution_exports));
    comparisonConfigs = (init_comparison(), __toCommonJS(comparison_exports));
    gaugeConfigs = (init_gauge(), __toCommonJS(gauge_exports));
    module.exports = {
      generateChartConfigs,
      generateMultiRunComparisonChart,
      serializeChartsForHTML,
      getChartConfig,
      getAvailableChartIds
    };
  }
});

// src/core/template-renderer.js
var require_template_renderer = __commonJS({
  "src/core/template-renderer.js"(exports, module2) {
    var Handlebars = __require("handlebars");
    var fs = __require("fs");
    var path = __require("path");
    var { serializeChartsForHTML: serializeChartsForHTML2 } = (init_chart_factory(), __toCommonJS(chart_factory_exports));
    registerHelpers();
    function renderReport(processedData, chartConfigs, options = {}) {
      const {
        theme = "default",
        title = "k6 Performance Report"
      } = options;
      const templatePath = getTemplatePath(theme);
      const templateSource = fs.readFileSync(templatePath, "utf-8");
      const template = Handlebars.compile(templateSource);
      const templateData = prepareTemplateData(processedData, chartConfigs, options);
      const html = template(templateData);
      return html;
    }
    function prepareTemplateData(processedData, chartConfigs, options) {
      const serializedCharts = serializeChartsForHTML2(chartConfigs);
      const chartConfigsJson = JSON.stringify(serializedCharts);
      return {
        // Test metadata
        testName: processedData.testName || options.title || "k6 Load Test",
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
    }
    function getTemplatePath(theme) {
      const templatesDir = path.join(__dirname, "templates");
      switch (theme) {
        case "dark":
          return path.join(templatesDir, "dark", "index.html");
        case "minimal":
          return path.join(templatesDir, "minimal", "index.html");
        case "default":
        default:
          return path.join(templatesDir, "default", "index.html");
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
    function registerHelpers() {
      Handlebars.registerHelper("eq", function(a, b) {
        return a === b;
      });
      Handlebars.registerHelper("gt", function(a, b) {
        return a > b;
      });
      Handlebars.registerHelper("lt", function(a, b) {
        return a < b;
      });
      Handlebars.registerHelper("formatDuration", function(ms) {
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
      Handlebars.registerHelper("formatPercentage", function(value) {
        if (value === void 0 || value === null)
          return "N/A";
        return `${value.toFixed(1)}%`;
      });
      Handlebars.registerHelper("formatRate", function(rate) {
        if (rate === void 0 || rate === null)
          return "N/A";
        if (rate < 1)
          return `${rate.toFixed(4)}/s`;
        if (rate < 1e3)
          return `${rate.toFixed(2)}/s`;
        return `${(rate / 1e3).toFixed(2)}k/s`;
      });
      Handlebars.registerHelper("formatBytes", function(bytes) {
        if (bytes === void 0 || bytes === null)
          return "N/A";
        if (bytes === 0)
          return "0 B";
        const k = 1024;
        const sizes = ["B", "KB", "MB", "GB"];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
      });
      Handlebars.registerHelper("formatValue", function(value) {
        if (value === void 0 || value === null)
          return "N/A";
        if (typeof value === "number") {
          return value.toFixed(2);
        }
        return value;
      });
      Handlebars.registerHelper("lookup", function(obj, field) {
        if (!obj || field === void 0)
          return void 0;
        return obj[field];
      });
      Handlebars.registerHelper("json", function(context) {
        return JSON.stringify(context);
      });
      Handlebars.registerHelper("ifCond", function(v1, operator, v2, options) {
        switch (operator) {
          case "==":
            return v1 == v2 ? options.fn(this) : options.inverse(this);
          case "===":
            return v1 === v2 ? options.fn(this) : options.inverse(this);
          case "!=":
            return v1 != v2 ? options.fn(this) : options.inverse(this);
          case "!==":
            return v1 !== v2 ? options.fn(this) : options.inverse(this);
          case "<":
            return v1 < v2 ? options.fn(this) : options.inverse(this);
          case "<=":
            return v1 <= v2 ? options.fn(this) : options.inverse(this);
          case ">":
            return v1 > v2 ? options.fn(this) : options.inverse(this);
          case ">=":
            return v1 >= v2 ? options.fn(this) : options.inverse(this);
          case "&&":
            return v1 && v2 ? options.fn(this) : options.inverse(this);
          case "||":
            return v1 || v2 ? options.fn(this) : options.inverse(this);
          default:
            return options.inverse(this);
        }
      });
    }
    module2.exports = {
      renderReport,
      prepareTemplateData,
      getTemplatePath,
      formatTimestamp
    };
  }
});

// package.json
var require_package = __commonJS({
  "package.json"(exports, module2) {
    module2.exports = {
      name: "k6-html-reporter",
      version: "1.0.0",
      description: "Comprehensive k6 HTML reporter with interactive visualizations, historical tracking, and CI/CD integration",
      main: "dist/index.js",
      module: "dist/index.esm.js",
      types: "dist/index.d.ts",
      bin: {
        "k6-html-reporter": "./bin/cli.js"
      },
      files: [
        "dist",
        "bin",
        "README.md",
        "LICENSE"
      ],
      scripts: {
        build: "node esbuild.config.js",
        dev: "node esbuild.config.js --watch",
        test: "vitest run",
        "test:watch": "vitest",
        lint: "eslint src/**/*.js",
        format: 'prettier --write "src/**/*.js"',
        prepublishOnly: "npm run build"
      },
      keywords: [
        "k6",
        "load-testing",
        "performance",
        "reporter",
        "html-report",
        "chart",
        "visualization",
        "testing"
      ],
      author: "",
      license: "MIT",
      dependencies: {
        "chart.js": "^4.4.0",
        "chartjs-plugin-zoom": "^2.0.0",
        handlebars: "^4.7.8"
      },
      peerDependencies: {
        puppeteer: ">=21.0.0"
      },
      peerDependenciesMeta: {
        puppeteer: {
          optional: true
        }
      },
      devDependencies: {
        esbuild: "^0.19.0",
        eslint: "^8.0.0",
        prettier: "^3.0.0",
        vitest: "^1.0.0"
      },
      engines: {
        node: ">=16.0.0"
      },
      repository: {
        type: "git",
        url: ""
      },
      bugs: {
        url: ""
      },
      homepage: ""
    };
  }
});

// src/index.js
var require_src = __commonJS({
  "src/index.js"(exports, module2) {
    var { processK6Data: processK6Data2 } = (init_data_processor(), __toCommonJS(data_processor_exports));
    var { renderReport } = require_template_renderer();
    var { generateChartConfigs: generateChartConfigs2 } = (init_chart_factory(), __toCommonJS(chart_factory_exports));
    var DEFAULT_CONFIG = {
      // Report options
      title: "k6 Performance Report",
      theme: "default",
      // Historical tracking (Phase 2)
      enableHistory: false,
      historyDir: "./.k6-history",
      historyLimit: 100,
      compareToBaseline: false,
      baselineId: null,
      // Export options (Phase 3)
      exports: null,
      // { pdf: './report.pdf', json: './data.json', csv: './metrics/' }
      // CI/CD options (Phase 3)
      ci: null,
      // { badges: './badges/', status: 'github', failOnRegression: false }
      // Webhook options (Phase 3)
      webhooks: null,
      // [{ url: '...', events: ['test_completed'] }]
      // Custom metadata
      metadata: {},
      // Visualization options
      charts: {
        enableZoom: true,
        enablePan: true,
        animations: true,
        responsive: true
      },
      // Display sections
      sections: {
        summary: true,
        trends: true,
        groups: true,
        thresholds: true,
        customMetrics: true
      },
      // Alert thresholds
      alerts: {
        responseTimeThreshold: 500,
        errorRateThreshold: 5,
        checksPassRateThreshold: 95
      }
    };
    function htmlReport(k6Data, options = {}) {
      try {
        const config = mergeConfig(DEFAULT_CONFIG, options);
        validateK6Data(k6Data);
        const metadata = {
          timestamp: (/* @__PURE__ */ new Date()).toISOString(),
          testName: config.title,
          environment: config.metadata.environment,
          gitCommit: config.metadata.gitCommit,
          gitBranch: config.metadata.gitBranch,
          buildNumber: config.metadata.buildNumber
        };
        const processedData = processK6Data2(k6Data, metadata);
        if (config.timeSeriesData) {
          processedData.timeSeriesData = config.timeSeriesData;
        }
        let historicalData = null;
        let baselineRun = null;
        if (config.enableHistory) {
        }
        const chartConfigs = generateChartConfigs2(processedData, {
          historicalData,
          baselineRun,
          enableHistory: config.enableHistory,
          chartTypes: config.charts.types || []
        });
        const html = renderReport(processedData, chartConfigs, config);
        if (config.exports) {
        }
        if (config.ci) {
        }
        if (config.webhooks) {
        }
        if (config.ci && config.ci.failOnTestFailure && processedData.status === "FAILED") {
          process.exitCode = 1;
        }
        return html;
      } catch (error) {
        console.error("Error generating k6 report:", error);
        throw error;
      }
    }
    function mergeConfig(defaults, userConfig) {
      const merged = { ...defaults };
      for (const key in userConfig) {
        if (userConfig[key] !== void 0) {
          if (typeof userConfig[key] === "object" && !Array.isArray(userConfig[key]) && userConfig[key] !== null) {
            merged[key] = { ...defaults[key], ...userConfig[key] };
          } else {
            merged[key] = userConfig[key];
          }
        }
      }
      return merged;
    }
    function validateK6Data(data) {
      if (!data) {
        throw new Error("k6 data is required");
      }
      if (!data.metrics) {
        throw new Error("k6 data must include metrics object");
      }
      if (!data.root_group) {
        console.warn("Warning: k6 data does not include root_group (test groups and checks will not be displayed)");
      }
    }
    function setBaseline(runId, baselineName, options = {}) {
      throw new Error("setBaseline is not yet implemented (Phase 2 feature)");
    }
    function compareReports(runIds, options = {}) {
      throw new Error("compareReports is not yet implemented (Phase 2 feature)");
    }
    function getVersion() {
      const packageJson = require_package();
      return packageJson.version;
    }
    module2.exports = {
      htmlReport,
      setBaseline,
      compareReports,
      getVersion
    };
    module2.exports.default = htmlReport;
  }
});
export default require_src();
//# sourceMappingURL=index.esm.js.map
