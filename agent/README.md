# CertCop Agent

The CertCop Agent is a lightweight Go application that discovers and monitors SSL/TLS certificates across your infrastructure, sending the data back to your CertCop server.

## Features

- Automatic certificate discovery on specified hosts and networks
- Secure communication with the CertCop server
- Periodic certificate scanning and reporting
- Cross-platform support (Linux, Windows, macOS)
- Windows GUI for easy configuration
- Automatic server detection on local networks
- Low resource utilization

## Building the Agent

### Prerequisites

- Go 1.18 or higher
- Internet connection (for downloading dependencies)
- For Windows UI: golang.org/x/sys/windows package

### Build Instructions

1. Clone the repository:
   ```bash
   git clone https://github.com/yourusername/certcop.git
   cd certcop/agent
   ```

2. Build the agent:
   ```bash
   # For the current platform
   go build -o certcop-agent

   # For Linux
   GOOS=linux GOARCH=amd64 go build -o certcop-agent-linux-amd64

   # For Windows
   GOOS=windows GOARCH=amd64 go build -o certcop-agent-windows-amd64.exe

   # For macOS
   GOOS=darwin GOARCH=amd64 go build -o certcop-agent-darwin-amd64
   ```

## Configuration

Create a configuration file named `agent-config.json` with the following structure:

```json
{
  "serverUrl": "http://your-certcop-server:3000",
  "apiKey": "YOUR_API_KEY_FROM_CERTCOP_SERVER",
  "agentName": "certcop-agent-primary",
  "scanInterval": 60,
  "discoveryPaths": [
    "localhost",
    "example.com",
    "192.168.1.0/24"
  ],
  "logLevel": "info"
}
```

## Running the Agent

### Using Configuration File

```bash
./certcop-agent --config agent-config.json
```

### Using Command Line Parameters

```bash
./certcop-agent --server http://your-certcop-server:3000 --apikey YOUR_API_KEY --name "Production Agent"
```

## Deployment Options

### Linux Systemd Service

Create a systemd service file at `/etc/systemd/system/certcop-agent.service`:

```
[Unit]
Description=CertCop Agent
After=network.target

[Service]
Type=simple
User=certcop
ExecStart=/path/to/certcop-agent --config /path/to/agent-config.json
Restart=on-failure
RestartSec=10

[Install]
WantedBy=multi-user.target
```

Enable and start the service:

```bash
sudo systemctl enable certcop-agent
sudo systemctl start certcop-agent
```

### Windows UI

The Windows version of the CertCop Agent includes a graphical user interface for configuration. This UI appears automatically when:

1. The agent is not configured (no valid agent-config.json or missing API key)
2. No command-line configuration parameters are provided
3. The agent is running on Windows

#### UI Features:

- Auto-detection of CertCop server on local network
- Form for entering API key and server URL
- Configuration saving
- One-click agent starting

To use the agent with the UI, simply run the agent without parameters:

```
certcop-agent-windows-amd64.exe
```

The configuration window will appear, allowing you to:
- Enter your API key
- Select or modify the server URL (auto-detected when possible)
- Save the configuration for future use
- Start the agent directly

![CertCop Agent Windows UI](./docs/agent-windows-ui.png)
*Note: Screenshot will be available once the UI is built and tested*

### Windows Service

To set up the CertCop Agent as a Windows service, you can:

1. First run the agent normally to use the UI for initial configuration:
   ```
   certcop-agent-windows-amd64.exe
   ```

2. Configure the agent through the UI and click "Save Configuration" to create the agent-config.json file

3. Use [nssm](https://nssm.cc/) to create a Windows service pointing to the configured agent:
   ```
   nssm install CertCopAgent c:\path\to\certcop-agent-windows-amd64.exe
   nssm set CertCopAgent AppParameters --config c:\path\to\agent-config.json
   nssm start CertCopAgent
   ```

This approach ensures your service uses the properly configured settings from the UI.

## Troubleshooting

- **Connection issues**: Ensure the server URL is correct and the server is reachable from the agent
- **Authentication failures**: Verify your API key is correct and active in the CertCop server
- **Scanning failures**: Check network connectivity to the hosts being scanned
- **Agent not appearing in CertCop**: Ensure the agent registration was successful

## Security Recommendations

- Use HTTPS for the CertCop server URL
- Regularly rotate the API key
- Run the agent with minimal privileges
- Use network segmentation to limit agent access to only necessary hosts