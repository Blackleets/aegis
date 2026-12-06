import { test, expect } from '@playwright/test';

test.use({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
});

test.describe.configure({ mode: 'serial' });

test('mobile shell loads AEGIS homepage', async ({ page }) => {
  await page.goto('/');

  await expect(page).toHaveTitle(/AEGIS/i);
  // Wait for splash screen to appear first
  await expect(page.getByRole('region', { name: 'Introducción AEGIS' })).toBeVisible({ timeout: 10_000 });
  // Splash logo image - give it time to render before splash completes
  await expect(page.getByRole('img', { name: 'AEGIS' })).toBeVisible({ timeout: 10_000 });
  await expect(page.getByRole('region', { name: 'Introducción AEGIS' })).toBeHidden({ timeout: 4_000 });
  await expect(page.getByRole('button', { name: 'Buscar destino' })).toBeVisible();
});

test('daily navigation entry opens the local map and destination search', async ({ page }) => {
  await page.goto('/?nosplash=1');
  await page.getByRole('button', { name: 'Buscar destino' }).click();
  await expect(page.getByText('Destino y ruta')).toBeVisible();
  await page.getByRole('button', { name: 'Cerrar navegación' }).click();
  await expect(page.getByRole('button', { name: 'Cambiar a globo 3D' })).toHaveAttribute('data-view', 'map');
});

test('world explorer keeps the globe as the primary global surface', async ({ page }) => {
  await page.goto('/?nosplash=1');
  await page.getByRole('button', { name: 'Cambiar a globo 3D' }).click();
  await expect(page.getByRole('button', { name: 'Cambiar a mapa 2D' })).toHaveAttribute('data-view', 'globe', { timeout: 15_000 });
});

test('mobile command buttons open and close without blocking one another', async ({ page }) => {
  await page.goto('/?nosplash=1');

  await page.getByRole('button', { name: 'Abrir menú AEGIS' }).click();
  await expect(page.getByText('Centro de control')).toBeVisible();

  await page.getByRole('button', { name: /CAPAS|LAYERS/i }).click();
  await expect(page.getByRole('button', { name: /Cerrar/i }).first()).toBeVisible();
  await page.getByRole('button', { name: /Cerrar/i }).first().click();

  await page.getByRole('button', { name: 'Buscar destino' }).click();
  await expect(page.getByText('Destino y ruta')).toBeVisible();
  await page.getByRole('button', { name: 'Cerrar navegación' }).click();
  await expect(page.getByRole('button', { name: 'Buscar destino' })).toBeVisible();
});

test('mobile map controls expose and change their real state', async ({ page }) => {
  await page.goto('/?nosplash=1');

  // Mobile UI doesn't render the AEGIS heading (desktop-only in TopHudOverlays)
  // Verify map is loaded by checking the projection button
  const projection = page.getByRole('button', { name: 'Cambiar a globo 3D' });
  await expect(projection).toHaveAttribute('data-view', 'map');
  await projection.click();
  await expect(page.getByRole('button', { name: 'Cambiar a mapa 2D' })).toHaveAttribute('data-view', 'globe');

  const satellite = page.getByRole('button', { name: 'Activar vista satélite' });
  await expect(satellite).toHaveAttribute('data-style', 'dark');
  await satellite.click();
  await expect(page.getByRole('button', { name: 'Cambiar a mapa nocturno' })).toHaveAttribute('data-style', 'satellite');

  const motion = page.getByRole('button', { name: /rotación ambiental/i });
  const initialMotionState = await motion.getAttribute('aria-pressed');
  await motion.click();
  await expect(motion).toHaveAttribute('aria-pressed', initialMotionState === 'true' ? 'false' : 'true');
});

test('mobile command menu closes with Escape and outside tap', async ({ page }) => {
  await page.goto('/?nosplash=1');

  // Mobile UI doesn't render the AEGIS heading (desktop-only in TopHudOverlays)
  // Verify page is loaded by checking the menu button
  await expect(page.getByRole('button', { name: 'Abrir menú AEGIS' })).toBeVisible();
  await page.getByRole('button', { name: 'Abrir menú AEGIS' }).click();
  await expect(page.locator('button[aria-expanded="true"]')).toHaveAccessibleName('Cerrar menú AEGIS');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Abrir menú AEGIS' })).toHaveAttribute('aria-expanded', 'false');

  await page.getByRole('button', { name: 'Abrir menú AEGIS' }).click();
  await page.locator('button[aria-label="Cerrar menú AEGIS"]:not([aria-expanded])').click({ position: { x: 380, y: 800 } });
  await expect(page.getByRole('button', { name: 'Abrir menú AEGIS' })).toBeVisible();
});
