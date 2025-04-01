# Network IP Range Scanning in CertCop

CertCop provides a powerful feature for discovering SSL/TLS certificates across entire network ranges using CIDR notation or IP ranges. This document explains how to use this feature and its technical implementation.

## Overview

Network range scanning allows you to:

- Scan entire subnets using CIDR notation (e.g., 192.168.1.0/24)
- Discover certificates on private networks
- Find all SSL/TLS-enabled services on your network
- Detect internal, self-signed, or expired certificates

## Using Network Range Scanning

### Web UI Scanning

1. Navigate to Certificates > Add > Certificate Scanner
2. Select "Network Range (IP)" as the scan type
3. Enter a network range in CIDR notation (e.g., 192.168.1.0/24) or IP range (e.g., 10.0.0.1-10.0.0.10)
4. Configure ports to scan (default: 443)
5. Click "Start Scan"

### Scan Options

- **IP Range**: Enter a subnet in CIDR notation (e.g., 192.168.1.0/24) or an IP range (e.g., 10.0.0.1-10.0.0.10)
- **Ports**: Comma-separated list of ports to scan (e.g., 443,8443,9443)
- **Tags**: Add tags to categorize discovered certificates

### Scan Limitations

- Web UI scanning is limited to a maximum of 256 IP addresses per scan for performance reasons
- For larger networks, use the agent-based scanning approach
- Scanning very large networks may take significant time

## Agent-Based Scanning

For larger networks or continuous monitoring, you can use the agent-based approach:

1. Deploy the CertCop agent on your network
2. Configure the agent with CIDR ranges to scan in `agent-config.json`:
   ```json
   {
     "discoveryPaths": [
       "192.168.1.0/24",
       "10.0.0.0/16"
     ],
     "scanPorts": [443, 8443, 4443]
   }
   ```
3. The agent will continuously scan these networks and report certificates to your CertCop server

## Technical Implementation

### CIDR Notation Support

CertCop supports Classless Inter-Domain Routing (CIDR) notation for defining network ranges:

- `192.168.1.0/24`: A standard /24 network with 254 host addresses
- `10.0.0.0/16`: A large /16 network with 65,534 host addresses
- `172.16.0.0/12`: A private network range with 1,048,574 host addresses

### IP Range Notation

Alternatively, you can specify an explicit range:

- `192.168.1.1-192.168.1.10`: Scan 10 specific IP addresses
- `10.0.0.1-10.0.0.100`: Scan 100 specific IP addresses

### Scanning Process

1. The network range is parsed into individual IP addresses
2. Each IP is scanned on the specified ports
3. For each accessible endpoint, a TLS handshake is attempted
4. If successful, the certificate information is extracted and validated
5. Discovered certificates are presented in the scan results

### Performance Optimization

The scanner uses several optimizations:

- Concurrent scanning with controlled parallelism
- Connection timeouts to quickly skip non-responsive hosts
- Efficient IP address iteration
- Rate limiting to prevent network congestion

## Security Considerations

When using network scanning:

- Ensure you have proper authorization to scan the network
- Be aware that scanning may trigger security alerts
- Consider using the agent for internal networks behind firewalls
- Avoid scanning public networks or IP ranges you don't own

## Deployment Considerations

For on-premises deployments:

- The CertCop server should have network access to all scanned ranges
- For air-gapped networks, deploy the agent within the network
- Configure firewall rules to allow the necessary connections
- Use appropriate authentication to secure scan results

## Troubleshooting

Common issues:

- **Scan times out**: Reduce the network range size or increase the scan timeout
- **Missing certificates**: Verify ports are correct and hosts are reachable
- **No certificates found**: Check network connectivity and firewall rules
- **Scan errors**: Check logs for detailed error messages