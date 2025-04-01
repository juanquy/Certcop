import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../../auth/[...nextauth]/options';
import dbConnect from '@/lib/dbConnect';
import Certificate from '@/models/Certificate';
import mongoose from 'mongoose';
import { scanNetwork, parseIPNotation } from './network-utils';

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
    } else {
      // For other scan types, return mock data
      certificates = [
        {
          name: 'example.com Certificate',
          domain: 'example.com',
          issuedBy: "Let's Encrypt",
          issuedTo: 'example.com',
          validFrom: new Date('2025-01-15'),
          validTo: new Date('2025-04-15'),
          fingerprint: '1a:2b:3c:4d:5e:6f:7g:8h:9i:0j:1k:2l:3m:4n:5o:6p',
          status: 'active',
          server: 'example.com:443',
          certificateContent: 'Discovered through certificate scanner',
          privateKeySecured: false,
          createdBy: new mongoose.Types.ObjectId(userId),
          organization: 'Example Corp',
          tags: [...tags]
        },
        {
          name: 'api.example.com Certificate',
          domain: 'api.example.com',
          issuedBy: 'DigiCert',
          issuedTo: 'api.example.com',
          validFrom: new Date('2025-01-05'),
          validTo: new Date('2025-04-05'),
          fingerprint: '2b:3c:4d:5e:6f:7g:8h:9i:0j:1k:2l:3m:4n:5o:6p:7q',
          status: 'active',
          server: 'api.example.com:443',
          certificateContent: 'Discovered through certificate scanner',
          privateKeySecured: false,
          createdBy: new mongoose.Types.ObjectId(userId),
          organization: 'Example Corp',
          tags: [...tags]
        },
        {
          name: 'staging.example.com Certificate',
          domain: 'staging.example.com',
          issuedBy: "Let's Encrypt",
          issuedTo: 'staging.example.com',
          validFrom: new Date('2025-02-10'),
          validTo: new Date('2025-03-26'),
          fingerprint: '3c:4d:5e:6f:7g:8h:9i:0j:1k:2l:3m:4n:5o:6p:7q:8r',
          status: 'warning',
          server: 'staging.example.com:443',
          certificateContent: 'Discovered through certificate scanner',
          privateKeySecured: false,
          createdBy: new mongoose.Types.ObjectId(userId),
          organization: 'Example Corp',
          tags: [...tags]
        }
      ];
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