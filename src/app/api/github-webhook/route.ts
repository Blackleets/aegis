import { NextResponse } from 'next/server';
import { createHmac, timingSafeEqual } from 'crypto';
import { withObservability, logError } from '@/lib/observability';

async function _POST(request: Request) {
  try {
    const payloadText = await request.text();
    const signature = request.headers.get('x-hub-signature-256');
    const secret = process.env.GITHUB_WEBHOOK_SECRET;

    if (secret) {
      if (!signature) {
        return NextResponse.json({ error: 'Unauthorized: Missing signature' }, { status: 401 });
      }
      const hmac = createHmac('sha256', secret);
      const digest = `sha256=${hmac.update(payloadText).digest('hex')}`;

      try {
        if (!timingSafeEqual(Buffer.from(signature), Buffer.from(digest))) {
          return NextResponse.json({ error: 'Unauthorized: Invalid signature' }, { status: 401 });
        }
      } catch {
        return NextResponse.json({ error: 'Unauthorized: Invalid signature format' }, { status: 401 });
      }
    }

    const response = await fetch('http://100.68.100.15:3005/github/webhook', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(signature ? { 'x-hub-signature-256': signature } : {}),
      },
      body: payloadText,
    });

    if (!response.ok) {
      logError('Failed to forward webhook to Discord bot', { statusText: response.statusText });
      return NextResponse.json({ error: 'Failed to forward to bot' }, { status: 500 });
    }

    return NextResponse.json({ success: true, message: 'Webhook forwarded successfully' }, { status: 200 });
  } catch (error) {
    logError('Error handling GitHub webhook', { error: error instanceof Error ? error.message : String(error) });
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export const POST = withObservability(async (request: Request) => _POST(request));
