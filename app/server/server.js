/**
 * Sentinel Node - Wazuh IoT Security Visualization
 * Backend Server (The Bridge)
 * 
 * Connects to Wazuh Indexer (OpenSearch) and broadcasts alerts via Socket.io
 */

const express = require('express');
const { createServer } = require('http');
const { Server } = require('socket.io');
const { Client } = require('@opensearch-project/opensearch');
const cors = require('cors');

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

app.use(cors());
app.use(express.json());

// ============================================
// CONFIGURATION
// ============================================
const WAZUH_CONFIG = {
  node: process.env.WAZUH_HOST || 'https://localhost:9200',
  auth: {
    username: process.env.WAZUH_USER || 'admin',
    password: process.env.WAZUH_PASS || 'admin'
  },
  ssl: {
    rejectUnauthorized: false // For self-signed certs in lab environment
  }
};

const POLL_INTERVAL = 5000; // 5 seconds
const ALERT_WINDOW = '10s'; // Last 10 seconds of alerts

// ============================================
// OpenSearch Client
// ============================================
let osClient = null;
let isConnected = false;
let lastPollTime = Date.now();

async function initializeOpenSearch() {
  try {
    osClient = new Client(WAZUH_CONFIG);
    
    // Test connection
    const response = await osClient.cluster.health();
    console.log('[✓] Connected to Wazuh Indexer');
    console.log(`    Cluster: ${response.body.cluster_name}`);
    console.log(`    Status: ${response.body.status}`);
    isConnected = true;
    return true;
  } catch (error) {
    console.error('[✗] Failed to connect to Wazuh Indexer:', error.message);
    console.log('[!] Running in DEMO MODE - Press "D" in frontend for fake attacks');
    isConnected = false;
    return false;
  }
}

// ============================================
// Alert Query Logic
// ============================================
async function queryWazuhAlerts() {
  if (!osClient || !isConnected) {
    return [];
  }

  try {
    const query = {
      index: 'wazuh-alerts-*',
      body: {
        size: 50,
        sort: [{ timestamp: { order: 'desc' } }],
        query: {
          bool: {
            must: [
              {
                range: {
                  timestamp: {
                    gte: `now-${ALERT_WINDOW}`,
                    lte: 'now'
                  }
                }
              }
            ]
          }
        },
        _source: [
          'timestamp',
          'rule.id',
          'rule.description',
          'rule.level',
          'agent.name',
          'data.src_ip',
          'data.dst_ip',
          'data.protocol',
          'location'
        ]
      }
    };

    const response = await osClient.search(query);
    const hits = response.body.hits.hits;
    
    if (hits.length > 0) {
      console.log(`[+] Found ${hits.length} new alerts`);
    }

    return hits.map(hit => ({
      id: hit._id,
      timestamp: hit._source.timestamp,
      ruleId: hit._source.rule?.id || 'N/A',
      description: hit._source.rule?.description || 'Unknown Event',
      severity: hit._source.rule?.level || 0,
      agent: hit._source.agent?.name || 'Unknown',
      srcIp: hit._source.data?.src_ip || 'N/A',
      dstIp: hit._source.data?.dst_ip || 'N/A',
      protocol: hit._source.data?.protocol || 'N/A',
      location: hit._source.location || 'N/A'
    }));
  } catch (error) {
    console.error('[✗] Error querying alerts:', error.message);
    return [];
  }
}

// ============================================
// Polling Loop
// ============================================
let pollTimer = null;

function startPolling() {
  console.log(`[→] Starting alert polling (interval: ${POLL_INTERVAL}ms)`);
  
  pollTimer = setInterval(async () => {
    const alerts = await queryWazuhAlerts();
    
    if (alerts.length > 0) {
      // Broadcast to all connected clients
      io.emit('wazuh-alerts', alerts);
      
      // Also emit individual alerts for projectile animation
      alerts.forEach((alert, index) => {
        setTimeout(() => {
          io.emit('attack-event', alert);
        }, index * 100); // Stagger by 100ms
      });
    }
    
    // Always emit heartbeat
    io.emit('heartbeat', {
      timestamp: Date.now(),
      connected: isConnected,
      totalEvents: alerts.length
    });
  }, POLL_INTERVAL);
}

function stopPolling() {
  if (pollTimer) {
    clearInterval(pollTimer);
    pollTimer = null;
  }
}

