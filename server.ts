import express from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Ephemeral in-memory fallback signing key if SCORE_SIGNING_SECRET is not set
const SIGNING_SECRET =
  process.env.SCORE_SIGNING_SECRET && process.env.SCORE_SIGNING_SECRET.length >= 16
    ? process.env.SCORE_SIGNING_SECRET
    : crypto.randomBytes(32).toString('hex');

const DEFAULT_ADMIN_EMAILS = ['hs8vqy@gmail.com'];

interface FirebasePublicCertCache {
  certs: Record<string, string>;
  expiresAt: number;
}

let certCache: FirebasePublicCertCache | null = null;

function getFirebaseProjectId(): string {
  try {
    const configPath = path.resolve(__dirname, 'firebase-applet-config.json');
    if (fs.existsSync(configPath)) {
      const raw = JSON.parse(fs.readFileSync(configPath, 'utf8'));
      if (typeof raw.projectId === 'string' && raw.projectId.length > 0) {
        return raw.projectId;
      }
    }
  } catch {
    // Fallback below
  }
  return process.env.FIREBASE_PROJECT_ID || '';
}

async function getGooglePublicCerts(): Promise<Record<string, string>> {
  const now = Date.now();
  if (certCache && certCache.expiresAt > now) {
    return certCache.certs;
  }
  const response = await fetch(
    'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com'
  );
  if (!response.ok) {
    throw new Error('Failed to fetch Firebase public signing certificates');
  }
  const cacheControl = response.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/);
  const maxAgeMs = maxAgeMatch ? Number(maxAgeMatch[1]) * 1000 : 3600 * 1000;
  const certs = (await response.json()) as Record<string, string>;
  certCache = {
    certs,
    expiresAt: now + maxAgeMs,
  };
  return certs;
}

function base64UrlDecode(input: string): Buffer {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (normalized.length % 4)) % 4;
  return Buffer.from(normalized + '='.repeat(padLen), 'base64');
}

interface VerifiedFirebaseUser {
  uid: string;
  email: string | null;
  emailVerified: boolean;
}

