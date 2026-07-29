const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const url = require('url');

const PORT = process.env.PORT || 3000;
const HOSTNAME = process.env.HOSTNAME || os.hostname();
const PUBLIC_DIR = path.join(__dirname, 'public');

// Simulated state metrics
let simulatedCpuLoadValue = 18;
let totalRequestsProcessed = 0;
let requestDurations = [];

// MIME types for static server
const MIME_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.json': 'application/json',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon'
};

// Create Native HTTP Server
const server = http.createServer((req, res) => {
    const startTime = Date.now();
    totalRequestsProcessed++;

    const parsedUrl = url.parse(req.url, true);
    const pathname = parsedUrl.pathname;

    // Helper: JSON response
    const sendJson = (statusCode, data) => {
        res.writeHead(statusCode, {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type'
        });
        res.end(JSON.stringify(data));
    };

    // CORS preflight
    if (req.method === 'OPTIONS') {
        res.writeHead(204, {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type'
        });
        return res.end();
    }

    // Healthcheck - Liveness Probe
    if (pathname === '/healthz') {
        return sendJson(200, {
            status: 'UP',
            timestamp: new Date().toISOString(),
            hostname: HOSTNAME,
            uptimeSeconds: Math.floor(process.uptime()),
            platform: `${os.platform()} (${os.arch()})`
        });
    }

    // Readiness Probe
    if (pathname === '/readyz') {
        return sendJson(200, {
            status: 'READY',
            cacheProvider: 'In-Memory Distributed Cache',
            hostname: HOSTNAME
        });
    }

    // Prometheus Metrics Endpoint
    if (pathname === '/metrics') {
        const mem = process.memoryUsage();
        const metricsStr = `
# HELP cloud_app_http_requests_total Total number of HTTP requests
# TYPE cloud_app_http_requests_total counter
cloud_app_http_requests_total ${totalRequestsProcessed}

# HELP cloud_app_simulated_cpu_load_percent Simulated CPU load percentage
# TYPE cloud_app_simulated_cpu_load_percent gauge
cloud_app_simulated_cpu_load_percent ${simulatedCpuLoadValue}

# HELP cloud_app_memory_rss_bytes Process RSS memory
# TYPE cloud_app_memory_rss_bytes gauge
cloud_app_memory_rss_bytes ${mem.rss}

# HELP cloud_app_uptime_seconds System Uptime in seconds
# TYPE cloud_app_uptime_seconds counter
cloud_app_uptime_seconds ${Math.floor(process.uptime())}
`.trim();

        res.writeHead(200, { 'Content-Type': 'text/plain; version=0.0.4' });
        return res.end(metricsStr);
    }

    // System Stats Endpoint
    if (pathname === '/api/stats') {
        const cpus = os.cpus();
        const freeMem = os.freemem();
        const totalMem = os.totalmem();
        const memUsage = Math.round(((totalMem - freeMem) / totalMem) * 100);

        return sendJson(200, {
            instanceId: HOSTNAME,
            hostname: os.hostname(),
            platform: `${os.platform()} (${os.arch()})`,
            cpusCount: cpus.length,
            cpuModel: cpus[0] ? cpus[0].model : 'Virtual Cloud vCPU',
            memoryUsagePercent: memUsage,
            simulatedCpuLoadPercent: simulatedCpuLoadValue,
            uptimeSeconds: Math.floor(process.uptime()),
            cacheProvider: 'Distributed Cache (Multi-AZ)',
            clusterRegion: 'us-east-1 (AWS Multi-AZ)'
        });
    }

    // Cache simulation Endpoint
    if (pathname === '/api/data') {
        return sendJson(200, {
            source: 'CACHE_HIT',
            data: {
                activeUsers: Math.floor(Math.random() * 500) + 1500,
                requestsPerSec: Math.floor(Math.random() * 200) + 850,
                avgResponseTimeMs: (Math.random() * 8 + 12).toFixed(2),
                activePods: simulatedCpuLoadValue > 60 ? 5 : 3,
                lastUpdated: new Date().toISOString()
            },
            servedBy: HOSTNAME
        });
    }

    // Load Stress Injection Endpoint
    if (pathname === '/api/load' && req.method === 'POST') {
        let body = '';
        req.on('data', chunk => { body += chunk.toString(); });
        req.on('end', () => {
            let parsed = {};
            try { parsed = JSON.parse(body); } catch(e) {}
            const intensity = parsed.intensity || 75;
            const durationSeconds = parsed.durationSeconds || 15;

            simulatedCpuLoadValue = Math.min(100, Math.max(10, intensity));

            // Reset after duration
            setTimeout(() => {
                simulatedCpuLoadValue = 18;
            }, durationSeconds * 1000);

            return sendJson(200, {
                message: `🔥 Simulated Load Injected! Target CPU: ${intensity}% for ${durationSeconds} seconds.`,
                targetCpuPercent: intensity,
                durationSeconds,
                triggeredInstance: HOSTNAME
            });
        });
        return;
    }

    // Static File Serving
    let filePath = path.join(PUBLIC_DIR, pathname === '/' ? 'index.html' : pathname);

    // Prevent directory traversal
    if (!filePath.startsWith(PUBLIC_DIR)) {
        res.writeHead(403);
        return res.end('Forbidden');
    }

    fs.stat(filePath, (err, stats) => {
        if (err || !stats.isFile()) {
            // Fallback to index.html for SPA
            filePath = path.join(PUBLIC_DIR, 'index.html');
        }

        const ext = path.extname(filePath).toLowerCase();
        const contentType = MIME_TYPES[ext] || 'application/octet-stream';

        fs.readFile(filePath, (readErr, content) => {
            if (readErr) {
                res.writeHead(500);
                return res.end('Server Error reading static file');
            }
            res.writeHead(200, { 'Content-Type': contentType });
            res.end(content);
        });
    });

    // Record response time metric
    res.on('finish', () => {
        const duration = Date.now() - startTime;
        requestDurations.push(duration);
        if (requestDurations.length > 100) requestDurations.shift();
    });
});

// Start Server
server.listen(PORT, () => {
    console.log(`=======================================================`);
    console.log(` 🚀 Industry Cloud Web App Server Running!`);
    console.log(` 📍 Access URL:       http://localhost:${PORT}`);
    console.log(` 🏥 Health Check:     http://localhost:${PORT}/healthz`);
    console.log(` 📊 Metrics:          http://localhost:${PORT}/metrics`);
    console.log(` 💻 Instance Host:    ${HOSTNAME}`);
    console.log(`=======================================================`);
});
