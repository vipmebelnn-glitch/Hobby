import * as THREE from 'three';

export interface TextureProgressCallback {
  (loaded: number, total: number): void;
}

export class TextureLoaderSafe {
  private readonly cache = new Map<string, THREE.Texture>();
  private readonly maxAnisotropy: number;
  private readonly manager: THREE.LoadingManager;
  private readonly loader: THREE.TextureLoader;

  constructor(maxAnisotropy: number, onProgress?: TextureProgressCallback) {
    this.maxAnisotropy = Math.min(8, Math.max(1, maxAnisotropy));
    this.manager = new THREE.LoadingManager();

    if (onProgress) {
      this.manager.onProgress = (_url, itemsLoaded, itemsTotal) => {
        onProgress(itemsLoaded, itemsTotal);
      };
      this.manager.onLoad = () => {
        onProgress(1, 1);
      };
    }

    this.loader = new THREE.TextureLoader(this.manager);
  }

  /**
   * Loads a texture with caching, anisotropic filtering, and a procedural Canvas fallback
   * if the image file is unavailable.
   */
  load(
    url: string,
    options: { srgb?: boolean; fallbackColor?: string; accentColor?: string } = {},
  ): THREE.Texture {
    const { srgb = true, fallbackColor = '#4a5568', accentColor = '#94a3b8' } = options;
    const cached = this.cache.get(url);
    if (cached) return cached;

    const fallback = this.createFallbackTexture(fallbackColor, accentColor, srgb);
    const texture = this.loader.load(
      url,
      (loadedTex) => {
        loadedTex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
        loadedTex.anisotropy = this.maxAnisotropy;
        loadedTex.needsUpdate = true;
      },
      undefined,
      () => {
        // On error, copy fallback canvas image onto this texture so materials still render cleanly
        texture.image = fallback.image;
        texture.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
        texture.needsUpdate = true;
      },
    );

    texture.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    texture.anisotropy = this.maxAnisotropy;
    this.cache.set(url, texture);
    return texture;
  }

  createFallbackTexture(baseColor: string, accentColor: string, srgb = true): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
      grad.addColorStop(0, baseColor);
      grad.addColorStop(0.5, accentColor);
      grad.addColorStop(1, baseColor);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.globalAlpha = 0.16;
      for (let i = 0; i < 18; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#000000';
        const y = (i / 18) * canvas.height;
        ctx.fillRect(0, y, canvas.width, 3);
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  dispose(): void {
    for (const tex of this.cache.values()) {
      tex.dispose();
    }
    this.cache.clear();
  }
}
