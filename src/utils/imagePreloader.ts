import type { GoddessCharacter } from '../types/game';

type ImageStatus = 'loading' | 'loaded' | 'error';

const imageCache = new Map<string, HTMLImageElement>();
const statusCache = new Map<string, ImageStatus>();

export function preloadImageUrl(url: string): Promise<boolean> {
  if (!url || typeof window === 'undefined') {
    return Promise.resolve(false);
  }
  const existingStatus = statusCache.get(url);
  if (existingStatus === 'loaded') {
    return Promise.resolve(true);
  }
  if (existingStatus === 'error') {
    return Promise.resolve(false);
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.referrerPolicy = 'no-referrer';
    statusCache.set(url, 'loading');
    img.onload = () => {
      imageCache.set(url, img);
      statusCache.set(url, 'loaded');
      resolve(true);
    };
    img.onerror = () => {
      statusCache.set(url, 'error');
      resolve(false);
    };
    img.src = url;
  });
}

export function isImageCached(url: string): boolean {
  return statusCache.get(url) === 'loaded';
}

export function getCharacterImageUrls(character: GoddessCharacter): string[] {
  const urls = new Set<string>();
  if (character.imagePath) {
    urls.add(character.imagePath);
  }
  if (character.poseImages) {
    for (const poseUrl of Object.values(character.poseImages)) {
      if (poseUrl) {
        urls.add(poseUrl);
      }
    }
  }
  return Array.from(urls);
}

/**
 * Preloads the active goddess's main portrait + all 7 custom HD pose artworks
 * into browser memory so mode transitions (Normal / Character Chance / Bonus / Fever / Super Fever)
 * switch instantaneously without flicker or broken frames.
 */
export function preloadCharacterArtworks(character: GoddessCharacter): Promise<boolean[]> {
  const urls = getCharacterImageUrls(character);
  return Promise.all(urls.map((url) => preloadImageUrl(url)));
}

/**
 * Warms the primary portrait of every goddess in the roster so opening
 * the in-game Quick Character Switcher feels instant.
 */
export function preloadRosterPortraits(characters: GoddessCharacter[]): void {
  if (typeof window === 'undefined') return;
  for (const goddess of characters) {
    void preloadImageUrl(goddess.imagePath);
  }
}