async function verifyFirebaseIdToken(token: string): Promise<VerifiedFirebaseUser | null> {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [encodedHeader, encodedPayload, encodedSig] = parts;

    const header = JSON.parse(base64UrlDecode(encodedHeader).toString('utf8')) as {
      alg?: string;
      kid?: string;
    };
    if (header.alg !== 'RS256' || !header.kid) return null;

    const payload = JSON.parse(base64UrlDecode(encodedPayload).toString('utf8')) as {
      aud?: string;
      iss?: string;
      sub?: string;
      exp?: number;
      iat?: number;
      email?: string;
      email_verified?: boolean;
    };

    const projectId = getFirebaseProjectId();
    const nowSec = Math.floor(Date.now() / 1000);
    if (!payload.sub || typeof payload.sub !== 'string') return null;
    if (typeof payload.exp !== 'number' || payload.exp <= nowSec) return null;
    if (typeof payload.iat !== 'number' || payload.iat > nowSec + 300) return null;
    if (projectId) {
      if (payload.aud !== projectId) return null;
      if (payload.iss !== `https://securetoken.google.com/${projectId}`) return null;
    }

    const certs = await getGooglePublicCerts();
    const cert = certs[header.kid];
    if (!cert) return null;

    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${encodedHeader}.${encodedPayload}`);
    verifier.end();
    const sigBuf = base64UrlDecode(encodedSig);
    const valid = verifier.verify(cert, sigBuf);
    if (!valid) return null;

    return {
      uid: payload.sub,
      email: typeof payload.email === 'string' ? payload.email : null,
      emailVerified: payload.email_verified === true,
    };
  } catch {
    return null;
  }
}

function getAllowedAdminEmails(): string[] {
  const fromEnv = (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return Array.from(new Set([...DEFAULT_ADMIN_EMAILS, ...fromEnv]));
}

interface GateEventPayload {
  ballId: number;
  gateType: 'normal' | 'character' | 'bonus' | 'fever' | 'super';
  timestamp: number;
  modeAtHit: 'normal' | 'character_chance' | 'fever' | 'super_fever';
}

interface BonusChallengePayload {
  type: 'bonus_lantern' | 'super_harmony';
  awardedPoints: number;
  timestamp: number;
}

const VALID_CHARACTER_IDS = new Set([
  'sakura',
  'mizuki',
  'akari',
  'yuki',
  'hinata',
  'reina',
  'kaori',
  'mirai',
  'sora',
  'ayame',
]);
const CANONICAL_GATE_POINTS: Record<GateEventPayload['gateType'], number> = {
  normal: 10,
  character: 50,
  bonus: 100,
  fever: 300,
  super: 500,
};

const MAX_SCORE_LIMIT = 500000;
const serverStartTime = Date.now();

async function createServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '256kb' }));

  // Health diagnostics endpoint (non-sensitive operational status)
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      uptimeSeconds: Math.floor((Date.now() - serverStartTime) / 1000),
      firebaseConfigured: Boolean(getFirebaseProjectId()),
      scoreValidationActive: true,
      timestamp: Date.now(),
    });
  });

  // Server-side Admin role verification using Firebase ID token
  app.post('/api/admin/verify', async (req, res) => {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      res.status(401).json({ authorized: false, error: 'Missing authorization token.' });
      return;
    }
    const token = authHeader.slice(7).trim();
    const user = await verifyFirebaseIdToken(token);
    if (!user) {
      res.status(401).json({ authorized: false, error: 'Invalid or expired Firebase ID token.' });
      return;
    }

    const allowedEmails = getAllowedAdminEmails();
    const isAdmin =
      user.emailVerified &&
      user.email !== null &&
      allowedEmails.includes(user.email.toLowerCase());

    if (!isAdmin) {
      res.status(403).json({ authorized: false, error: 'Admin privileges required.' });
      return;
    }

    res.json({
      authorized: true,
      uid: user.uid,
      email: user.email,
      verifiedAt: Date.now(),
    });
  });

  // Authoritative server-side score validation from verified physics collision ledger
  app.post('/api/score/validate', async (req, res) => {
    const authHeader = req.headers.authorization || '';
    let verifiedUser: VerifiedFirebaseUser | null = null;
    if (authHeader.startsWith('Bearer ')) {
      verifiedUser = await verifyFirebaseIdToken(authHeader.slice(7).trim());
    }

    const body = req.body as {
      characterId?: unknown;
      activeSkillId?: unknown;
      ballsLaunched?: unknown;
      gateEvents?: unknown;
      collectionChannelEvents?: unknown;
      bonusChallenges?: unknown;
      scoreConfig?: unknown;
    };

    if (typeof body?.characterId !== 'string' || !VALID_CHARACTER_IDS.has(body.characterId)) {
      res.status(400).json({ valid: false, error: 'Invalid character identifier.' });
      return;
    }

    const ballsLaunched = Number(body.ballsLaunched);
    if (!Number.isInteger(ballsLaunched) || ballsLaunched < 1 || ballsLaunched > 500) {
      res.status(400).json({ valid: false, error: 'Invalid ballsLaunched count (1..500).' });
      return;
    }

    if (!Array.isArray(body.gateEvents) || body.gateEvents.length > 500) {
      res.status(400).json({ valid: false, error: 'Invalid gateEvents ledger.' });
      return;
    }

    // Optional admin-configured gate scores within safe bounded limits
    const gateTable = { ...CANONICAL_GATE_POINTS };
    if (body.scoreConfig && typeof body.scoreConfig === 'object') {
      const cfg = body.scoreConfig as Record<string, unknown>;
      for (const key of Object.keys(CANONICAL_GATE_POINTS) as Array<keyof typeof CANONICAL_GATE_POINTS>) {
        const val = Number(cfg[key]);
        if (Number.isFinite(val) && val >= 5 && val <= 2000) {
          gateTable[key] = Math.round(val);
        }
      }
    }

    // Deduplicate ballId events and enforce monotonic timing & physical bounds
    const seenBalls = new Set<number>();
    let lastTs = 0;
    let computedScore = 0;
    let combo = 0;
    let maxCombo = 0;
    const hitCounts = {
      normal: 0,
      character: 0,
      bonus: 0,
      fever: 0,
      super: 0,
    };

    for (const rawEvent of body.gateEvents) {
      if (!rawEvent || typeof rawEvent !== 'object') {
        res.status(400).json({ valid: false, error: 'Malformed gate event.' });
        return;
      }
      const ev = rawEvent as Partial<GateEventPayload>;
      if (
        typeof ev.ballId !== 'number' ||
        !Number.isInteger(ev.ballId) ||
        ev.ballId < 1 ||
        seenBalls.has(ev.ballId)
      ) {
        // Ignore duplicate ballId attempts (never double-score a single ball)
        continue;
      }
      if (
        typeof ev.gateType !== 'string' ||
        !(ev.gateType in CANONICAL_GATE_POINTS)
      ) {
        res.status(400).json({ valid: false, error: 'Unknown scoring gate type.' });
        return;
      }
      const ts = Number(ev.timestamp);
      if (!Number.isFinite(ts) || ts < lastTs - 50) {
        res.status(400).json({ valid: false, error: 'Non-monotonic physics event timestamp.' });
        return;
      }

      seenBalls.add(ev.ballId);
      const timeDelta = lastTs === 0 ? 0 : ts - lastTs;
      lastTs = Math.max(lastTs, ts);

      // Combo increments when hits occur within 6 seconds
      if (timeDelta <= 6000) {
        combo += 1;
      } else {
        combo = 1;
      }
      if (combo > maxCombo) maxCombo = combo;

      const gateType = ev.gateType as keyof typeof CANONICAL_GATE_POINTS;
      hitCounts[gateType] += 1;

      const basePoints = gateTable[gateType];
      const modeMult =
        ev.modeAtHit === 'super_fever'
          ? 3
          : ev.modeAtHit === 'fever'
            ? 2
            : ev.modeAtHit === 'character_chance'
              ? 1.5
              : 1;
      const skillScoreMult =
        body.activeSkillId === 'divine_score'
          ? 1.5
          : body.activeSkillId === 'golden_giant'
            ? 1.25
            : 1;
      const comboBonus = Math.min(combo - 1, 10) * 5;
      computedScore += Math.round(basePoints * modeMult * skillScoreMult) + comboBonus;
    }

    // Validate bonus challenge completions (bounded by actual bonus/fever/super hits)
    const maxBonusChallenges = hitCounts.bonus + hitCounts.fever + hitCounts.super + 2;
    let bonusPointsTotal = 0;
    if (Array.isArray(body.bonusChallenges)) {
      const validChallenges = body.bonusChallenges.slice(0, maxBonusChallenges);
      for (const rawCh of validChallenges) {
        if (!rawCh || typeof rawCh !== 'object') continue;
        const ch = rawCh as Partial<BonusChallengePayload>;
        const pts = Number(ch.awardedPoints);
        if (ch.type === 'bonus_lantern' && Number.isFinite(pts) && pts >= 0 && pts <= 450) {
          bonusPointsTotal += Math.round(pts);
        } else if (ch.type === 'super_harmony' && Number.isFinite(pts) && pts >= 0 && pts <= 1500) {
          bonusPointsTotal += Math.round(pts);
        }
      }
    }

    // Validate bottom Final Collection Channel events (strictly once per ballId, never double-scoring a gated ball)
    let collectionPointsTotal = 0;
    if (Array.isArray(body.collectionChannelEvents)) {
      const maxChannelEvents = Math.min(600, ballsLaunched + 120);
      const sliced = body.collectionChannelEvents.slice(0, maxChannelEvents);
      for (const rawChEv of sliced) {
        if (!rawChEv || typeof rawChEv !== 'object') continue;
        const chEv = rawChEv as { ballId?: unknown; points?: unknown };
        if (
          typeof chEv.ballId !== 'number' ||
          !Number.isInteger(chEv.ballId) ||
          chEv.ballId < 1 ||
          seenBalls.has(chEv.ballId)
        ) {
          continue;
        }
        const pts = Number(chEv.points);
        if (Number.isFinite(pts) && pts >= 0 && pts <= 120) {
          seenBalls.add(chEv.ballId);
          collectionPointsTotal += Math.round(pts);
        }
      }
    }

    const validatedScore = Math.min(
      MAX_SCORE_LIMIT,
      Math.max(0, computedScore + bonusPointsTotal + collectionPointsTotal)
    );
    const validatedAt = Date.now();
    const uidForHash = verifiedUser ? verifiedUser.uid : 'guest';

    const validationHash = crypto
      .createHmac('sha256', SIGNING_SECRET)
      .update(
        `${uidForHash}|${body.characterId}|${validatedScore}|${ballsLaunched}|${seenBalls.size}|${maxCombo}|${validatedAt}`
      )
      .digest('hex');

    res.json({
      valid: true,
      serverVerified: true,
      authenticated: Boolean(verifiedUser),
      uid: verifiedUser?.uid || null,
      validatedScore,
      validatedHits: hitCounts,
      uniqueBallsScored: seenBalls.size,
      maxCombo,
      validationHash,
      validatedAt,
    });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Japanese Beauty Pachinko server listening on http://0.0.0.0:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
