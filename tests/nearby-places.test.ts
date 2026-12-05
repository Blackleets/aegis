import { describe, it, expect } from 'vitest';

describe('nearby-places', () => {
  it('exports NearbyPlaceCategory type with 6 categories', () => {
    const categories: import('@/lib/nearby-places').NearbyPlaceCategory[] = [
      'fuel',
      'restaurant',
      'hospital',
      'pharmacy',
      'parking',
      'charging_station',
    ];
    expect(categories).toHaveLength(6);
  });

  it('exports NearbyPlace type with required fields', () => {
    const place: import('@/lib/nearby-places').NearbyPlace = {
      id: 'place-1',
      name: 'Test Place',
      category: 'fuel',
      lat: 40.4168,
      lng: -3.7038,
      brand: 'Test Brand',
      openingHours: '24/7',
      source: 'OpenStreetMap',
    };
    expect(place.id).toBe('place-1');
    expect(place.category).toBe('fuel');
    expect(place.source).toBe('OpenStreetMap');
  });

  it('exports NEARBY_PLACE_META with all categories', async () => {
    const { NEARBY_PLACE_META } = await import('@/lib/nearby-places');
    const categories: import('@/lib/nearby-places').NearbyPlaceCategory[] = [
      'fuel',
      'restaurant',
      'hospital',
      'pharmacy',
      'parking',
      'charging_station',
    ];

    categories.forEach((category) => {
      const meta = NEARBY_PLACE_META[category];
      expect(meta).toBeDefined();
      expect(meta.label).toBeTruthy();
      expect(meta.icon).toBeTruthy();
      expect(meta.color).toMatch(/^#[0-9A-Fa-f]{6}$/);
    });
  });

  it('fuel meta has correct values', async () => {
    const { NEARBY_PLACE_META } = await import('@/lib/nearby-places');
    expect(NEARBY_PLACE_META.fuel.label).toBe('Gasolinera');
    expect(NEARBY_PLACE_META.fuel.icon).toBe('⛽');
    expect(NEARBY_PLACE_META.fuel.color).toBe('#38BDF8');
  });

  it('restaurant meta has correct values', async () => {
    const { NEARBY_PLACE_META } = await import('@/lib/nearby-places');
    expect(NEARBY_PLACE_META.restaurant.label).toBe('Restaurante');
    expect(NEARBY_PLACE_META.restaurant.icon).toBe('🍴');
    expect(NEARBY_PLACE_META.restaurant.color).toBe('#FB923C');
  });

  it('hospital meta has correct values', async () => {
    const { NEARBY_PLACE_META } = await import('@/lib/nearby-places');
    expect(NEARBY_PLACE_META.hospital.label).toBe('Hospital');
    expect(NEARBY_PLACE_META.hospital.icon).toBe('✚');
    expect(NEARBY_PLACE_META.hospital.color).toBe('#FB7185');
  });

  it('pharmacy meta has correct values', async () => {
    const { NEARBY_PLACE_META } = await import('@/lib/nearby-places');
    expect(NEARBY_PLACE_META.pharmacy.label).toBe('Farmacia');
    expect(NEARBY_PLACE_META.pharmacy.icon).toBe('✚');
    expect(NEARBY_PLACE_META.pharmacy.color).toBe('#4ADE80');
  });

  it('parking meta has correct values', async () => {
    const { NEARBY_PLACE_META } = await import('@/lib/nearby-places');
    expect(NEARBY_PLACE_META.parking.label).toBe('Aparcamiento');
    expect(NEARBY_PLACE_META.parking.icon).toBe('P');
    expect(NEARBY_PLACE_META.parking.color).toBe('#60A5FA');
  });

  it('charging_station meta has correct values', async () => {
    const { NEARBY_PLACE_META } = await import('@/lib/nearby-places');
    expect(NEARBY_PLACE_META.charging_station.label).toBe('Cargador');
    expect(NEARBY_PLACE_META.charging_station.icon).toBe('⚡');
    expect(NEARBY_PLACE_META.charging_station.color).toBe('#2DD4BF');
  });

  it('all colors are unique', async () => {
    const { NEARBY_PLACE_META } = await import('@/lib/nearby-places');
    const colors = Object.values(NEARBY_PLACE_META).map((m) => m.color);
    const uniqueColors = new Set(colors);
    expect(uniqueColors.size).toBe(colors.length);
  });

  it('all labels are unique', async () => {
    const { NEARBY_PLACE_META } = await import('@/lib/nearby-places');
    const labels = Object.values(NEARBY_PLACE_META).map((m) => m.label);
    const uniqueLabels = new Set(labels);
    expect(uniqueLabels.size).toBe(labels.length);
  });
});
