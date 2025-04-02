import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../../auth/[...nextauth]/options';
import dbConnect from '@/lib/dbConnect';
import Certificate from '@/models/Certificate';
import mongoose from 'mongoose';
import { scanNetwork, parseIPNotation, checkCertificate } from './network-utils';

// POST /api/certificates/scan
export async function POST(req: NextRequest) {
  try {
    // Get the authenticated user
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    await dbConnect();
    
    // In a real implementation, this would parse FormData and process file uploads
    const formData = await req.formData();
    
    const userId = session.user.id;
    const scanType = formData.get('scanType') as string;
    const scanPorts = formData.get('scanPorts') as string || '443';
    const detectInternalCerts = formData.get('detectInternalCerts') === 'true';
    const recursiveSubdomains = formData.get('recursiveSubdomains') === 'true';
    const maxDepth = parseInt(formData.get('maxDepth') as string || '2');
    const tags = (formData.get('tags') as string || '').split(',').map(tag => tag.trim()).filter(Boolean);
    
    // Process different scan types
    let certificates = [];
    
    if (scanType === 'network') {
      // Handle network range scanning
      const networkRange = formData.get('networkRange') as string;
      if (!networkRange) {
        return NextResponse.json({ error: 'Network range is required' }, { status: 400 });
      }
      
      // Log network scan start
      console.log(`Starting network scan of ${networkRange} on ports ${scanPorts}`);
      
      // Parse ports from comma-separated string
      const ports = scanPorts.split(',').map(p => parseInt(p.trim(), 10)).filter(p => !isNaN(p));
      
      try {
        // Validate the IP notation
        const ips = parseIPNotation(networkRange);
        if (ips.length === 0) {
          return NextResponse.json({ error: 'Invalid network range format' }, { status: 400 });
        }
        
        // Limit the scan size for API usage
        const MAX_SCAN_SIZE = 256; // Limit to a /24 subnet or equivalent
        if (ips.length > MAX_SCAN_SIZE) {
          return NextResponse.json({ 
            error: `Network range too large (${ips.length} IPs). Maximum allowed is ${MAX_SCAN_SIZE}.`,
            details: 'For larger networks, please use the agent-based scanning option.'
          }, { status: 400 });
        }
        
        // Initiate network scan
        const scanResults = await scanNetwork(networkRange, {
          timeoutMs: 3000,
          concurrentLimit: 50,
          ports
        });
        
        // Transform scan results to certificate format
        certificates = scanResults
          .filter(result => result.status === 'success')
          .map(result => ({
            name: `${result.host}:${result.port} Certificate`,
            domain: `${result.host}:${result.port}`,
            issuedBy: result.certificate?.issuer?.CN || 'Unknown',
            issuedTo: result.certificate?.subject?.CN || result.host,
            validFrom: new Date(result.certificate?.valid_from || Date.now()),
            validTo: new Date(result.certificate?.valid_to || Date.now() + 90 * 24 * 60 * 60 * 1000),
            fingerprint: result.certificate?.fingerprint || 'aa:bb:cc:dd:ee:ff',
            status: 'active',
            server: `${result.host}:${result.port}`,
            certificateContent: 'Discovered through network scanner',
            privateKeySecured: false,
            createdBy: new mongoose.Types.ObjectId(userId),
            tags: [...tags, 'network-scan']
          }));
        
        console.log(`Network scan completed, found ${certificates.length} certificates`);
      } catch (error) {
        console.error('Error during network scan:', error);
        return NextResponse.json({ 
          error: 'Network scan failed', 
          details: error instanceof Error ? error.message : 'Unknown error' 
        }, { status: 500 });
      }
    } else if (scanType === 'domain') {
      // Handle domain scanning
      const domains = (formData.get('domains') as string || '').split('\n').map(d => d.trim()).filter(Boolean);
      
      if (domains.length === 0) {
        return NextResponse.json({ error: 'No domains provided' }, { status: 400 });
      }
      
      console.log(`Starting domain scan for ${domains.length} domains: ${domains.join(', ')}`);
      
      // Parse ports from comma-separated string
      const ports = scanPorts.split(',').map(p => parseInt(p.trim(), 10)).filter(p => !isNaN(p));
      
      // Create a list of targets (domain:port combinations)
      const targets: { domain: string, port: number }[] = [];
      domains.forEach(domain => {
        // Check if domain includes a port (e.g., example.com:8443)
        if (domain.includes(':')) {
          const [host, portStr] = domain.split(':');
          const port = parseInt(portStr, 10);
          if (!isNaN(port)) {
            targets.push({ domain: host, port });
          } else {
            targets.push({ domain, port: 443 }); // Default to 443 if port is invalid
          }
        } else {
          // If no port is specified, add each configured port
          ports.forEach(port => {
            targets.push({ domain, port });
          });
        }
      });
      
      try {
        // Process each domain:port combination
        const domainResults = await Promise.all(
          targets.map(async ({ domain, port }) => {
            try {
              // In a real implementation, we would perform a TLS handshake
              // Here we'll perform a very basic check that uses the scan utilities
              
              // Check if the domain has a valid SSL certificate
              const certInfo = await checkCertificate(domain, port, 10000); // Longer timeout for certificate check
              
              if (!certInfo) {
                return {
                  domain: `${domain}:${port}`,
                  status: 'error',
                  message: 'No valid SSL/TLS certificate found'
                };
              }
              
              // Return certificate information
              return {
                name: `${domain} Certificate`,
                domain: `${domain}:${port}`,
                issuedBy: certInfo.issuer || 'Unknown Issuer',
                issuedTo: certInfo.subject || domain,
                validFrom: certInfo.validFrom,
                validTo: certInfo.validTo,
                fingerprint: certInfo.fingerprint || 'Not available',
                serialNumber: certInfo.serialNumber || 'Not available',
                status: certInfo.status || 'active',
                message: certInfo.message,
                server: `${domain}:${port}`,
                daysToExpiration: certInfo.daysToExpiration,
                organization: certInfo.organization || 'Unknown',
                certificateContent: 'Discovered through certificate scanner',
                privateKeySecured: false,
                createdBy: new mongoose.Types.ObjectId(userId),
                tags: [...tags, 'domain-scan']
              };
            } catch (error) {
              console.error(`Error scanning ${domain}:${port}:`, error);
              return {
                domain: `${domain}:${port}`,
                status: 'error',
                message: error instanceof Error ? error.message : 'Unknown error'
              };
            }
          })
        );
        
        // Filter out errors and combine results
        certificates = domainResults.filter(result => result.status !== 'error');
        
        console.log(`Domain scan completed, found ${certificates.length} certificates`);
      } catch (error) {
        console.error('Error during domain scan:', error);
        return NextResponse.json({ 
          error: 'Domain scan failed', 
          details: error instanceof Error ? error.message : 'Unknown error' 
        }, { status: 500 });
      }
    } else {
      // Handle other scan types with mock data
      // In a real implementation, this would be replaced with actual scanning
      certificates = [];
      
      // For agent scan, we would call the agent API
      if (scanType === 'agent') {
        const agentId = formData.get('agentId') as string;
        console.log(`Agent scan requested for agent ID: ${agentId}`);
        
        // In a real implementation, we would trigger a scan on the agent
        // and wait for results or provide a job ID for polling
        certificates = [];
      }
      
      // For file upload, we would parse the file
      else if (scanType === 'file') {
        const file = formData.get('file') as File;
        if (file) {
          console.log(`File scan requested with file: ${file.name}`);
          // In a real implementation, we would read and parse the file
          certificates = [];
        }
      }
    }
    
    // In a real implementation, we would:
    // 1. Actually scan the network/domains (which we now do for network scans)
    // 2. Save the discovered certificates to the database
    // 3. Return the results
    
    // For now, we'll just return the certificates without saving to DB
    return NextResponse.json({
      success: true,
      certificates: certificates,
      count: certificates.length,
      scan_type: scanType
    });
  } catch (error: any) {
    console.error('Error scanning for certificates:', error);
    return NextResponse.json(
      { error: 'Failed to scan for certificates', details: error.message },
      { status: 500 }
    );
  }
}