// ============================================
// Demo Mode - Fake Attack Generator
// ============================================
const FAKE_ATTACKS = [
  { description: 'SSH Brute Force Attempt', severity: 10, ruleId: '5712' },
  { description: 'Multiple Failed Login Attempts', severity: 8, ruleId: '5503' },
  { description: 'Port Scan Detected', severity: 6, ruleId: '1002' },
  { description: 'Suspicious Network Activity', severity: 4, ruleId: '3001' },
  { description: 'Unauthorized Access Attempt', severity: 12, ruleId: '5710' },
  { description: 'Malware Signature Detected', severity: 15, ruleId: '5100' },
  { description: 'SQL Injection Attempt', severity: 14, ruleId: '31103' },
  { description: 'Cross-Site Scripting (XSS) Attempt', severity: 11, ruleId: '31104' },
  { description: 'Privilege Escalation Detected', severity: 13, ruleId: '5104' },
  { description: 'DDoS Attack Pattern', severity: 9, ruleId: '100001' }
];

const FAKE_IPS = [
  '192.168.1.50', '192.168.1.105', '192.168.1.23', '192.168.1.77',
  '10.0.0.15', '10.0.0.42', '10.0.0.88', '172.16.0.5'
];

function generateFakeAttack() {
  const attack = FAKE_ATTACKS[Math.floor(Math.random() * FAKE_ATTACKS.length)];
  const ip = FAKE_IPS[Math.floor(Math.random() * FAKE_IPS.length)];
  
  return {
    id: `demo-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    timestamp: new Date().toISOString(),
    ruleId: attack.ruleId,
    description: attack.description,
    severity: attack.severity,
    agent: 'iot-gateway-01',
    srcIp: ip,
    dstIp: '192.168.1.1',
    protocol: 'TCP',
    location: '/var/log/auth.log',
    isDemo: true
  };
}

// ============================================
// Socket.io Handlers
// ============================================
io.on('connection', (socket) => {
  console.log(`[+] Client connected: ${socket.id}`);
  
  // Send initial connection status
  socket.emit('connection-status', {
    connected: isConnected,
    wazuhHost: WAZUH_CONFIG.node,
    timestamp: Date.now()
  });

  // Handle demo mode trigger from client
  socket.on('trigger-demo', (data) => {
    console.log('[DEMO] Triggered by client:', socket.id);
    
    const attackCount = data?.count || 10;
    const rapidFire = data?.rapid || false;
    
    // Generate fake attacks
    for (let i = 0; i < attackCount; i++) {
      const delay = rapidFire ? i * 50 : i * 200;
      setTimeout(() => {
        const fakeAttack = generateFakeAttack();
        socket.emit('attack-event', fakeAttack);
        socket.emit('wazuh-alerts', [fakeAttack]);
      }, delay);
    }
  });

  // Handle manual demo burst
  socket.on('demo-burst', () => {
    console.log('[DEMO] Burst mode triggered');
    
    // Rapid fire 20 attacks
    for (let i = 0; i < 20; i++) {
      setTimeout(() => {
        const fakeAttack = generateFakeAttack();
        io.emit('attack-event', fakeAttack);
      }, i * 100);
    }
  });

  socket.on('disconnect', () => {
    console.log(`[-] Client disconnected: ${socket.id}`);
  });
});

// ============================================
// REST API Endpoints
// ============================================
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    wazuhConnected: isConnected,
    timestamp: Date.now()
  });
});

app.get('/api/test-alert', (req, res) => {
  // Generate a test alert for debugging
  const testAlert = generateFakeAttack();
  testAlert.description = 'TEST ALERT - Manual Trigger';
  io.emit('attack-event', testAlert);
  res.json({ success: true, alert: testAlert });
});

// ============================================
// Server Startup
// ============================================
const PORT = process.env.PORT || 3001;

async function startServer() {
  // Try to connect to Wazuh, but continue even if it fails
  await initializeOpenSearch();
  
  httpServer.listen(PORT, () => {
    console.log('\n========================================');
    console.log('  SENTINEL NODE - Wazuh IoT Security');
    console.log('========================================');
    console.log(`[→] Server running on port ${PORT}`);
    console.log(`[→] WebSocket endpoint: ws://localhost:${PORT}`);
    console.log(`[→] Wazuh connection: ${isConnected ? 'CONNECTED' : 'DISCONNECTED'}`);
    console.log('----------------------------------------');
    console.log('Press "D" in the frontend to trigger DEMO MODE');
    console.log('========================================\n');
  });

  // Start polling for alerts
  startPolling();
}

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('\n[!] Shutting down...');
  stopPolling();
  httpServer.close(() => {
    console.log('[✓] Server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('\n[!] Interrupted');
  stopPolling();
  httpServer.close(() => {
    console.log('[✓] Server closed');
    process.exit(0);
  });
});

// Start the server
startServer();
