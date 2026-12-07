import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';

type MacVendorResponse = {
  result?: {
    company?: string;
    address?: string;
    mac_prefix?: string;
  };
};

const getErrorMessage = (error: unknown) => error instanceof Error ? error.message : 'Unknown error';

async function macHandler(req: Request) {
  const { searchParams } = new URL(req.url);
  const mac = searchParams.get('mac');

  if (!mac) {
    return NextResponse.json({ error: 'Missing MAC parameter' }, { 
      status: 400,
      headers: { 'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60' }
    });
  }

  // Clean the MAC address format to allow varied inputs
  const cleanMac = mac.trim().toUpperCase().replace(/[^A-F0-9:-]/g, '');

  try {
    const res = await fetch(`https://macvendors.co/api/${encodeURIComponent(cleanMac)}`, {
      signal: AbortSignal.timeout(8000),
      headers: { 'Accept': 'application/json' }
    });

    if (!res.ok) {
      throw new Error(`MacVendors API HTTP ${res.status}`);
    }

    const data: MacVendorResponse = await res.json();
    if (data && data.result && data.result.company) {
      return NextResponse.json({
        mac: cleanMac,
        vendor: data.result.company,
        address: data.result.address,
        prefix: data.result.mac_prefix
      }, { headers: { 'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=172800' } });
    } else {
      return NextResponse.json({ mac: cleanMac, vendor: 'Not Found' }, { headers: { 'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=172800' } });
    }
  } catch (error: unknown) {
    return NextResponse.json({ error: 'MAC lookup failed', detail: getErrorMessage(error) }, { 
      status: 502,
      headers: { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=120' } 
    });
  }
}

export const GET = withObservability(macHandler);
