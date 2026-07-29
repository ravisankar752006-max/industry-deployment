document.addEventListener('DOMContentLoaded', () => {
    // UI Elements
    const systemStatusText = document.getElementById('system-status-text');
    const instanceHostname = document.getElementById('instance-hostname');
    
    const valCpuLoad = document.getElementById('val-cpu-load');
    const barCpuLoad = document.getElementById('bar-cpu-load');
    const cpuStatusDesc = document.getElementById('cpu-status-desc');

    const valPodCount = document.getElementById('val-pod-count');
    const valCacheStatus = document.getElementById('val-cache-status');
    const barCacheHit = document.getElementById('bar-cache-hit');
    const cacheProviderName = document.getElementById('cache-provider-name');
    const valLatency = document.getElementById('val-latency');

    const topologyNodes = document.getElementById('topology-nodes');

    const loadSlider = document.getElementById('load-slider');
    const loadValDisplay = document.getElementById('load-val-display');
    const durationSelect = document.getElementById('duration-select');

    const btnStressTest = document.getElementById('btn-stress-test');
    const btnTriggerLoad = document.getElementById('btn-trigger-load');
    const btnTestCache = document.getElementById('btn-test-cache');
    const consoleOutput = document.getElementById('console-output');

    let currentReplicaCount = 3;

    // Slider listener
    if (loadSlider && loadValDisplay) {
        loadSlider.addEventListener('input', (e) => {
            loadValDisplay.textContent = e.target.value;
        });
    }

    // Helper to print console log lines
    function logToConsole(message, type = 'muted') {
        const line = document.createElement('div');
        line.className = `console-line text-${type}`;
        const timestamp = new Date().toLocaleTimeString();
        line.textContent = `[${timestamp}] ${message}`;
        consoleOutput.appendChild(line);
        consoleOutput.scrollTop = consoleOutput.scrollHeight;
    }

    // Render cluster nodes dynamically
    function renderClusterTopology(count, loadPercent) {
        topologyNodes.innerHTML = '';
        currentReplicaCount = count;

        const zones = ['us-east-1a', 'us-east-1b', 'us-east-1c'];

        for (let i = 1; i <= count; i++) {
            const zone = zones[(i - 1) % zones.length];
            const podCard = document.createElement('div');
            
            const isScaling = loadPercent > 60 && i > 3;
            podCard.className = `pod-card ${isScaling ? 'scaling' : 'active'}`;

            podCard.innerHTML = `
                <div class="pod-title">app-pod-replica-${i}</div>
                <div class="badge-row">
                    <span class="badge ${isScaling ? 'badge-warning' : 'badge-success'}">${isScaling ? 'PROVISIONING' : 'RUNNING'}</span>
                    <span class="badge badge-outline">${zone}</span>
                </div>
                <div class="pod-meta">CPU: ${Math.round(loadPercent / count + (Math.random() * 4 - 2))}%</div>
                <div class="pod-meta">IP: 10.244.0.${10 + i}</div>
            `;
            topologyNodes.appendChild(podCard);
        }
    }

    // Fetch system stats from backend
    async function fetchStats() {
        try {
            const res = await fetch('/api/stats');
            if (!res.ok) throw new Error('API server returned error');
            const data = await res.json();

            instanceHostname.textContent = `Host: ${data.instanceId}`;
            
            const cpu = data.simulatedCpuLoadPercent || 18;
            valCpuLoad.textContent = `${cpu}%`;
            barCpuLoad.style.width = `${cpu}%`;

            if (cpu > 70) {
                cpuStatusDesc.textContent = '🔥 High CPU! HPA Scaling Triggered (+2 Pods)';
                cpuStatusDesc.style.color = '#F59E0B';
                const targetCount = Math.min(10, Math.floor(cpu / 15));
                valPodCount.textContent = `${targetCount} Pods`;
                renderClusterTopology(targetCount, cpu);
            } else {
                cpuStatusDesc.textContent = 'Target HPA threshold: 60%';
                cpuStatusDesc.style.color = 'var(--text-dim)';
                valPodCount.textContent = `3 Pods`;
                renderClusterTopology(3, cpu);
            }

            cacheProviderName.textContent = `${data.cacheProvider}`;

        } catch (err) {
            systemStatusText.textContent = 'DEGRADED';
            systemStatusText.style.color = '#EF4444';
        }
    }

    // Execute load test API call
    async function triggerLoadTest(intensity, durationSeconds) {
        logToConsole(`Sending stress trigger to cloud cluster (${intensity}% CPU, ${durationSeconds}s duration)...`, 'warning');
        
        try {
            const res = await fetch('/api/load', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ intensity, durationSeconds })
            });
            const data = await res.json();

            logToConsole(data.message, 'success');
            logToConsole(`[HPA Metric Monitor] Kubernetes HorizontalPodAutoscaler detected CPU > 60%. Scaling replicas up...`, 'primary');

            // Trigger quick polling loop during stress test
            let intervalCount = 0;
            const pollInterval = setInterval(() => {
                fetchStats();
                intervalCount++;
                if (intervalCount >= durationSeconds * 2) {
                    clearInterval(pollInterval);
                    logToConsole(`Stress test completed. HPA scaling down to base 3 replicas...`, 'muted');
                }
            }, 500);

        } catch (err) {
            logToConsole(`Failed to trigger load test: ${err.message}`, 'warning');
        }
    }

    // Event Listeners
    if (btnStressTest) {
        btnStressTest.addEventListener('click', () => triggerLoadTest(85, 15));
    }

    if (btnTriggerLoad) {
        btnTriggerLoad.addEventListener('click', () => {
            const intensity = parseInt(loadSlider.value, 10);
            const duration = parseInt(durationSelect.value, 10);
            triggerLoadTest(intensity, duration);
        });
    }

    if (btnTestCache) {
        btnTestCache.addEventListener('click', async () => {
            logToConsole('Requesting cached data from /api/data...', 'muted');
            try {
                const res = await fetch('/api/data');
                const data = await res.json();
                logToConsole(`Result: ${data.source} (Served by: ${data.servedBy})`, data.source.includes('HIT') ? 'success' : 'primary');
                valLatency.textContent = `${data.data.avgResponseTimeMs} ms`;
            } catch (e) {
                logToConsole(`Cache check failed: ${e.message}`, 'warning');
            }
        });
    }

    // Initial load
    fetchStats();
    setInterval(fetchStats, 4000);
    renderClusterTopology(3, 18);
});
