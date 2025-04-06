# Windows Agent Configuration Guide

The CertCop agent for Windows now features a graphical user interface to make configuration and deployment easier for system administrators. This document explains how to use the Windows agent UI.

## Features

- Automatic detection of CertCop server on the local network
- Easy configuration of API key and server URL
- Save configuration for future use
- One-click agent starting

## Installation

1. Download the Windows agent binary (`certcop-agent-windows-amd64.exe`) from the CertCop server.
2. Place the binary in your desired installation location (e.g., `C:\Program Files\CertCop\`).
3. Run the agent executable without any parameters to launch the configuration UI.

## Using the Configuration UI

### When the UI Appears

The configuration UI appears automatically when:
- The agent is run for the first time without a configuration file
- The configuration file exists but has an invalid or missing API key
- No command-line parameters are provided

### Configuration Steps

1. **Server URL**: The UI will attempt to auto-detect your CertCop server on the local network. If found, the server URL field will be pre-populated. You can adjust this if needed.

2. **API Key**: Enter your API key from the CertCop server. You can find your API key in the server UI under Account Settings.

3. **Save Configuration**: Click "Save Configuration" to store these settings in the agent-config.json file. This will allow the agent to start automatically on future runs.

4. **Start Agent**: Click "Start Agent" to begin the certificate discovery process immediately after configuration.

## Running as a Windows Service

To set up the CertCop agent as a Windows service:

1. Run the agent normally first to configure it through the UI.
2. Use a service manager like NSSM (Non-Sucking Service Manager) to create a Windows service:

   ```
   nssm install CertCopAgent "C:\path\to\certcop-agent-windows-amd64.exe"
   nssm set CertCopAgent AppParameters "--config agent-config.json"
   nssm start CertCopAgent
   ```

## Command Line Usage (Bypassing UI)

If you prefer to run the agent without the UI, you can:

1. Use command-line parameters:
   ```
   certcop-agent-windows-amd64.exe --apikey YOUR_API_KEY --server https://your-certcop-server.com
   ```

2. Create a valid agent-config.json file manually and use:
   ```
   certcop-agent-windows-amd64.exe --config path\to\agent-config.json
   ```

## Troubleshooting

- **Server Detection Issues**: If the UI cannot detect your CertCop server, enter the URL manually. Ensure your firewall allows traffic on the CertCop server port.
- **Configuration Errors**: Check the logs directory for detailed error messages if the agent fails to start after configuration.
- **API Key Validation**: Ensure your API key is active in the CertCop server.