import { expect, test } from '@playwright/test';

test('visits the app root url', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('ion-tab-button').first()).toContainText('Découverte');
});
<<<<<<< HEAD
<<<<<<< HEAD

test('affiche les écrans de connexion et d’inscription', async ({ page }) => {
  await page.goto('/connexion');
  await expect(page.locator('ion-title').first()).toContainText('Connexion');
  await expect(page.locator('ion-content')).toContainText('Connectez-vous pour retrouver votre liste');
  await expect(page.locator('ion-content')).toContainText('Continuer avec Google');

  await page.goto('/inscription');
  await expect(page.locator('ion-title').first()).toContainText('Inscription');
  await expect(page.locator('ion-content')).toContainText('Créer un compte');
  await expect(page.locator('ion-content')).toContainText('Continuer avec Google');
});
=======
>>>>>>> parent of b6914e7 (loginina)
=======
>>>>>>> parent of b6914e7 (loginina)
