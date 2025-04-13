#\!/bin/bash
#
# CertCop Agent Installer for Linux
# Version 1.1.0
#

# ANSI colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${GREEN}
  ______           __  ______            
 / ____/__  _____/ /_/ ____/___  ____  
/ /   / _ \/ ___/ __/ /   / __ \/ __ \ 
/ /___/  __/ /  / /_/ /___/ /_/ / /_/ / 
\____/\___/_/   \__/\____/\____/ .___/  
                              /_/       
${NC}"
echo "CertCop Agent Installer for Linux - Version 1.1.0"
echo "======================================================="
echo

# Check if running as root
if [ "$(id -u)" -ne 0 ]; then
    echo -e "${RED}Error: This script needs to be run as root (sudo).${NC}"
    exit 1
fi

# Determine system type
if [ -f /etc/debian_version ]; then
    SYSTEM_TYPE="debian"
    echo -e "${GREEN}Detected Debian-based system.${NC}"
elif [ -f /etc/redhat-release ]; then
    SYSTEM_TYPE="redhat"
    echo -e "${GREEN}Detected RedHat-based system.${NC}"
else
    SYSTEM_TYPE="other"
    echo -e "${YELLOW}Could not determine Linux distribution, proceeding with generic installation.${NC}"
fi

# Extract files from the installer if this is a self-extracting archive
# For this simple script, we're just going to copy from the current directory

# Installation directories
INSTALL_DIR="/opt/certcop/bin"
CONFIG_DIR="/etc/certcop"
LOG_DIR="/var/log/certcop"
SERVICE_FILE="/etc/systemd/system/certcop-agent.service"

# Create directories
echo -e "${YELLOW}Creating installation directories...${NC}"
mkdir -p "$INSTALL_DIR"
mkdir -p "$CONFIG_DIR"
mkdir -p "$LOG_DIR"

# Copy the binary
echo -e "${YELLOW}Installing agent binary...${NC}"
cp "$(dirname "$0")/certcop-agent-linux-amd64" "$INSTALL_DIR/certcop-agent"
chmod +x "$INSTALL_DIR/certcop-agent"

# Create a symlink
ln -sf "$INSTALL_DIR/certcop-agent" /usr/local/bin/certcop-agent

# Prompt for configuration
echo -e "${YELLOW}Configuring the agent...${NC}"
read -p "Enter your CertCop server URL [https://certcop.freshbest.ai]: " SERVER_URL
SERVER_URL=${SERVER_URL:-https://certcop.freshbest.ai}

read -p "Enter your API key: " API_KEY
if [ -z "$API_KEY" ]; then
    echo -e "${RED}API key is required. Installation aborted.${NC}"
    exit 1
fi

read -p "Enter a name for this agent [$(hostname)]: " AGENT_NAME
AGENT_NAME=${AGENT_NAME:-$(hostname)}

# Create the configuration file
echo -e "${YELLOW}Creating configuration file...${NC}"
cat > "$CONFIG_DIR/agent-config.json" << CONF
{
  "serverUrl": "$SERVER_URL",
  "apiKey": "$API_KEY",
  "agentName": "$AGENT_NAME",
  "scanInterval": 60,
  "discoveryPaths": [
    "localhost",
    "example.com"
  ],
  "logLevel": "info",
  "autoUpdate": true,
  "updateChannel": "stable"
}
CONF

# Set permissions
chmod 600 "$CONFIG_DIR/agent-config.json"

# Create a systemd service file
echo -e "${YELLOW}Setting up systemd service...${NC}"
cat > "$SERVICE_FILE" << SERVICE
[Unit]
Description=CertCop Agent
After=network.target

[Service]
Type=simple
ExecStart=$INSTALL_DIR/certcop-agent -config $CONFIG_DIR/agent-config.json
Restart=on-failure
RestartSec=10
User=root
Group=root

[Install]
WantedBy=multi-user.target
SERVICE

# Enable and start the service
echo -e "${YELLOW}Enabling and starting the service...${NC}"
systemctl daemon-reload
systemctl enable certcop-agent
systemctl start certcop-agent

# Check if service started correctly
if systemctl is-active --quiet certcop-agent; then
    echo -e "${GREEN}CertCop Agent has been installed and started successfully\!${NC}"
else
    echo -e "${RED}Warning: Service did not start correctly. Check status with: systemctl status certcop-agent${NC}"
fi

echo
echo -e "${GREEN}Installation completed.${NC}"
echo "- Configuration file: $CONFIG_DIR/agent-config.json"
echo "- Agent binary: $INSTALL_DIR/certcop-agent"
echo "- Service: certcop-agent"
echo
echo "You can manage the service with:"
echo "  - systemctl status certcop-agent"
echo "  - systemctl start certcop-agent"
echo "  - systemctl stop certcop-agent"
echo
echo -e "${GREEN}Thank you for using CertCop\!${NC}"
