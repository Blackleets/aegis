import { NextRequest, NextResponse } from 'next/server';
import {
  routeWithProvider,
  getRoutingProvider,
  ROUTING_PROVIDERS,
  type RoutingProviderId,
  type RoutingRequest,
} from '@/lib/routing-providers';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const providerId = request.nextUrl.searchParams.get('provider') as RoutingProviderId | null;
  const provider = providerId ? getRoutingProvider(providerId) : null;

  return NextResponse.json({
    providers: ROUTING_PROVIDERS.map(p => ({
      id: p.id,
      name: p.name,
      description: p.description,
      supportsAlternatives: p.supportsAlternatives,
      supportsWaypoints: p.supportsWaypoints,
      supportsProfiles: p.supportsProfiles,
      requiresApiKey: p.requiresApiKey,
      defaultProfile: p.defaultProfile,
      configured: !p.requiresApiKey || !!process.env[p.apiKeyEnv || ''],
    })),
    defaultProvider: getDefaultProvider().id,
    selectedProvider: provider?.id || null,
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const typedBody = body as RoutingRequest & { provider?: RoutingProviderId };
    const providerId = typedBody.provider || 'osrm';

    if (!getRoutingProvider(providerId)) {
      return NextResponse.json({ error: `Unknown provider: ${providerId}` }, { status: 400 });
    }

    const { provider: _, ...routingRequest } = body;
    const result = await routeWithProvider(providerId, routingRequest);

    return NextResponse.json({
      ...result,
      provider: providerId,
    }, {
      headers: {
        'Cache-Control': 'public, max-age=60, stale-while-revalidate=120',
      },
    });
  } catch (error) {
    console.error('Routing error:', error);
    return NextResponse.json({
      error: 'Routing failed',
      message: error instanceof Error ? error.message : 'Unknown error',
    }, { status: 500 });
  }
}

function getDefaultProvider(): { id: string } {
  const p = ROUTING_PROVIDERS.find(p => !p.requiresApiKey) || ROUTING_PROVIDERS[0];
  return { id: p.id };
}