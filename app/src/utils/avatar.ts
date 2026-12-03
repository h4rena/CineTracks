const TAILLE_PHOTO = 320;
const TAILLE_MAX_SOURCE = 10 * 1024 * 1024;
const TAILLE_MAX_RESULTAT = 400_000;
const TYPES_ACCEPTES = new Set(['image/jpeg', 'image/png', 'image/webp']);

function chargerImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Cette image ne peut pas être lue.'));
    image.src = url;
  });
}

/**
 * Recadre la photo au centre, la redimensionne et la compresse en JPEG.
 * Le résultat reste assez léger pour être stocké dans le document Firestore.
 */
export async function preparerPhotoProfil(fichier: File): Promise<string> {
  if (!TYPES_ACCEPTES.has(fichier.type)) {
    throw new Error('Choisissez une image JPG, PNG ou WebP.');
  }

  if (fichier.size > TAILLE_MAX_SOURCE) {
    throw new Error('Choisissez une image de 10 Mo maximum.');
  }

  const url = URL.createObjectURL(fichier);

  try {
    const image = await chargerImage(url);
    if (!image.width || !image.height) {
      throw new Error('Cette image est invalide.');
    }

    const cote = Math.min(image.width, image.height);
    const sourceX = (image.width - cote) / 2;
    const sourceY = (image.height - cote) / 2;

    const canvas = document.createElement('canvas');
    canvas.width = TAILLE_PHOTO;
    canvas.height = TAILLE_PHOTO;

    const contexte = canvas.getContext('2d');
    if (!contexte) {
      throw new Error('Impossible de préparer la photo.');
    }

    contexte.fillStyle = '#14121a';
    contexte.fillRect(0, 0, TAILLE_PHOTO, TAILLE_PHOTO);
    contexte.drawImage(image, sourceX, sourceY, cote, cote, 0, 0, TAILLE_PHOTO, TAILLE_PHOTO);

    let qualite = 0.85;
    let donnees = canvas.toDataURL('image/jpeg', qualite);

    while (donnees.length > 280_000 && qualite > 0.4) {
      qualite -= 0.1;
      donnees = canvas.toDataURL('image/jpeg', qualite);
    }

    if (donnees.length > TAILLE_MAX_RESULTAT) {
      throw new Error('La photo est trop lourde. Essayez une autre image.');
    }

    return donnees;
  } finally {
    URL.revokeObjectURL(url);
  }
}
