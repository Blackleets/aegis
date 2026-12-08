import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import {
  routeWithProvider,
  getRoutingProvider,
  ROUTING_PROVIDERS,
  type RoutingProviderId,
} from '@/lib/routing-providers';

export const dynamic = 'force-dynamic';

async function routeProvidersHandler(request: NextRequest) {
  if (request.method === 'GET') {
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
    }, {
      headers: {
        'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
      },
    });
  }

  if (request.method === 'POST') {
    try {
      const body = await request.json();
      const providerId = ((body?.provider as string | undefined) ?? 'osrm') as RoutingProviderId;

      if (!getRoutingProvider(providerId)) {
        return NextResponse.json({ error: `Unknown provider: ${providerId}` }, { 
          status: 400,
          headers: { 'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60' },
        });
      }

      const routingRequest = { ...body };
      delete routingRequest.provider;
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
      return NextResponse.json({
        error: 'Routing failed',
        message: error instanceof Error ? error.message : 'Unknown error',
      }, { 
        status: 500,
        headers: {
          'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60',
        },
      });
    }
  }

  return NextResponse.json({ error: 'Method not allowed' }, { 
    status: 405,
    headers: { 'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60' },
  });
}

function getDefaultProvider(): { id: string } {
  const p = ROUTING_PROVIDERS.find(p => !p.requiresApiKey) ?? ROUTING_PROVIDERS[0];
  return { id: p!.id };
}

export const GET = withObservability(routeProvidersHandler);
export const POST = withObservability(routeProvidersHandler);
