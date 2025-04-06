# CertCop Agent Installers

CertCop now provides easy-to-use installers for both Windows and Linux platforms. These installers automate the deployment process, making it simple to set up certificate monitoring agents across your infrastructure.

## Windows Installer

The Windows installer provides a graphical setup wizard that handles:

- Installation to a proper system location (`C:\Program Files\CertCop\`)
- Automatic server detection
- API key configuration via GUI
- Windows service setup
- Firewall configuration

### Installation Steps

1. **Download** the Windows installer (`certcop-agent-setup.exe`) from the CertCop server.

2. **Run the installer** with administrator privileges:
   - Right-click the installer → "Run as Administrator"
   - Follow the setup wizard instructions

3. **Configure** the agent during setup:
   - Enter your API key (available from the CertCop dashboard)
   - The agent will automatically detect your CertCop server or you can enter the URL manually

4. **Service Options**:
   - Install as Windows service (recommended)
   - Start the service after installation

### Post-Installation

After installation, you can:

- Run the agent via Start Menu → CertCop → CertCop Agent
- Configure the agent manually by editing `C:\Program Files\CertCop\agent-config.json`
- Manage the service via Services console (`services.msc`)

## Linux Installer

For Linux systems, we provide multiple installation options:

1. **Self-extracting installer script** (works on most distributions)
2. **DEB package** (for Debian, Ubuntu, and derivatives)
3. **RPM package** (for Red Hat, CentOS, Fedora, and derivatives)

All installers handle:
- Installation to standard system locations (`/opt/certcop/bin/`, `/etc/certcop/`)
- Creation of a dedicated service user account
- systemd service configuration
- Automatic server detection
- Proper file permissions

### Installation Steps

#### Self-extracting installer

```bash
# Download the installer
wget https://your-certcop-server.com/downloads/certcop-agent-linux-installer.sh

# Make it executable
chmod +x certcop-agent-linux-installer.sh

# Run the installer
sudo ./certcop-agent-linux-installer.sh

# Optionally specify parameters
sudo ./certcop-agent-linux-installer.sh --api-key YOUR_API_KEY --auto-start
```

#### DEB package (Debian/Ubuntu)

```bash
# Download the package
wget https://your-certcop-server.com/downloads/certcop-agent_1.1.0_amd64.deb

# Install the package
sudo apt install ./certcop-agent_1.1.0_amd64.deb

# Configure and start
sudo nano /etc/certcop/agent-config.json  # Edit configuration
sudo systemctl start certcop-agent        # Start the service
```

#### RPM package (RHEL/CentOS/Fedora)

```bash
# Download the package
wget https://your-certcop-server.com/downloads/certcop-agent-1.1.0-1.x86_64.rpm

# Install the package
sudo yum install ./certcop-agent-1.1.0-1.x86_64.rpm

# Configure and start
sudo nano /etc/certcop/agent-config.json  # Edit configuration
sudo systemctl start certcop-agent        # Start the service
```

### Post-Installation

After installation, you can:

- Check service status: `systemctl status certcop-agent`
- View logs: `journalctl -u certcop-agent` or check `/var/log/certcop/certcop-agent.log`
- Modify configuration: `/etc/certcop/agent-config.json`

## Automatic Server Detection

Both Windows and Linux agents include automatic CertCop server detection:

1. **Cloud First**: The agents first try to connect to the cloud endpoint at `https://certcop.freshbest.ai`

2. **Local Network Discovery**: If the cloud connection fails, the agents scan the local network for CertCop servers

3. **Multiple Network Support**: The agents check all local subnets to find CertCop servers

This makes deployment much easier as administrators don't need to manually specify the server URL in most cases.

## Customizing Agent Configuration

After installation, you can customize the agent's behavior by editing the configuration file:

- **Windows**: `C:\Program Files\CertCop\agent-config.json`
- **Linux**: `/etc/certcop/agent-config.json`

Common customization options:

```json
{
  "scanInterval": 60,          // Interval between scans in minutes
  "discoveryPaths": [          // Networks/hosts to scan
    "localhost",
    "192.168.1.0/24",
    "10.0.0.0/24"
  ],
  "scanPorts": [443, 8443],    // Ports to check for SSL/TLS
  "logLevel": "info",          // Log level (debug, info, warn, error)
  "autoUpdate": true           // Automatic updates
}
```

## Troubleshooting Installation

### Windows

- **Service fails to start**: Check Windows Event Viewer for details
- **Configuration issues**: Ensure the API key is correct in the configuration file
- **Network scanning**: Check Windows Firewall to ensure outbound connections are allowed

### Linux

- **Service fails to start**: Check logs with `journalctl -u certcop-agent`
- **Permission issues**: Ensure `/etc/certcop/agent-config.json` is owned by the `certcop` user
- **Dependencies**: Ensure `curl` and `ca-certificates` packages are installed

## Uninstallation

### Option 1: Using the --uninstall Command (Recommended)

Both Windows and Linux agents now support a built-in uninstall command:

**Windows:**
```bash
# Run as Administrator
"C:\Program Files\CertCop\certcop-agent.exe" --uninstall
```

**Linux:**
```bash
sudo /opt/certcop/bin/certcop-agent --uninstall
```

This command will:
1. Notify the CertCop server that the agent is being uninstalled
2. Stop and remove the service
3. Clean up all installation files and directories
4. Remove the dedicated user (on Linux)

### Option 2: Using Standard Package Managers

### Windows

1. Open Control Panel → Programs → Uninstall a program
2. Select "CertCop Agent" and click Uninstall
3. Follow the uninstallation wizard

### Linux

**DEB-based systems:**
```bash
sudo apt remove certcop-agent
```

**RPM-based systems:**
```bash
sudo yum remove certcop-agent
```

### Option 3: Manual Removal

**Linux manual removal:**
```bash
sudo systemctl stop certcop-agent
sudo systemctl disable certcop-agent
sudo rm -f /etc/systemd/system/certcop-agent.service
sudo rm -rf /opt/certcop
sudo rm -rf /etc/certcop
sudo rm -f /usr/local/bin/certcop-agent
sudo userdel certcop
```

**Windows manual removal:**
```bash
# Stop and remove service
sc stop CertCopAgent
sc delete CertCopAgent

# Remove installation directory
rmdir /s /q "C:\Program Files\CertCop"
```