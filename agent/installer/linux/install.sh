#!/bin/bash
#
# CertCop Agent Installer for Linux
# Version 1.1.0
#

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Default values
INSTALL_DIR="/opt/certcop"
BIN_DIR="/usr/local/bin"
CONFIG_DIR="/etc/certcop"
LOG_DIR="/var/log/certcop"
SERVICE_USER="certcop"
AGENT_NAME="certcop-agent"
CREATE_SERVICE=true
AUTO_START=false
API_KEY=""
SERVER_URL=""
AUTO_DETECT=true

# Banner
echo -e "${GREEN}"
echo "  ______           __  ______            "
echo " / ____/__  _____/ /_/ ____/___  ____  "
echo "/ /   / _ \/ ___/ __/ /   / __ \/ __ \ "
echo "/ /___/  __/ /  / /_/ /___/ /_/ / /_/ / "
echo "\____/\___/_/   \__/\____/\____/ .___/  "
echo "                              /_/       "
echo -e "${NC}"
echo "CertCop Agent Installer for Linux - Version 1.1.0"
echo "======================================================"
echo

# Function to check if command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Function to display help
show_help() {
    echo "Usage: $0 [OPTIONS]"
    echo
    echo "Options:"
    echo "  --help                 Show this help message"
    echo "  --install-dir DIR      Installation directory (default: /opt/certcop)"
    echo "  --config-dir DIR       Configuration directory (default: /etc/certcop)"
    echo "  --log-dir DIR          Log directory (default: /var/log/certcop)"
    echo "  --api-key KEY          API key for CertCop server"
    echo "  --server-url URL       CertCop server URL"
    echo "  --no-auto-detect       Disable automatic server detection"
    echo "  --no-service           Do not install systemd service"
    echo "  --auto-start           Start the service after installation"
    echo "  --agent-name NAME      Custom agent name (default: certcop-agent)"
    echo
    exit 0
}

# Parse command line arguments
while [[ $# -gt 0 ]]; do
    case "$1" in
        --help)
            show_help
            ;;
        --install-dir)
            INSTALL_DIR="$2"
            shift 2
            ;;
        --config-dir)
            CONFIG_DIR="$2"
            shift 2
            ;;
        --log-dir)
            LOG_DIR="$2"
            shift 2
            ;;
        --api-key)
            API_KEY="$2"
            shift 2
            ;;
        --server-url)
            SERVER_URL="$2"
            AUTO_DETECT=false
            shift 2
            ;;
        --no-auto-detect)
            AUTO_DETECT=false
            shift
            ;;
        --no-service)
            CREATE_SERVICE=false
            shift
            ;;
        --auto-start)
            AUTO_START=true
            shift
            ;;
        --agent-name)
            AGENT_NAME="$2"
            shift 2
            ;;
        *)
            echo -e "${RED}Unknown option: $1${NC}"
            echo "Use --help for usage information."
            exit 1
            ;;
    esac
done

# Check if running as root
if [[ $EUID -ne 0 ]]; then
    echo -e "${RED}This script must be run as root${NC}"
    echo "Please run with sudo or as root user."
    exit 1
fi

echo -e "${YELLOW}[1/6] Checking system requirements...${NC}"

# Check if systemd is available if service creation is requested
if $CREATE_SERVICE; then
    if ! command_exists systemctl; then
        echo -e "${RED}systemd is not available on this system${NC}"
        echo "Cannot create service. Please use --no-service option."
        exit 1
    fi
fi

# Create directories
echo -e "${YELLOW}[2/6] Creating directories...${NC}"
mkdir -p "$INSTALL_DIR/bin"
mkdir -p "$CONFIG_DIR"
mkdir -p "$LOG_DIR"

# Create user if it doesn't exist
if ! id -u "$SERVICE_USER" &>/dev/null; then
    echo -e "${YELLOW}Creating service user: $SERVICE_USER${NC}"
    useradd -r -s /bin/false -d "$INSTALL_DIR" -c "CertCop Agent Service Account" "$SERVICE_USER"
fi

# Copy agent binary
echo -e "${YELLOW}[3/6] Installing agent binary...${NC}"
cp certcop-agent-linux-amd64 "$INSTALL_DIR/bin/certcop-agent"
chmod +x "$INSTALL_DIR/bin/certcop-agent"
ln -sf "$INSTALL_DIR/bin/certcop-agent" "$BIN_DIR/certcop-agent"

# Set permissions
chown -R "$SERVICE_USER:$SERVICE_USER" "$INSTALL_DIR"
chown -R "$SERVICE_USER:$SERVICE_USER" "$CONFIG_DIR"
chown -R "$SERVICE_USER:$SERVICE_USER" "$LOG_DIR"
chmod 750 "$CONFIG_DIR"

# Create configuration
echo -e "${YELLOW}[4/6] Creating configuration...${NC}"

