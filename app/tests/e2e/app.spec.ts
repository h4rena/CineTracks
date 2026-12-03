import { expect, test } from '@playwright/test';

test('visits the app root url', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('ion-tab-button').first()).toContainText('Découverte');
  await expect(page.locator('ion-tab-button')).toContainText([
    'Découverte',
    'À venir',
    'Recherche',
    'Ma liste',
    'Social',
  ]);
});

test('affiche les écrans de connexion et d’inscription', async ({ page }) => {
  await page.goto('/connexion');
  await expect(page.locator('ion-content')).toContainText('Bon retour');
  await expect(page.locator('ion-content')).toContainText('Connectez-vous pour retrouver votre liste');
  await expect(page.locator('ion-content')).toContainText('Continuer avec Google');

  await page.goto('/inscription');
  await expect(page.locator('ion-content')).toContainText('Créer un compte');
  await expect(page.locator('ion-content')).toContainText('Votre bibliothèque sera sauvegardée');
  await expect(page.locator('ion-content')).toContainText('Continuer avec Google');
});

test('affiche les nouveaux onglets À venir, Social et Profil', async ({ page }) => {
  await page.goto('/tabs/a-venir');
  await expect(page.locator('.titre')).toContainText('À venir');
  await expect(page.locator('ion-segment-button')).toContainText(['Tout', 'Films', 'Séries', 'Suivis']);

  await page.goto('/tabs/social');
  await expect(page.locator('.titre')).toContainText('Social');

  await page.goto('/tabs/profil');
  await expect(page.locator('.titre')).toContainText('Mon profil');
  await expect(page.locator('ion-content')).toContainText('Modifier');
});
<<<<<<< HEAD
<<<<<<< HEAD
<<<<<<< HEAD

test('affiche les écrans de connexion et d’inscription', async ({ page }) => {
  await page.goto('/connexion');
  await expect(page.locator('ion-title').first()).toContainText('Connexion');
  await expect(page.locator('ion-content')).toContainText('Connectez-vous pour retrouver votre liste');

  await page.goto('/inscription');
  await expect(page.locator('ion-title').first()).toContainText('Inscription');
  await expect(page.locator('ion-content')).toContainText('Créer un compte');
});
=======
>>>>>>> parent of b6914e7 (loginina)
=======
>>>>>>> parent of b6914e7 (loginina)
=======
>>>>>>> parent of b6914e7 (loginina)
