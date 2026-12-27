import type { GoddessCharacter, GoddessPoseDef, GoddessPoseId } from '../types/game';

const imageCache = new Map<string, Promise<HTMLImageElement>>();
const renderedCache = new Map<string, string>();

function loadCharacterImage(src: string): Promise<HTMLImageElement> {
  const existing = imageCache.get(src);
  if (existing) return existing;

  const promise = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => {
      imageCache.delete(src);
      reject(err);
    };
    img.src = src;
  });

  imageCache.set(src, promise);
  return promise;
}

// Deterministic pseudo-random generator for reproducible studio variations
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

interface PoseCameraPreset {
  zoom: number;
  offsetX: number; // fraction of canvas width
  offsetY: number; // fraction of canvas height (positive moves image down, revealing top)
  tiltDeg: number;
  flipX: boolean;
  filterCss: string;
  rimLeft: string;
  rimRight: string;
  overlayTop: string;
  overlayBottom: string;
  spotlightColor?: string;
  haloGold?: boolean;
  rosePetals?: boolean;
  neonStreaks?: boolean;
  bokehCount: number;
  badgeText: string;
}

function getPoseCameraPreset(
  poseId: GoddessPoseId,
  character: GoddessCharacter,
  variationSeed: number
): PoseCameraPreset {
  const rng = mulberry32(hashString(`${character.id}:${poseId}:${variationSeed}`));
  const jitterTilt = variationSeed === 0 ? 0 : (rng() - 0.5) * 4.5;
  const jitterZoom = variationSeed === 0 ? 0 : (rng() - 0.35) * 0.1;
  const jitterX = variationSeed === 0 ? 0 : (rng() - 0.5) * 0.06;
  const altFlip = variationSeed > 0 && variationSeed % 2 === 1;

  switch (poseId) {
    case 'signature_front':
      return {
        zoom: 1.03 + Math.abs(jitterZoom) * 0.4,
        offsetX: jitterX * 0.3,
        offsetY: 0.01,
        tiltDeg: jitterTilt * 0.35,
        flipX: false,
        filterCss: 'contrast(1.06) saturate(1.12) brightness(1.03)',
        rimLeft: character.primaryColor,
        rimRight: character.secondaryColor,
        overlayTop: 'rgba(12, 6, 28, 0.15)',
        overlayBottom: 'rgba(8, 4, 20, 0.88)',
        bokehCount: 16,
        badgeText: 'ARCADE PORTRAIT',
      };

    case 'closeup_gaze':
      return {
        zoom: 1.48 + jitterZoom,
        offsetX: jitterX * 0.45,
        offsetY: 0.17,
        tiltDeg: -1.8 + jitterTilt,
        flipX: altFlip,
        filterCss: 'contrast(1.08) saturate(1.16) brightness(1.06)',
        rimLeft: '#ff5eb8',
        rimRight: character.secondaryColor,
        overlayTop: 'rgba(255, 80, 175, 0.16)',
        overlayBottom: 'rgba(18, 6, 32, 0.86)',
        bokehCount: 28,
        badgeText: 'CLOSE-UP GAZE',
      };

    case 'neon_angle_left':
      return {
        zoom: 1.28 + jitterZoom,
        offsetX: (altFlip ? 0.04 : -0.04) + jitterX * 0.5,
        offsetY: 0.09,
        tiltDeg: (altFlip ? 5.2 : -5.2) + jitterTilt * 0.7,
        flipX: altFlip,
        filterCss: 'contrast(1.15) saturate(1.28) brightness(1.02)',
        rimLeft: '#ff2e97',
        rimRight: '#00f0ff',
        overlayTop: 'rgba(0, 240, 255, 0.14)',
        overlayBottom: 'rgba(16, 4, 34, 0.9)',
        neonStreaks: true,
        bokehCount: 22,
        badgeText: 'NEON SIDE ANGLE',
      };

    case 'dramatic_spotlight':
      return {
        zoom: 1.24 + jitterZoom,
        offsetX: 0.02 + jitterX * 0.5,
        offsetY: 0.06,
        tiltDeg: 3.2 + jitterTilt * 0.75,
        flipX: !altFlip ? false : true,
        filterCss: 'contrast(1.18) saturate(1.22) brightness(1.04)',
        rimLeft: '#f43f5e',
        rimRight: '#fbbf24',
        overlayTop: 'rgba(251, 191, 36, 0.12)',
        overlayBottom: 'rgba(10, 3, 20, 0.92)',
        spotlightColor: 'rgba(255, 224, 150, 0.34)',
        bokehCount: 24,
        badgeText: 'DIVA SPOTLIGHT',
      };

    case 'silk_glamour_zoom':
      return {
        zoom: 1.35 + jitterZoom,
        offsetX: -0.02 + jitterX * 0.5,
        offsetY: 0.12,
        tiltDeg: -3.5 + jitterTilt * 0.7,
        flipX: !altFlip,
        filterCss: 'contrast(1.1) saturate(1.26) brightness(1.05) hue-rotate(-6deg)',
        rimLeft: '#fb7185',
        rimRight: '#c084fc',
        overlayTop: 'rgba(244, 63, 94, 0.22)',
        overlayBottom: 'rgba(24, 6, 34, 0.9)',
        spotlightColor: 'rgba(255, 130, 190, 0.28)',
        rosePetals: true,
        bokehCount: 30,
        badgeText: 'VELVET GLAMOUR',
      };

    case 'midnight_erotic_aura':
      return {
        zoom: 1.42 + jitterZoom,
        offsetX: 0.03 + jitterX * 0.5,
        offsetY: 0.14,
        tiltDeg: 4.4 + jitterTilt * 0.7,
        flipX: !altFlip,
        filterCss: 'contrast(1.18) saturate(1.34) brightness(1.02) hue-rotate(-10deg)',
        rimLeft: '#ff1f7a',
        rimRight: '#a855f7',
        overlayTop: 'rgba(236, 72, 153, 0.26)',
        overlayBottom: 'rgba(18, 2, 26, 0.94)',
        spotlightColor: 'rgba(255, 56, 152, 0.34)',
        rosePetals: true,
        neonStreaks: true,
        bokehCount: 36,
        badgeText: 'MIDNIGHT ALLURE',
      };

    case 'secret_fever_halo':
      return {
        zoom: 1.26 + jitterZoom,
        offsetX: jitterX * 0.4,
        offsetY: 0.08,
        tiltDeg: -2.2 + jitterTilt * 0.65,
        flipX: altFlip,
        filterCss: 'contrast(1.16) saturate(1.3) brightness(1.08)',
        rimLeft: '#fbbf24',
        rimRight: '#ff3ea5',
        overlayTop: 'rgba(251, 191, 36, 0.2)',
        overlayBottom: 'rgba(18, 6, 26, 0.92)',
        spotlightColor: 'rgba(253, 224, 71, 0.32)',
        haloGold: true,
        rosePetals: true,
        bokehCount: 40,
        badgeText: 'SSR SECRET EDITION',
      };
  }
}

