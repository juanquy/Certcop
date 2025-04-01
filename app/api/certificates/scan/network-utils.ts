import net from 'net';
import { TLSSocket } from 'tls';
import * as ipaddr from 'ipaddr.js';

/**
 * Utilities for network IP scanning
 */

// Type definitions
interface ScanOptions {
  timeoutMs?: number;
  concurrentLimit?: number;
  ports?: number[];
}

interface CertificateResult {
  host: string;
  port: number;
  status: 'success' | 'error' | 'warning';
  message?: string;
  certificate?: any;  // Certificate details
}

/**
 * Parse CIDR notation into a range of IP addresses
 * @param cidr CIDR notation (e.g., "192.168.1.0/24")
 * @returns An array of all IP addresses in the range
 */
export function parseCIDR(cidr: string): string[] {
  try {
    // Split CIDR into IP and prefix parts
    const [ipString, prefixString] = cidr.split('/');
    const prefix = parseInt(prefixString, 10);
    
    if (isNaN(prefix) || prefix < 0 || prefix > 32) {
      throw new Error(`Invalid CIDR prefix: ${prefixString}`);
    }
    
    // Parse IP address
    const ip = ipaddr.parse(ipString);
    if (ip.kind() !== 'ipv4') {
      throw new Error('Only IPv4 addresses are supported');
    }
    
    // Calculate the first and last IP address in the range
    const ipInt = ip.toByteArray().reduce((acc, byte, i) => acc + (byte << (8 * (3 - i))), 0);
    const maskInt = 0xffffffff << (32 - prefix);
    const networkInt = ipInt & maskInt;
    const broadcastInt = networkInt | (~maskInt & 0xffffffff);
    
    // Generate all IP addresses in the range
    const ips: string[] = [];
    for (let i = networkInt + 1; i < broadcastInt; i++) {
      const octet1 = (i >> 24) & 0xff;
      const octet2 = (i >> 16) & 0xff;
      const octet3 = (i >> 8) & 0xff;
      const octet4 = i & 0xff;
      ips.push(`${octet1}.${octet2}.${octet3}.${octet4}`);
    }
    
    return ips;
  } catch (error) {
    console.error('Error parsing CIDR:', error);
    return [];
  }
}

/**
 * Parse an IP range (e.g., "192.168.1.1-192.168.1.10")
 * @param range IP range in the format "start-end"
 * @returns An array of all IP addresses in the range
 */
export function parseIPRange(range: string): string[] {
  try {
    // Check if it's a range format (contains a dash)
    if (!range.includes('-')) {
      // If it's a single IP, return it as is
      return [range];
    }
    
    // Split into start and end IPs
    const [startIP, endIP] = range.split('-');
    
    // Parse start IP
    const startParts = startIP.split('.').map(part => parseInt(part, 10));
    if (startParts.length !== 4 || startParts.some(part => isNaN(part) || part < 0 || part > 255)) {
      throw new Error(`Invalid start IP: ${startIP}`);
    }
    
    // Parse end IP
    const endParts = endIP.split('.').map(part => parseInt(part, 10));
    if (endParts.length !== 4 || endParts.some(part => isNaN(part) || part < 0 || part > 255)) {
      throw new Error(`Invalid end IP: ${endIP}`);
    }
    
    // Calculate the start and end IP as integers
    const startInt = startParts.reduce((acc, part, i) => acc + (part << (8 * (3 - i))), 0);
    const endInt = endParts.reduce((acc, part, i) => acc + (part << (8 * (3 - i))), 0);
    
    if (startInt > endInt) {
      throw new Error('Start IP is greater than end IP');
    }
    
    // Generate all IP addresses in the range
    const ips: string[] = [];
    for (let i = startInt; i <= endInt; i++) {
      const octet1 = (i >> 24) & 0xff;
      const octet2 = (i >> 16) & 0xff;
      const octet3 = (i >> 8) & 0xff;
      const octet4 = i & 0xff;
      ips.push(`${octet1}.${octet2}.${octet3}.${octet4}`);
    }
    
    return ips;
  } catch (error) {
    console.error('Error parsing IP range:', error);
    return [];
  }
}

