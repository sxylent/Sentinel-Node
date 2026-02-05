# Sentinel Node - Deployment Guide (Ubuntu + Apache + Dockerized Wazuh)

This guide details how to deploy the **Sentinel Node** React application on an Ubuntu Server running Apache2. It specifically covers the scenario where the **Wazuh Manager** is running in a Docker container on the same host, mapped to port `55000`.

## 📦 1. Prerequisites & Installation

### 1.1 Update System
Ensure your Ubuntu server is up to date:
```bash
sudo apt update && sudo apt upgrade -y
```

### 1.2 Install Node.js & npm
Install the latest stable version of Node.js (Host side) to build the application:
```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
```
Verify installation:
```bash
node -v
npm -v
```

### 1.3 Install Apache2
```bash
sudo apt install apache2 -y
```

### 1.4 Enable Required Apache Modules
We need specific modules to handle the Single Page Application (SPA) routing and to proxy requests to the Wazuh API securely.

*   `rewrite`: For SPA routing (fallback to index.html).
*   `proxy` & `proxy_http`: For reverse proxying API calls.
*   `ssl`: To communicate with the HTTPS Wazuh API.

Run the following command:
```bash
sudo a2enmod rewrite proxy proxy_http ssl
systemctl restart apache2
```

---

## ⚙️ 2. Project Setup & Build

### 2.1 Clone the Repository
Clone the project to your web directory:
```bash
sudo mkdir -p /var/www/sentinel-node
sudo chown -R $USER:$USER /var/www/sentinel-node
git clone <YOUR_REPO_URL> /var/www/sentinel-node
cd /var/www/sentinel-node
```

### 2.2 Configuration (.env)
Create the environment file.
**IMPORTANT:** Since we are using an Apache Reverse Proxy, the `VITE_WAZUH_API_URL` must point to the Apache relative path (`/wazuh-api`), **NOT** the direct IP address of the Wazuh container. This prevents Cross-Origin Resource Sharing (CORS) errors.

Create `.env`:
```bash
nano .env
```

Add the following content:
```env
# Point to the local Apache proxy path
VITE_WAZUH_API_URL=/wazuh-api
```

### 2.3 Build the Application
Install dependencies and build the static assets:
```bash
npm install
npm run build
```
This will generate a `dist/` directory containing the production build.

---

## 📝 3. Apache VirtualHost Configuration

Create a new configuration file for the site:
```bash
sudo nano /etc/apache2/sites-available/sentinel.conf
```

Paste the following configuration. This handles:
1.  **Hosting the React App** from the `dist` folder.
2.  **SPA Routing:** Redirects 404s to `index.html` so client-side routing works on refresh.
3.  **Reverse Proxying:** Forwards `/wazuh-api` requests to the Dockerized Wazuh API on local port 55000.

```apache
<VirtualHost *:80>
    ServerAdmin webmaster@localhost
    DocumentRoot /var/www/sentinel-node/dist

    # 1. SPA Routing Fix
    # Ensure that checking /analytics or other routes doesn't 404 on the server
    <Directory /var/www/sentinel-node/dist>
        Options Indexes FollowSymLinks
        AllowOverride All
        Require all granted
        
        RewriteEngine On
        # If the requested filename doesn't exist, serve index.html
        RewriteCond %{REQUEST_FILENAME} !-f
        RewriteCond %{REQUEST_FILENAME} !-d
        RewriteRule ^ index.html [QSA,L]
    </Directory>

    # 2. Reverse Proxy to Dockerized Wazuh API
    # Proxies /wazuh-api requests to the local Docker port 55000
    
    # Enable SSL Proxying (Wazuh API uses self-signed HTTPS)
    SSLProxyEngine on
    
    # Disable certificate verification (since Wazuh uses self-signed certs)
    SSLProxyVerify none
    SSLProxyCheckPeerCN off
    SSLProxyCheckPeerName off
    SSLProxyCheckPeerExpire off

    # The Proxy Pass Rule
    # Maps http://your-server/wazuh-api/... -> https://127.0.0.1:55000/...
    ProxyPass "/wazuh-api/" "https://127.0.0.1:55000/"
    ProxyPassReverse "/wazuh-api/" "https://127.0.0.1:55000/"
    
    ErrorLog ${APACHE_LOG_DIR}/sentinel-error.log
    CustomLog ${APACHE_LOG_DIR}/sentinel-access.log combined
</VirtualHost>
```

---

## 🚀 4. Finalizing & Permissions

### 4.1 Set Permissions
Ensure Apache (www-data) works with the files:
```bash
sudo chown -R www-data:www-data /var/www/sentinel-node
sudo chmod -R 755 /var/www/sentinel-node
```

### 4.2 Enable the Site
Disable the default site (optional) and enable Sentinel Node:
```bash
sudo a2dissite 000-default.conf
sudo a2ensite sentinel.conf
```

### 4.3 Check Configuration & Restart
Verify there are no syntax errors:
```bash
sudo apache2ctl configtest
```
If you see `Syntax OK`, restart Apache:
```bash
sudo systemctl restart apache2
```

## 🔄 Maintenance

To update the application in the future:
```bash
cd /var/www/sentinel-node
# 1. Pull changes
git pull origin main

# 2. Rebuild
npm install
npm run build

# 3. Ensure permissions are still correct
sudo chown -R www-data:www-data /var/www/sentinel-node

# 4. Restart Apache (optional, mostly for config changes)
sudo systemctl reload apache2
```