export async function renderStudioPoseDataUrl(
  character: GoddessCharacter,
  pose: GoddessPoseDef,
  variationSeed = 0,
  quality: 'thumb' | 'hd' = 'thumb'
): Promise<string> {
  const customSource = character.poseImages?.[pose.id];
  const sourcePath = customSource || character.imagePath;
  const cacheKey = `${character.id}:${pose.id}:${sourcePath}:${variationSeed}:${quality}`;
  const cached = renderedCache.get(cacheKey);
  if (cached) return cached;

  const img = await loadCharacterImage(sourcePath);
  const width = quality === 'hd' ? 900 : 420;
  const height = quality === 'hd' ? 1200 : 560;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return sourcePath;
  }

  const basePreset = getPoseCameraPreset(pose.id, character, variationSeed);
  const rng = mulberry32(hashString(`${character.id}:${pose.id}:${variationSeed}:fx`));
  const preset: PoseCameraPreset = customSource
    ? {
        ...basePreset,
        zoom: variationSeed === 0 ? 1.0 : 1.04 + rng() * 0.08,
        offsetX: variationSeed === 0 ? 0 : (rng() - 0.5) * 0.035,
        offsetY: 0,
        tiltDeg: variationSeed === 0 ? 0 : (rng() - 0.5) * 2.6,
        flipX: false,
        filterCss:
          variationSeed === 0
            ? 'contrast(1.03) saturate(1.05)'
            : 'contrast(1.07) saturate(1.14) brightness(1.03)',
        bokehCount: variationSeed === 0 ? 8 : Math.min(20, basePreset.bokehCount),
      }
    : basePreset;

  // Base dark studio backdrop
  ctx.fillStyle = '#090414';
  ctx.fillRect(0, 0, width, height);

  // Compute cover dimensions keeping exact portrait proportions
  const imgAspect = img.naturalWidth / Math.max(1, img.naturalHeight);
  const canvasAspect = width / height;
  let drawW: number;
  let drawH: number;
  if (imgAspect > canvasAspect) {
    drawH = height * preset.zoom;
    drawW = drawH * imgAspect;
  } else {
    drawW = width * preset.zoom;
    drawH = drawW / imgAspect;
  }

  // Draw character portrait with exact face preserved, transformed by camera angle
  ctx.save();
  ctx.translate(width / 2 + preset.offsetX * width, height / 2 + preset.offsetY * height);
  ctx.rotate((preset.tiltDeg * Math.PI) / 180);
  if (preset.flipX) {
    ctx.scale(-1, 1);
  }
  ctx.filter = preset.filterCss;
  ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
  ctx.restore();

  // Golden halo aura for SSR Secret pose
  if (preset.haloGold) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const haloX = width * 0.5;
    const haloY = height * 0.34;
    const haloR = width * 0.37;
    const haloGrad = ctx.createRadialGradient(haloX, haloY, haloR * 0.55, haloX, haloY, haloR * 1.15);
    haloGrad.addColorStop(0, 'rgba(255, 215, 100, 0)');
    haloGrad.addColorStop(0.62, 'rgba(255, 215, 100, 0.38)');
    haloGrad.addColorStop(0.78, 'rgba(255, 92, 184, 0.25)');
    haloGrad.addColorStop(1, 'rgba(255, 215, 100, 0)');
    ctx.fillStyle = haloGrad;
    ctx.beginPath();
    ctx.arc(haloX, haloY, haloR * 1.15, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(254, 240, 138, 0.65)';
    ctx.lineWidth = Math.max(2, width * 0.004);
    ctx.beginPath();
    ctx.arc(haloX, haloY, haloR * 0.82, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 100, 190, 0.45)';
    ctx.lineWidth = Math.max(1, width * 0.002);
    ctx.setLineDash([width * 0.018, width * 0.012]);
    ctx.beginPath();
    ctx.arc(haloX, haloY, haloR * 0.92, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Dual neon rim lights (Screen blend)
  ctx.save();
  ctx.globalCompositeOperation = 'screen';

  const leftRim = ctx.createRadialGradient(
    -width * 0.08,
    height * 0.32,
    width * 0.05,
    width * 0.08,
    height * 0.38,
    width * 0.8
  );
  leftRim.addColorStop(0, `${preset.rimLeft}88`);
  leftRim.addColorStop(0.45, `${preset.rimLeft}28`);
  leftRim.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = leftRim;
  ctx.fillRect(0, 0, width, height);

  const rightRim = ctx.createRadialGradient(
    width * 1.08,
    height * 0.28,
    width * 0.05,
    width * 0.92,
    height * 0.42,
    width * 0.8
  );
  rightRim.addColorStop(0, `${preset.rimRight}82`);
  rightRim.addColorStop(0.45, `${preset.rimRight}24`);
  rightRim.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = rightRim;
  ctx.fillRect(0, 0, width, height);

  // Diagonal stage spotlight beam
  if (preset.spotlightColor) {
    const beamAngle = variationSeed % 2 === 0 ? -0.35 : 0.35;
    ctx.save();
    ctx.translate(width * 0.5, height * 0.38);
    ctx.rotate(beamAngle);
    const beamGrad = ctx.createLinearGradient(-width * 0.45, -height * 0.65, width * 0.45, height * 0.65);
    beamGrad.addColorStop(0, preset.spotlightColor);
    beamGrad.addColorStop(0.55, 'rgba(255,255,255,0.06)');
    beamGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(-width * 0.22, -height * 0.7);
    ctx.lineTo(width * 0.22, -height * 0.7);
    ctx.lineTo(width * 0.58, height * 0.7);
    ctx.lineTo(-width * 0.58, height * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Cyberpunk neon light streaks
  if (preset.neonStreaks) {
    for (let i = 0; i < 6; i += 1) {
      const y = height * (0.08 + rng() * 0.72);
      const streakW = width * (0.28 + rng() * 0.42);
      const x = rng() > 0.5 ? -width * 0.05 : width - streakW + width * 0.05;
      const color = i % 2 === 0 ? preset.rimLeft : preset.rimRight;
      const g = ctx.createLinearGradient(x, y, x + streakW, y);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(0.5, `${color}77`);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x, y, streakW, Math.max(2, width * 0.005));
    }
  }

  // Dreamy specular bokeh orbs
  for (let i = 0; i < preset.bokehCount; i += 1) {
    const bx = rng() * width;
    const by = rng() * height;
    // Keep face center clear of heavy large orbs
    const distFace = Math.hypot((bx - width * 0.5) / width, (by - height * 0.33) / height);
    if (distFace < 0.19 && rng() < 0.75) continue;

    const r = width * (0.012 + rng() * 0.042);
    const orbColor =
      i % 3 === 0 ? preset.rimLeft : i % 3 === 1 ? preset.rimRight : '#ffffff';
    const bg = ctx.createRadialGradient(bx, by, 0, bx, by, r);
    bg.addColorStop(0, `${orbColor}aa`);
    bg.addColorStop(0.45, `${orbColor}38`);
    bg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(bx, by, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Glowing floating petals for glamorous / midnight rose / SSR poses
  if (preset.rosePetals) {
    for (let i = 0; i < 16; i += 1) {
      const px = rng() * width;
      const py = rng() * height;
      const distFace = Math.hypot((px - width * 0.5) / width, (py - height * 0.34) / height);
      if (distFace < 0.22) continue;

      const pr = width * (0.014 + rng() * 0.02);
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(rng() * Math.PI * 2);
      ctx.fillStyle =
        preset.haloGold && i % 2 === 0
          ? 'rgba(253, 224, 71, 0.58)'
          : i % 2 === 0
            ? 'rgba(255, 78, 155, 0.55)'
            : 'rgba(244, 114, 182, 0.45)';
      ctx.beginPath();
      ctx.ellipse(0, 0, pr, pr * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  ctx.restore();

  // Studio vignette & bottom readability gradient
  const vignette = ctx.createLinearGradient(0, 0, 0, height);
  vignette.addColorStop(0, preset.overlayTop);
  vignette.addColorStop(0.55, 'rgba(0,0,0,0)');
  vignette.addColorStop(0.8, 'rgba(10,4,22,0.52)');
  vignette.addColorStop(1, preset.overlayBottom);
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, width, height);

  // Luxury collector card frame border
  const inset = Math.round(width * 0.028);
  const frameGrad = ctx.createLinearGradient(0, 0, width, height);
  frameGrad.addColorStop(0, preset.rimLeft);
  frameGrad.addColorStop(0.5, preset.haloGold ? '#fef08a' : '#ffffff88');
  frameGrad.addColorStop(1, preset.rimRight);
  ctx.strokeStyle = frameGrad;
  ctx.lineWidth = Math.max(2, Math.round(width * 0.0045));
  ctx.strokeRect(inset, inset, width - inset * 2, height - inset * 2);

  // Top editorial badge & Kanji watermark
  ctx.save();
  const padX = Math.round(width * 0.056);
  const topY = Math.round(height * 0.055);
  ctx.font = `700 ${Math.round(width * 0.028)}px system-ui, -apple-system, sans-serif`;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.shadowColor = preset.rimLeft;
  ctx.shadowBlur = Math.round(width * 0.02);
  ctx.fillText(`#0${pose.order} · ${preset.badgeText}`, padX, topY);

  ctx.textAlign = 'right';
  ctx.font = `700 ${Math.round(width * 0.052)}px serif`;
  ctx.fillStyle = preset.haloGold ? '#fde047' : 'rgba(255, 255, 255, 0.82)';
  ctx.shadowColor = preset.rimRight;
  ctx.fillText(character.japaneseName, width - padX, topY + Math.round(width * 0.015));

  // Bottom collector caption
  ctx.textAlign = 'left';
  ctx.font = `800 ${Math.round(width * 0.054)}px system-ui, -apple-system, sans-serif`;
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = preset.rimLeft;
  ctx.shadowBlur = Math.round(width * 0.025);
  ctx.fillText(character.name, padX, height - Math.round(height * 0.072));

  ctx.font = `600 ${Math.round(width * 0.028)}px system-ui, -apple-system, sans-serif`;
  ctx.fillStyle = preset.haloGold ? '#fde68a' : '#f9a8d4';
  ctx.shadowBlur = 0;
  ctx.fillText(`${pose.title} · ${pose.tag}`, padX, height - Math.round(height * 0.042));
  ctx.restore();

  const dataUrl =
    quality === 'hd' ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', 0.88);
  renderedCache.set(cacheKey, dataUrl);
  return dataUrl;
}
