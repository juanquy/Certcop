import { NextResponse } from 'next/server';

// Simple API endpoint that returns the status of the CertCop server
// Used by agents for auto-discovery
export async function GET() {
  try {
    const statusResponse = {
      name: 'CertCop',
      status: 'ok',
      version: '1.1.0',
      timestamp: new Date().toISOString()
    };
    
    return NextResponse.json(statusResponse);
  } catch (error) {
    console.error('Error in status API:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}