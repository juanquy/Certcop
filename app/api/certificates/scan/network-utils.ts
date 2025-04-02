import net from 'net';
import tls, { TLSSocket } from 'tls';
import * as ipaddr from 'ipaddr.js';
import { promisify } from 'util';
import dns from 'dns';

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
 * @param host The hostname or IP address to check
 * @param port The port to check
 * @param timeoutMs Timeout in milliseconds
 * @returns A promise that resolves to true if the host is reachable
 */
/**
 * Extract certificate information from a TLS socket
 * @param cert The certificate object from the TLS socket
 * @returns Formatted certificate information
 */
function extractCertificateInfo(cert: any) {
  if (!cert) return null;
  
  try {
    // Extract subject and issuer information
    const subject = cert.subject || {};
    const issuer = cert.issuer || {};
    
    // Format subject name
    let subjectName = subject.CN || '';
    if (Array.isArray(subject.CN)) {
      subjectName = subject.CN[0];
    }
    
    // Format issuer name
    let issuerName = issuer.CN || '';
    if (Array.isArray(issuer.CN)) {
      issuerName = issuer.CN[0];
    }
    
    // Format organization
    let organization = subject.O || '';
    if (Array.isArray(subject.O)) {
      organization = subject.O[0];
    }
    
    // Parse dates
    const validFrom = new Date(cert.valid_from);
    const validTo = new Date(cert.valid_to);
    
    // Calculate days until expiration
    const now = new Date();
    const daysToExpiration = Math.ceil((validTo.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    
    // Determine status based on expiration
    let status = 'active';
    let message = '';
    
    if (daysToExpiration <= 0) {
      status = 'error';
      message = 'Certificate has expired';
    } else if (daysToExpiration <= 30) {
      status = 'warning';
      message = `Certificate expires in ${daysToExpiration} days`;
    }
    
    // Return formatted certificate information
    return {
      subject: subjectName,
      issuer: issuerName,
      organization,
      validFrom,
      validTo,
      fingerprint: cert.fingerprint,
      serialNumber: cert.serialNumber,
      daysToExpiration,
      status,
      message,
    };
  } catch (error) {
    console.error('Error extracting certificate info:', error);
    return null;
  }
}

/**
 * Check if a host has a valid SSL/TLS certificate on the specified port
 * @param host The hostname to check
 * @param port The port to check (default: 443)
 * @param timeoutMs Timeout in milliseconds
 * @returns Certificate information if found, null otherwise
 */
export async function checkCertificate(host: string, port = 443, timeoutMs = 5000): Promise<any> {
  // Clean the hostname
  let cleanHost = host;
  if (cleanHost.startsWith('http://')) cleanHost = cleanHost.substring(7);
  if (cleanHost.startsWith('https://')) cleanHost = cleanHost.substring(8);
  if (cleanHost.includes('/')) cleanHost = cleanHost.split('/')[0];
  
  console.log(`Checking SSL certificate for ${cleanHost}:${port}`);
  
  return new Promise(async (resolve) => {
    try {
      // Set a timeout to abort if it takes too long
      const timeoutId = setTimeout(() => {
        console.log(`Certificate check for ${cleanHost}:${port} timed out after ${timeoutMs}ms`);
        resolve(null);
      }, timeoutMs);
      
      // Create TLS connection to check the certificate
      const socket = tls.connect({
        host: cleanHost,
        port: port,
        rejectUnauthorized: false, // Allow self-signed certs
        servername: cleanHost, // For SNI support
        timeout: timeoutMs - 500, // Slightly shorter than our overall timeout
      }, () => {
        clearTimeout(timeoutId);
        
        try {
          const cert = socket.getPeerCertificate(true);
          
          // If the certificate is empty or invalid, return null
          if (!cert || Object.keys(cert).length === 0) {
            console.log(`No valid certificate found for ${cleanHost}:${port}`);
            socket.destroy();
            resolve(null);
            return;
          }
          
          console.log(`Found certificate for ${cleanHost}:${port} issued by ${cert.issuer?.CN || 'Unknown'}`);
          
          // Extract certificate information
          const certInfo = extractCertificateInfo(cert);
          socket.destroy();
          resolve(certInfo);
        } catch (error) {
          console.error(`Error getting certificate for ${cleanHost}:${port}:`, error);
          socket.destroy();
          resolve(null);
        }
      });
      
      // Handle connection errors
      socket.on('error', (error) => {
        clearTimeout(timeoutId);
        console.error(`TLS connection error for ${cleanHost}:${port}:`, error.message);
        socket.destroy();
        resolve(null);
      });
      
      // Handle timeout
      socket.on('timeout', () => {
        clearTimeout(timeoutId);
        console.log(`TLS connection to ${cleanHost}:${port} timed out`);
        socket.destroy();
        resolve(null);
      });
    } catch (error) {
      console.error(`Exception in checkCertificate for ${cleanHost}:${port}:`, error);
      resolve(null);
    }
  });
}

/**
 * Check if a host is reachable on a specific port using TCP connection
 * @param host The hostname or IP address to check
 * @param port The port to check
 * @param timeoutMs Timeout in milliseconds
 * @returns A promise that resolves to true if the host is reachable
 */
export async function isReachable(host: string, port: number, timeoutMs = 2000): Promise<boolean> {
  // Remove any protocol prefixes
  let cleanHost = host;
  if (cleanHost.startsWith('http://')) cleanHost = cleanHost.substring(7);
  if (cleanHost.startsWith('https://')) cleanHost = cleanHost.substring(8);
  
  // Remove any path components
  if (cleanHost.includes('/')) {
    cleanHost = cleanHost.split('/')[0];
  }
  
  console.log(`Checking reachability of ${cleanHost} on port ${port} with timeout ${timeoutMs}ms`);
  
  return new Promise<boolean>(resolve => {
    try {
      const socket = new net.Socket();
      let resolved = false;
      
      // Set timeout
      socket.setTimeout(timeoutMs);
      
      // Handle connection
      socket.on('connect', () => {
        console.log(`Successfully connected to ${cleanHost}:${port}`);
        if (!resolved) {
          resolved = true;
          socket.destroy();
          resolve(true);
        }
      });
      
      // Handle errors
      socket.on('error', (err) => {
        console.error(`Error connecting to ${cleanHost}:${port}:`, err.message);
        if (!resolved) {
          resolved = true;
          socket.destroy();
          resolve(false);
        }
      });
      
      // Handle timeout
      socket.on('timeout', () => {
        console.log(`Connection to ${cleanHost}:${port} timed out after ${timeoutMs}ms`);
        if (!resolved) {
          resolved = true;
          socket.destroy();
          resolve(false);
        }
      });
      
      // Try to connect
      console.log(`Attempting to connect to ${cleanHost}:${port}`);
      socket.connect(port, cleanHost);
      
      // Ensure we don't leave hanging connections
      setTimeout(() => {
        if (!resolved) {
          console.log(`Force closing connection to ${cleanHost}:${port} after timeout`);
          resolved = true;
          socket.destroy();
          resolve(false);
        }
      }, timeoutMs + 500); // Add 500ms buffer
    } catch (error) {
      console.error(`Exception in isReachable for ${cleanHost}:${port}:`, error);
      resolve(false);
    }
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
        // First check if the host is reachable on this port
        const reachable = await isReachable(host, port, timeoutMs);
        
        if (reachable) {
          // If reachable, perform a TLS handshake to extract certificate details
          const certInfo = await checkCertificate(host, port, timeoutMs * 2);
          
          if (certInfo) {
            // Add the certificate to the results
            results.push({
              host,
              port,
              status: certInfo.status || 'success',
              message: certInfo.message,
              certificate: {
                subject: { CN: certInfo.subject },
                issuer: { CN: certInfo.issuer },
                valid_from: certInfo.validFrom.toISOString(),
                valid_to: certInfo.validTo.toISOString(),
                fingerprint: certInfo.fingerprint,
                serialNumber: certInfo.serialNumber,
                organization: certInfo.organization
              }
            });
          } else {
            // Host is reachable but no certificate found
            results.push({
              host,
              port,
              status: 'warning',
              message: 'Host is reachable but no SSL/TLS certificate was found'
            });
          }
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