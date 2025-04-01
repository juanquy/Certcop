# CertCop Agent

The CertCop Agent is a lightweight Go application that discovers and monitors SSL/TLS certificates across your infrastructure, sending the data back to your CertCop server.

## Features

- Automatic certificate discovery on specified hosts and networks
- Secure communication with the CertCop server
- Periodic certificate scanning and reporting
- Cross-platform support (Linux, Windows, macOS)
- Low resource utilization

## Building the Agent

### Prerequisites

- Go 1.18 or higher
- Internet connection (for downloading dependencies)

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

### Windows Service

Use [nssm](https://nssm.cc/) to create a Windows service:

```
nssm install CertCopAgent c:\path\to\certcop-agent-windows-amd64.exe
nssm set CertCopAgent AppParameters --config c:\path\to\agent-config.json
nssm start CertCopAgent
```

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