# Auto-detect server if enabled
if $AUTO_DETECT && [[ -z "$SERVER_URL" ]]; then
    echo "Attempting to auto-detect CertCop server..."
    
    # Try cloud endpoint first
    if curl -s --connect-timeout 2 https://certcop.freshbest.ai/api/status &>/dev/null; then
        SERVER_URL="https://certcop.freshbest.ai"
        echo -e "${GREEN}Detected cloud server: $SERVER_URL${NC}"
    else
        # Try to find server on local network
        echo "Checking local network for CertCop server..."
        
        # Try to find CertCop server on common local addresses
        for subnet in "192.168.1" "192.168.0" "10.0.0" "10.0.1"; do
            for i in {1..20}; do
                host="$subnet.$i"
                for port in 3000 80 443; do
                    if timeout 0.2 bash -c "cat < /dev/null > /dev/tcp/$host/$port" 2>/dev/null; then
                        if port == 443; then
                            protocol="https"
                        else
                            protocol="http"
                        fi
                        
                        # Try to validate this is actually a CertCop server
                        if curl -s --connect-timeout 1 "$protocol://$host:$port/api/status" | grep -q "CertCop"; then
                            SERVER_URL="$protocol://$host:$port"
                            echo -e "${GREEN}Detected local CertCop server: $SERVER_URL${NC}"
                            break 3
                        fi
                    fi
                done
            done
        done
    fi
    
    # If still no server URL, use default
    if [[ -z "$SERVER_URL" ]]; then
        SERVER_URL="https://certcop.freshbest.ai"
        echo -e "${YELLOW}No server detected. Using default: $SERVER_URL${NC}"
    fi
fi

# If still no API key, prompt for it
if [[ -z "$API_KEY" ]]; then
    echo -e "${YELLOW}Please enter your CertCop API key:${NC}"
    read -r API_KEY
    
    if [[ -z "$API_KEY" ]]; then
        echo -e "${RED}API key is required.${NC}"
        echo "You can run the agent manually with: certcop-agent --apikey YOUR_API_KEY"
        API_KEY="YOUR_API_KEY_HERE"
    fi
fi

# Create config file
if [[ ! -f "$CONFIG_DIR/agent-config.json" ]]; then
    cat > "$CONFIG_DIR/agent-config.json" << EOF
{
  "serverUrl": "$SERVER_URL",
  "apiKey": "$API_KEY",
  "agentName": "$AGENT_NAME",
  "scanInterval": 60,
  "discoveryPaths": [
    "localhost",
    "$(hostname -I | cut -d' ' -f1)/24"
  ],
  "scanPorts": [443, 8443, 4443],
  "logLevel": "info",
  "autoUpdate": true,
  "updateChannel": "stable",
  "proxyUrl": ""
}
EOF

    # Secure config file
    chmod 600 "$CONFIG_DIR/agent-config.json"
    chown "$SERVICE_USER:$SERVICE_USER" "$CONFIG_DIR/agent-config.json"
    
    echo -e "${GREEN}Created configuration file: $CONFIG_DIR/agent-config.json${NC}"
else
    echo -e "${YELLOW}Configuration file already exists. Not overwriting.${NC}"
fi

# Create systemd service
if $CREATE_SERVICE; then
    echo -e "${YELLOW}[5/6] Creating systemd service...${NC}"
    
    cat > /etc/systemd/system/certcop-agent.service << EOF
[Unit]
Description=CertCop Agent - Certificate Discovery and Monitoring
After=network.target

[Service]
Type=simple
User=$SERVICE_USER
Group=$SERVICE_USER
ExecStart=$INSTALL_DIR/bin/certcop-agent --config $CONFIG_DIR/agent-config.json
Restart=on-failure
RestartSec=10
WorkingDirectory=$INSTALL_DIR
StandardOutput=append:$LOG_DIR/certcop-agent.log
StandardError=append:$LOG_DIR/certcop-agent.log

# Security hardening
ProtectSystem=full
PrivateTmp=true
NoNewPrivileges=true
ReadWritePaths=$LOG_DIR
ReadOnlyPaths=$CONFIG_DIR

[Install]
WantedBy=multi-user.target
EOF

    systemctl daemon-reload
    systemctl enable certcop-agent.service
    
    echo -e "${GREEN}Created and enabled systemd service: certcop-agent${NC}"
    
    # Start service if requested
    if $AUTO_START; then
        echo -e "${YELLOW}[6/6] Starting service...${NC}"
        systemctl start certcop-agent.service
        
        # Check if service started successfully
        if systemctl is-active --quiet certcop-agent.service; then
            echo -e "${GREEN}Service started successfully.${NC}"
        else
            echo -e "${RED}Failed to start service.${NC}"
            echo "Check logs with: journalctl -u certcop-agent.service"
        fi
    else
        echo -e "${YELLOW}[6/6] Service installation complete.${NC}"
        echo "To start the service, run: sudo systemctl start certcop-agent"
    fi
else
    echo -e "${YELLOW}[5/6] Skipping service creation.${NC}"
    echo -e "${YELLOW}[6/6] Installation complete.${NC}"
fi

echo
echo -e "${GREEN}CertCop Agent has been installed successfully!${NC}"
echo
echo "Configuration file: $CONFIG_DIR/agent-config.json"
echo "Log directory: $LOG_DIR"
echo "Binary location: $BIN_DIR/certcop-agent"
echo
echo "To run the agent manually:"
echo "  $BIN_DIR/certcop-agent --config $CONFIG_DIR/agent-config.json"
echo

if $CREATE_SERVICE; then
    echo "To manage the service:"
    echo "  Start: sudo systemctl start certcop-agent"
    echo "  Stop: sudo systemctl stop certcop-agent"
    echo "  Check status: sudo systemctl status certcop-agent"
    echo "  View logs: sudo journalctl -u certcop-agent"
fi

exit 0