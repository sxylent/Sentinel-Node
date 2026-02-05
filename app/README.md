# Sentinel Node - Wazuh IoT Security Visualization

A real-time cybersecurity dashboard for monitoring IoT Gateway security events using Wazuh SIEM. Features a sci-fi/cyberpunk HUD interface with Canvas-based attack visualization.

![Sentinel Node Dashboard](docs/screenshot.png)

## Features

- **Real-time Attack Visualization**: Canvas-based HUD showing attacks as comet projectiles targeting a central IoT Gateway node
- **Background Particle System**: 35 drifting particles with network connections
- **Gyroscopic Node**: 3 concentric rings rotating at different speeds with breathing animation
- **Live Log Stream**: Scrolling panel displaying the last 10 security events
- **Threat Statistics**: Event counters and threat level indicators
- **Demo Mode**: Press 'D' to simulate attacks for presentations
- **Interactive Radar**: Click the center node to trigger radar scan
- **Collapsible Panels**: Minimize left/right panels for focused view

## Architecture

```
┌─────────────────┐     WebSocket      ┌──────────────────┐     HTTP      ┌──────────────┐
│   React Frontend│◄──────────────────►│  Node.js Server  │◄─────────────►│Wazuh Indexer │
│   (Visualizer)  │                     │  (Socket.io)     │   (Port 9200) │(OpenSearch)  │
└─────────────────┘                     └──────────────────┘               └──────────────┘
```

## Quick Start

### Prerequisites

- Node.js 18+
- Wazuh Indexer running (optional - demo mode works without it)

### Installation

```bash
# Install dependencies
npm install

# Start both server and frontend
npm start

# Or start separately:
npm run server    # Backend on port 3001
npm run dev       # Frontend on port 5173
```

### Configuration

Create a `.env` file in the project root:

```env
# Wazuh Indexer Connection (optional)
WAZUH_HOST=https://localhost:9200
WAZUH_USER=admin
WAZUH_PASS=admin

# Socket URL (frontend)
VITE_SOCKET_URL=http://localhost:3001
```

## Demo Mode Controls

| Key | Action |
|-----|--------|
| `D` | Toggle continuous demo mode (generates attacks every 800ms) |
| `Shift + D` | Single burst of 15 attacks |

Demo attacks include:
- SSH Brute Force Attempts
- Port Scans
- Malware Detections
- SQL Injection Attempts
- XSS Attempts

## Visualization Components

### Central Node (IoT Gateway)
- 3 gyroscopic rings rotating at different speeds
- Breathing pulse animation when idle
- Energy shield with dashed border
- Flashes red when hit by attack
- Click to trigger radar scan

### Attack Projectiles
Spawn from random screen edges and travel to center:

| Severity | Color | Speed |
|----------|-------|-------|
| < 5 (Low) | Cyan | Normal |
| 5-9 (Medium) | Orange | Fast |
| ≥ 10 (High) | Red | Very Fast |

### Impact Effects
- Comet-style trails on projectiles
- Shield ripple on impact
- Particle explosion
- Camera shake for high severity (≥8)

## Tech Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS, Framer Motion, Canvas API
- **Backend**: Node.js, Express, Socket.io
- **Database**: OpenSearch (Wazuh Indexer)
- **Communication**: WebSocket (Socket.io)

---

## Deployment on Ubuntu (Wazuh Host)

### 1. Install Node.js 18+

```bash
# Update package list
sudo apt update

# Install Node.js 18
sudo apt install -y ca-certificates curl gnupg
sudo mkdir -p /etc/apt/keyrings
curl -fsSL https://deb.nodesource.com/gpgkey/nodesource-repo.gpg.key | sudo gpg --dearmor -o /etc/apt/keyrings/nodesource.gpg

NODE_MAJOR=18
echo "deb [signed-by=/etc/apt/keyrings/nodesource.gpg] https://deb.nodesource.com/node_$NODE_MAJOR.x nodistro main" | sudo tee /etc/apt/sources.list.d/nodesource.list

sudo apt update
sudo apt install -y nodejs

# Verify installation
node --version  # Should show v18.x.x
npm --version
```

### 2. Clone and Setup Project

```bash
# Clone or copy project to server
cd /opt
sudo mkdir sentinel-node
sudo chown $USER:$USER sentinel-node
cd sentinel-node

# Copy project files (or git clone)
# git clone <your-repo> .

# Install dependencies
npm install

# Build frontend
npm run build
```

### 3. Configure Environment

```bash
# Create .env file
nano .env
```

Add the following configuration:

```env
# Wazuh Indexer Connection
WAZUH_HOST=https://localhost:9200
WAZUH_USER=admin
WAZUH_PASS=your-wazuh-password

# For self-signed certificates (development only)
NODE_TLS_REJECT_UNAUTHORIZED=0

# Server port
PORT=3001

# Frontend socket URL
VITE_SOCKET_URL=http://your-server-ip:3001
```

**Note:** If using self-signed certificates (common in Wazuh deployments), set `NODE_TLS_REJECT_UNAUTHORIZED=0` to allow the connection.

### 4. Install PM2 for Production

```bash
# Install PM2 globally
sudo npm install -g pm2

# Start the server with PM2
pm2 start server/server.js --name "wazuh-dashboard"

# Save PM2 configuration
pm2 save

# Setup PM2 to start on boot
sudo pm2 startup systemd
sudo systemctl enable pm2-$(whoami)
```

### 5. Configure Firewall

```bash
# Allow port 3001 (dashboard)
sudo ufw allow 3001/tcp

# If using UFW, also ensure port 9200 is accessible for Wazuh
sudo ufw allow from 127.0.0.1 to any port 9200
```

### 6. PM2 Management Commands

```bash
# View status
pm2 status

# View logs
pm2 logs wazuh-dashboard

# Restart
pm2 restart wazuh-dashboard

# Stop
pm2 stop wazuh-dashboard

# Delete
pm2 delete wazuh-dashboard
```

### 7. Nginx Reverse Proxy (Optional)

If you want to serve the dashboard through Nginx with SSL:

```bash
sudo apt install nginx

# Create Nginx config
sudo nano /etc/nginx/sites-available/sentinel-node
```

Add configuration:

```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    location /socket.io/ {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Enable the site:

```bash
sudo ln -s /etc/nginx/sites-available/sentinel-node /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

### 8. SSL with Certbot (Optional)

```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com
```

---

## Troubleshooting

### Wazuh Connection Failed
The app works without Wazuh - use Demo Mode (`D` key) for presentations.

To fix connection:
1. Verify Wazuh Indexer is running: `curl -k https://localhost:9200`
2. Check credentials in `.env`
3. Ensure `NODE_TLS_REJECT_UNAUTHORIZED=0` is set for self-signed certs

### Port Already in Use
```bash
# Find process using port 3001
sudo lsof -ti:3001

# Kill process
sudo kill -9 $(sudo lsof -ti:3001)
```

### PM2 Permission Issues
```bash
# Fix PM2 permissions
sudo chown -R $USER:$USER ~/.pm2
```

---

## License

MIT - School Project Use

---

**Built for IoT Security Monitoring | Wazuh Integration | Real-time Visualization**
