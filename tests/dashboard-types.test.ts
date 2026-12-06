import { describe, it, expect } from 'vitest';

describe('dashboard-types', () => {
  it('exports DashboardEntity interface with coordinate fields', () => {
    const entity: import('@/lib/dashboard-types').DashboardEntity = {
      id: 'entity-1',
      type: 'aircraft',
      name: 'Test Flight',
      lat: 40.4168,
      lng: -3.7038,
      alt: 10000,
      speed: 450,
      heading: 90,
      callsign: 'TEST123',
      registration: 'EC-ABC',
      operator: 'Test Airline',
      origin: 'LEMD',
      destination: 'LEBL',
      aircraft_type: 'A320',
      flight_number: 'TEST123',
      airline: 'Test Airline',
    };
    expect(entity.id).toBe('entity-1');
    expect(entity.lat).toBe(40.4168);
    expect(entity.lng).toBe(-3.7038);
    expect(entity.alt).toBe(10000);
  });

  it('exports DashboardNews interface', () => {
    const news: import('@/lib/dashboard-types').DashboardNews = {
      coords: [-3.7038, 40.4168],
      title: 'Test News',
      source: 'Test Source',
      id: 'news-1',
      published: new Date().toISOString(),
      risk_score: 0.5,
      coords_default: false,
    };
    expect(news.title).toBe('Test News');
    expect(news.risk_score).toBe(0.5);
  });

  it('exports SpaceWeather interface with nested objects', () => {
    const spaceWeather: import('@/lib/dashboard-types').SpaceWeather = {
      storm_color: 'green',
      kp_index: 3,
      geomagnetic: {
        kp: 3,
        forecast: 'quiet',
        observed: 'quiet',
      },
      solar: {
        flux: 70,
        xray: 'A1.0',
        proton: 10,
        electron: 100,
      },
      aurora: {
        probability: 10,
        latitude: 65,
        visibility: 'low',
      },
      timestamp: new Date().toISOString(),
    };
    expect(spaceWeather.kp_index).toBe(3);
    expect(spaceWeather.geomagnetic!.kp).toBe(3);
    expect(spaceWeather.solar!.flux).toBe(70);
    expect(spaceWeather.aurora!.probability).toBe(10);
  });

  it('exports NasaEventItem interface', () => {
    const event: import('@/lib/dashboard-types').NasaEventItem = {
      id: 'EONET-123',
      title: 'Test Event',
      category: 'wildfires',
      category_id: '8',
      source: 'EONET',
      source_url: 'https://eonet.gsfc.nasa.gov/api/v3/events/123',
      date: new Date().toISOString(),
      geometry_type: 'Point',
      lat: 40.4168,
      lng: -3.7038,
      link: 'https://example.com',
    };
    expect(event.id).toBe('EONET-123');
    expect(event.category).toBe('wildfires');
  });

  it('exports NasaEventMesh interface', () => {
    const mesh: import('@/lib/dashboard-types').NasaEventMesh = {
      source: 'EONET',
      status: 'ok',
      total_open: 5,
      fetched_at: new Date().toISOString(),
      events: [
        {
          id: 'EONET-1',
          title: 'Event 1',
          category: 'wildfires',
          category_id: '8',
          source: 'EONET',
          source_url: 'https://eonet.gsfc.nasa.gov/api/v3/events/1',
          date: new Date().toISOString(),
          geometry_type: 'Point',
          lat: 40.4168,
          lng: -3.7038,
          link: 'https://example.com',
        },
      ],
    };
    expect(mesh.status).toBe('ok');
    expect(mesh.total_open).toBe(5);
    expect(mesh.events).toHaveLength(1);
  });
});
