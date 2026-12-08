import { NextResponse } from 'next/server';
import { logError, withObservability } from '@/lib/observability';

let vapidKeysCache: { publicKey: string; privateKey: string } | null = null;
let vapidKeysExpiry = 0;

async function vapidKeysHandler() {
  const now = Date.now();
  if (vapidKeysCache && now < vapidKeysExpiry) {
    return NextResponse.json(vapidKeysCache);
  }

  try {
    // Generate VAPID keys using Web Crypto API
    const keyPair = await crypto.subtle.generateKey(
      {
        name: 'ECDSA',
        namedCurve: 'P-256',
      },
      true,
      ['sign', 'verify']
    );

    const publicKey = await crypto.subtle.exportKey('raw', keyPair.publicKey);
    const privateKey = await crypto.subtle.exportKey('pkcs8', keyPair.privateKey);

    const publicKeyBase64 = btoa(String.fromCharCode(...new Uint8Array(publicKey)));
    const privateKeyBase64 = btoa(String.fromCharCode(...new Uint8Array(privateKey)));

    const keys = {
      publicKey: publicKeyBase64,
      privateKey: privateKeyBase64,
    };

    vapidKeysCache = keys;
    vapidKeysExpiry = Date.now() + 24 * 60 * 60 * 1000; // 24 hours

    return NextResponse.json(keys, {
      headers: { 'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=172800' },
    });
  } catch (e) {
    logError('VAPID key generation failed', { error: e instanceof Error ? e.message : String(e) });
    return NextResponse.json(
      { error: 'Failed to generate VAPID keys' },
      { status: 500, headers: { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=120' } }
    );
  }
}

export const GET = withObservability(vapidKeysHandler);