/**
 * Parse any IP notation (single IP, CIDR, or range)
 * @param notation IP notation (single IP, CIDR, or range)
 * @returns An array of IP addresses
 */
export function parseIPNotation(notation: string): string[] {
  if (notation.includes('/')) {
    return parseCIDR(notation);
  } else if (notation.includes('-')) {
    return parseIPRange(notation);
  } else {
    return [notation]; // Single IP
  }
}

/**
 * Create a promise that resolves after a specified timeout
 * @param ms Timeout in milliseconds
 * @returns A promise that resolves after the timeout
 */
function createTimeout(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Check if a host is reachable on a specific port
 * @param host The IP address to check
 * @param port The port to check
 * @param timeoutMs Timeout in milliseconds
 * @returns A promise that resolves to true if the host is reachable
 */
export async function isReachable(host: string, port: number, timeoutMs = 2000): Promise<boolean> {
  return new Promise<boolean>(resolve => {
    const socket = new net.Socket();
    let resolved = false;
    
    // Set timeout
    socket.setTimeout(timeoutMs);
    
    // Handle connection
    socket.on('connect', () => {
      resolved = true;
      socket.destroy();
      resolve(true);
    });
    
    // Handle errors
    socket.on('error', () => {
      if (!resolved) {
        resolved = true;
        socket.destroy();
        resolve(false);
      }
    });
    
    // Handle timeout
    socket.on('timeout', () => {
      if (!resolved) {
        resolved = true;
        socket.destroy();
        resolve(false);
      }
    });
    
    // Try to connect
    socket.connect(port, host);
  });
}

/**
 * Scan a network range for certificates on multiple ports
 * @param notation IP notation (CIDR, range, or single IP)
 * @param options Scan options (timeout, concurrency, ports)
 * @returns A promise that resolves to the scan results
 */
export async function scanNetwork(
  notation: string,
  options: ScanOptions = {}
): Promise<CertificateResult[]> {
  // Default options
  const {
    timeoutMs = 2000,
    concurrentLimit = 50,
    ports = [443] // Default to HTTPS port
  } = options;
  
  // Parse the IP notation
  const hosts = parseIPNotation(notation);
  
  // Prepare results array
  const results: CertificateResult[] = [];
  
  // Create a semaphore for concurrency control
  let activeTasks = 0;
  const semaphore = {
    async acquire() {
      while (activeTasks >= concurrentLimit) {
        await createTimeout(100);
      }
      activeTasks++;
    },
    release() {
      activeTasks--;
    }
  };
  
  // Define a function to scan a single host on all ports
  async function scanHost(host: string): Promise<void> {
    for (const port of ports) {
      try {
        // Check if the host is reachable on this port
        const reachable = await isReachable(host, port, timeoutMs);
        
        if (reachable) {
          // In a real implementation, we would perform a TLS handshake and extract certificate details
          // For now, we simulate finding a certificate with mock data
          results.push({
            host,
            port,
            status: 'success',
            certificate: {
              subject: { CN: `${host}:${port}` },
              issuer: { CN: 'Mock CA' },
              valid_from: new Date().toISOString(),
              valid_to: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
              fingerprint: 'aa:bb:cc:dd:ee:ff:00:11:22:33:44:55:66:77:88:99',
              serialNumber: '1234567890',
            }
          });
        }
      } catch (error) {
        console.error(`Error scanning ${host}:${port}:`, error);
        results.push({
          host,
          port,
          status: 'error',
          message: error instanceof Error ? error.message : 'Unknown error'
        });
      }
    }
  }
  
  // Scan all hosts concurrently
  const tasks = hosts.map(async (host) => {
    await semaphore.acquire();
    try {
      await scanHost(host);
    } finally {
      semaphore.release();
    }
  });
  
  // Wait for all scans to complete
  await Promise.all(tasks);
  
  return results;
}