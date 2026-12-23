import { expect, test } from '@playwright/test';
import { fakeBackend, login } from './fake-backend';

test('crear una zona, simular una intrusión y ver la alerta en directo', async ({ page }) => {
  await fakeBackend(page);
  await login(page);
  await expect(page.getByRole('heading', { name: 'Zonas restringidas' })).toBeVisible();
  await expect(page.getByText('En directo')).toBeVisible();

  await page.getByLabel('Nombre').fill('Estadio');
  await page.getByLabel('Tipo').selectOption({ label: 'Base militar' });
  await page.getByLabel('Latitud').fill('43.2641');
  await page.getByLabel('Longitud').fill('-2.9494');
  await page.getByLabel('Radio (km)').fill('2');
  await page.getByRole('button', { name: 'Crear zona' }).click();

  const zone = page.getByRole('listitem').filter({ hasText: 'Estadio' });
  await expect(zone).toBeVisible();
  await zone.getByRole('button', { name: 'Simular' }).click();

  await page.getByRole('link', { name: 'Alertas' }).click();
  const alert = page.getByRole('listitem').filter({ hasText: 'UAV-4821' });
  await expect(alert).toContainText('Estadio');
  await expect(alert).toContainText('Alta');
  await expect(page.getByRole('table')).toContainText('UAV-4821');
});

test('editar y eliminar una zona', async ({ page }) => {
  await fakeBackend(page);
  await login(page);

  const zone = page.getByRole('listitem').filter({ hasText: 'Aeropuerto Bilbao' });
  await zone.getByRole('button', { name: 'Editar' }).click();
  await page.getByLabel('Radio (km)').fill('7.5');
  await page.getByRole('button', { name: 'Guardar cambios' }).click();
  await expect(zone).toContainText('7.5 km');

  await zone.getByRole('button', { name: 'Eliminar' }).click();
  await zone.getByRole('button', { name: 'Sí, eliminar' }).click();
  await expect(zone).toHaveCount(0);
});

test('cambiar el rol de otro usuario, pero no el propio', async ({ page }) => {
  await fakeBackend(page);
  await login(page);
  await page.getByRole('link', { name: 'Usuarios' }).click();

  const operator = page.getByRole('listitem').filter({ hasText: 'operador@example.com' });
  await operator.getByRole('button', { name: 'Hacer administrador' }).click();
  await operator.getByRole('button', { name: 'Sí, cambiar rol' }).click();
  await expect(operator).toContainText('Administrador');

  const self = page.getByRole('listitem').filter({ hasText: 'Tu cuenta' });
  await expect(self.getByRole('button')).toHaveCount(0);
});

test('un operador no entra en el panel', async ({ page }) => {
  await fakeBackend(page, 'OPERATOR');
  await login(page);
  await expect(page.getByRole('alert')).toContainText('solo para administradores');
  await page.goto('/usuarios');
  await expect(page).toHaveURL(/\/login$/);
});

test('contraseña incorrecta y sesión revocada', async ({ page }) => {
  const backend = await fakeBackend(page);
  await login(page, 'mala');
  await expect(page.getByRole('alert')).toContainText('Usuario o contraseña incorrectos');

  await login(page);
  await expect(page.getByRole('heading', { name: 'Zonas restringidas' })).toBeVisible();
  backend.sessionRevoked = true;
  await page.getByRole('button', { name: 'Actualizar' }).click();
  await expect(page.getByRole('alert')).toContainText('La sesión ha caducado');
});

test('nada se sale por los lados', async ({ page }) => {
  await fakeBackend(page);
  await login(page);
  for (const section of ['Zonas', 'Alertas', 'Usuarios']) {
    await page.getByRole('link', { name: section }).click();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, section).toBeLessThanOrEqual(0);
  }
});
