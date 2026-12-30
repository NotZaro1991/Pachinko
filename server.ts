import express from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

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

  // =========================================================================
  // NOVEL LIBRARY ADMIN AUTH & AI CONTENT ENGINE (Additive /api/novel/* only)
  // =========================================================================
  const NOVEL_ADMIN_HASH_FILE = path.resolve(__dirname, '.novel-admin-hash.json');
  const NOVEL_TOKEN_TTL_MS = 6 * 60 * 60 * 1000;
  let runtimePasscodeRecord: { salt: string; hash: string } | null = null;

  function hashPasscodeScrypt(passcode: string, saltHex: string): string {
    return crypto.scryptSync(passcode, saltHex, 64).toString('hex');
  }

  function loadStoredPasscodeRecord(): { salt: string; hash: string } | null {
    const envPasscode = (process.env.NOVEL_ADMIN_PASSCODE || '').trim();
    if (envPasscode.length >= 6) {
      if (!runtimePasscodeRecord) {
        const salt = crypto.createHash('sha256').update(`novel_salt_${SIGNING_SECRET}`).digest('hex').slice(0, 32);
        runtimePasscodeRecord = {
          salt,
          hash: hashPasscodeScrypt(envPasscode, salt),
        };
      }
      return runtimePasscodeRecord;
    }
    if (runtimePasscodeRecord) return runtimePasscodeRecord;
    try {
      if (fs.existsSync(NOVEL_ADMIN_HASH_FILE)) {
        const raw = JSON.parse(fs.readFileSync(NOVEL_ADMIN_HASH_FILE, 'utf8')) as {
          salt?: string;
          hash?: string;
        };
        if (typeof raw.salt === 'string' && typeof raw.hash === 'string') {
          runtimePasscodeRecord = { salt: raw.salt, hash: raw.hash };
          return runtimePasscodeRecord;
        }
      }
    } catch {
      // Ignore unreadable runtime file
    }
    return null;
  }

  function issueNovelAdminToken(editorLabel: string, authMode: 'firebase' | 'passcode'): {
    token: string;
    expiresAt: number;
  } {
    const expiresAt = Date.now() + NOVEL_TOKEN_TTL_MS;
    const payload = Buffer.from(
      JSON.stringify({ editorLabel, authMode, exp: expiresAt }),
      'utf8'
    ).toString('base64url');
    const sig = crypto
      .createHmac('sha256', SIGNING_SECRET)
      .update(`novel_admin|${payload}`)
      .digest('base64url');
    return { token: `${payload}.${sig}`, expiresAt };
  }

  async function verifyNovelAdminBearer(authHeader: string): Promise<{
    editorLabel: string;
    authMode: 'firebase' | 'passcode';
  } | null> {
    if (!authHeader.startsWith('Bearer ')) return null;
    const rawToken = authHeader.slice(7).trim();
    if (!rawToken) return null;

    // 1. Check HMAC-signed Novel Admin session token
    const parts = rawToken.split('.');
    if (parts.length === 2) {
      const [payloadB64, sigB64] = parts;
      const expectedSig = crypto
        .createHmac('sha256', SIGNING_SECRET)
        .update(`novel_admin|${payloadB64}`)
        .digest('base64url');
      const a = Buffer.from(sigB64);
      const b = Buffer.from(expectedSig);
      if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
        try {
          const decoded = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as {
            editorLabel?: string;
            authMode?: 'firebase' | 'passcode';
            exp?: number;
          };
          if (
            typeof decoded.exp === 'number' &&
            decoded.exp > Date.now() &&
            typeof decoded.editorLabel === 'string' &&
            (decoded.authMode === 'firebase' || decoded.authMode === 'passcode')
          ) {
            return { editorLabel: decoded.editorLabel, authMode: decoded.authMode };
          }
        } catch {
          return null;
        }
      }
    }

    // 2. Also accept a live Firebase Admin ID Token directly
    if (parts.length === 3) {
      const fbUser = await verifyFirebaseIdToken(rawToken);
      const allowedEmails = getAllowedAdminEmails();
      if (
        fbUser &&
        fbUser.emailVerified &&
        fbUser.email &&
        allowedEmails.includes(fbUser.email.toLowerCase())
      ) {
        return { editorLabel: fbUser.email, authMode: 'firebase' };
      }
    }

    return null;
  }

  app.get('/api/novel/admin/status', (_req, res) => {
    const stored = loadStoredPasscodeRecord();
    const hasEnvPasscode = (process.env.NOVEL_ADMIN_PASSCODE || '').trim().length >= 6;
    res.json({
      hasPasscodeConfigured: Boolean(stored),
      canClaimInitialAdmin: !stored && !hasEnvPasscode,
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'),
      firebaseAdminSupported: Boolean(getFirebaseProjectId()),
    });
  });

  app.post('/api/novel/admin/claim', (req, res) => {
    const existing = loadStoredPasscodeRecord();
    if (existing) {
      res.status(409).json({
        authorized: false,
        error: 'ตั้งรหัสผู้ดูแลระบบไว้แล้ว กรุณาเข้าสู่ระบบด้วยรหัสเดิม',
      });
      return;
    }

    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (passcode.length < 8 || passcode.length > 64) {
      res.status(400).json({
        authorized: false,
        error: 'กรุณาตั้งรหัสผู้ดูแลระบบอย่างน้อย 8 ตัวอักษร (สูงสุด 64 ตัวอักษร)',
      });
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const hash = hashPasscodeScrypt(passcode, salt);
    runtimePasscodeRecord = { salt, hash };
    try {
      fs.writeFileSync(NOVEL_ADMIN_HASH_FILE, JSON.stringify(runtimePasscodeRecord), {
        encoding: 'utf8',
        flag: 'wx',
      });
    } catch {
      // If file already raced or FS is read-only, keep runtime record if this request claimed it
    }

    const issued = issueNovelAdminToken('Admin Studio', 'passcode');
    res.json({
      authorized: true,
      token: issued.token,
      editorLabel: 'Admin Studio',
      authMode: 'passcode',
      expiresAt: issued.expiresAt,
    });
  });

  app.post('/api/novel/admin/auth', async (req, res) => {
    const authHeader = req.headers.authorization || '';
    if (authHeader.startsWith('Bearer ')) {
      const fbUser = await verifyFirebaseIdToken(authHeader.slice(7).trim());
      if (!fbUser) {
        res.status(401).json({ authorized: false, error: 'Firebase ID token ไม่ถูกต้องหรือหมดอายุ' });
        return;
      }
      const allowedEmails = getAllowedAdminEmails();
      const isAdmin =
        fbUser.emailVerified &&
        fbUser.email !== null &&
        allowedEmails.includes(fbUser.email.toLowerCase());
      if (!isAdmin) {
        res.status(403).json({ authorized: false, error: 'บัญชีนี้ไม่มีสิทธิ์ผู้ดูแลคลังนิยาย' });
        return;
      }
      const issued = issueNovelAdminToken(fbUser.email || fbUser.uid, 'firebase');
      res.json({
        authorized: true,
        token: issued.token,
        editorLabel: fbUser.email || fbUser.uid,
        authMode: 'firebase',
        expiresAt: issued.expiresAt,
      });
      return;
    }

    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    const stored = loadStoredPasscodeRecord();
    if (!stored) {
      res.status(400).json({
        authorized: false,
        error: 'ยังไม่ได้ตั้งรหัสผู้ดูแลระบบ กรุณาตั้งรหัสครั้งแรกก่อน',
      });
      return;
    }
    if (!passcode) {
      res.status(400).json({ authorized: false, error: 'กรุณากรอกรหัสผ่านผู้ดูแลระบบ' });
      return;
    }

    const candidateHash = hashPasscodeScrypt(passcode, stored.salt);
    const a = Buffer.from(candidateHash, 'hex');
    const b = Buffer.from(stored.hash, 'hex');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      res.status(403).json({ authorized: false, error: 'รหัสผ่านผู้ดูแลระบบไม่ถูกต้อง' });
      return;
    }

    const issued = issueNovelAdminToken('Admin Studio', 'passcode');
    res.json({
      authorized: true,
      token: issued.token,
      editorLabel: 'Admin Studio',
      authMode: 'passcode',
      expiresAt: issued.expiresAt,
    });
  });

  function extractJsonBlock(rawText: string): unknown {
    const trimmed = rawText.trim();
    const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    const candidate = fenceMatch ? fenceMatch[1].trim() : trimmed;
    const firstObj = candidate.indexOf('{');
    const firstArr = candidate.indexOf('[');
    let start = -1;
    if (firstObj !== -1 && firstArr !== -1) start = Math.min(firstObj, firstArr);
    else start = Math.max(firstObj, firstArr);
    const slice = start >= 0 ? candidate.slice(start) : candidate;
    return JSON.parse(slice);
  }

  app.post('/api/novel/ai', express.json({ limit: '1mb' }), async (req, res) => {
    const adminSession = await verifyNovelAdminBearer(req.headers.authorization || '');
    if (!adminSession) {
      res.status(401).json({
        ok: false,
        error: 'ต้องยืนยันสิทธิ์ผู้ดูแลคลังนิยายก่อนใช้งาน AI Content Engine',
      });
      return;
    }

    const apiKey = (process.env.GEMINI_API_KEY || '').trim();
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(503).json({
        ok: false,
        error: 'ยังไม่ได้ตั้งค่า GEMINI_API_KEY ในระบบ Secrets จึงไม่สามารถเรียก Gemini AI ได้',
      });
      return;
    }

    const body = req.body as {
      action?: string;
      character?: Record<string, unknown>;
      story?: Record<string, unknown>;
      existingScenes?: Array<Record<string, unknown>>;
      relationships?: Array<Record<string, unknown>>;
      targetSceneNumber?: number;
      instruction?: string;
    };

    const validActions = new Set([
      'generate_full_13',
      'generate_single_scene',
      'continue_next_scene',
      'rewrite_scene',
      'check_continuity',
      'summarize_character',
    ]);
    if (!body?.action || !validActions.has(body.action)) {
      res.status(400).json({ ok: false, error: 'คำสั่ง AI action ไม่ถูกต้อง' });
      return;
    }
    if (!body.character || !body.story) {
      res.status(400).json({ ok: false, error: 'ขาดข้อมูลตัวละครหรือเรื่องนิยาย' });
      return;
    }

    const character = body.character;
    const story = body.story;
    const existingScenes = Array.isArray(body.existingScenes) ? body.existingScenes : [];
    const relationships = Array.isArray(body.relationships) ? body.relationships : [];
    const targetSceneNumber = Math.max(1, Math.min(13, Number(body.targetSceneNumber) || 1));
    const customInstruction = typeof body.instruction === 'string' ? body.instruction.trim().slice(0, 800) : '';

    const sceneHistoryCompact = existingScenes
      .map((s) => `ฉาก ${s.scene_number}: ${s.scene_title} | สรุป: ${s.continuity_summary}`)
      .join('\n');
    const relCompact = relationships
      .map(
        (r) =>
          `${r.character_a} ↔ ${r.character_b} (${r.relationship_type}, สนิท ${r.closeness_level}%, ไว้ใจ ${r.trust_level}%): ${r.relationship_status}`
      )
      .join('\n');

    const systemInstruction = [
      'คุณคือนักเขียนนิยายโรแมนติกญี่ปุ่นระดับมืออาชีพและบรรณาธิการความต่อเนื่องของเกม Japanese Beauty Pachinko',
      'กฎเหล็ก:',
      '1. ตัวละครทุกตัวเป็นผู้ใหญ่ (อายุ 20 ปีขึ้นไปเท่านั้น) เนื้อหาแนว Mature Romance / Sensual Drama / Romantic Erotica อย่างมีรสนิยม ลุ่มลึก และยินยอมพร้อมใจ 100%',
      '2. เขียนภาษาไทยสละสลวย มีบทบรรยาย บทสนทนา และอารมณ์ที่สอดคล้องกับบุคลิกเฉพาะของตัวละคร ห้ามซ้ำซาก ห้ามลอกประโยคจากตัวละครอื่น',
      '3. รักษาความต่อเนื่องตามลำดับ 13 ฉาก (ACT 1: 1-5, ACT 2: 6-10, ACT 3: 11-13) และห้ามให้ตัวละครรู้ความลับที่ยังไม่ได้รับรู้ในเรื่อง',
      '4. หากคำสั่งขอ JSON ให้ตอบเป็น JSON ล้วนที่ถูกต้องตามโครงสร้างเท่านั้น',
    ].join('\n');

    const charContext = [
      `ตัวละคร: ${character.name_th} (${character.name_en}), อายุ ${character.age} ปี`,
      `อาชีพ/บทบาท: ${character.occupation} — ${character.archetype_tagline}`,
      `บุคลิกภายนอก: ${character.outer_personality}`,
      `บุคลิกภายใน: ${character.inner_personality}`,
      `ความปรารถนา: ${character.desires}`,
      `ความกลัว: ${character.fears}`,
      `ความลับส่วนตัว: ${character.personal_secret}`,
      `เส้นเรื่องพัฒนาการ (Arc): ${character.character_arc}`,
      `เรื่อง: ${story.title} (${story.genre})`,
      `เรื่องย่อ: ${story.synopsis}`,
      `เครือข่ายความสัมพันธ์:\n${relCompact || 'ไม่มี'}`,
      `สรุปฉากที่มีอยู่:\n${sceneHistoryCompact || 'ยังไม่มีฉาก'}`,
      customInstruction ? `คำแนะนำเพิ่มเติมจากบรรณาธิการ: ${customInstruction}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    let userPrompt = '';
    if (body.action === 'generate_full_13') {
      userPrompt = `${charContext}\n\nจงสร้างนิยายครบทั้ง 13 ฉากต่อเนื่องกัน (ACT 1: ฉาก 1-5, ACT 2: ฉาก 6-10, ACT 3: ฉาก 11-13 พร้อมบทสรุปที่สมบูรณ์ในฉาก 13) ตอบเป็น JSON object รูปแบบ:\n{"scenes":[{"scene_number":1,"scene_title":"...","location":"...","time_of_day":"...","scene_content":"เนื้อหาภาษาไทยอย่างน้อย 3 ย่อหน้า มีบทสนทนาและการบรรยายลุ่มลึก","continuity_summary":"สรุปเหตุการณ์สั้นๆ เพื่อส่งต่อฉากถัดไป","featured_character_ids":[]}]}`;
    } else if (
      body.action === 'generate_single_scene' ||
      body.action === 'continue_next_scene' ||
      body.action === 'rewrite_scene'
    ) {
      const targetExisting = existingScenes.find(
        (s) => Number(s.scene_number) === targetSceneNumber
      );
      const prevScene = existingScenes.find(
        (s) => Number(s.scene_number) === targetSceneNumber - 1
      );
      const verb =
        body.action === 'rewrite_scene'
          ? `เรียบเรียงและปรับปรุงเฉพาะฉากที่ ${targetSceneNumber} ใหม่ให้ลุ่มลึก น่าติดตาม และสอดคล้องกับฉากก่อนหน้า โดยไม่กระทบฉากอื่น`
          : body.action === 'continue_next_scene'
            ? `เขียนต่อฉากที่ ${targetSceneNumber} ให้เชื่อมโยงอย่างแนบเนียนจากฉากก่อนหน้า`
            : `สร้างเนื้อหาฉากที่ ${targetSceneNumber} ฉบับสมบูรณ์`;
      userPrompt = `${charContext}\n\nฉากก่อนหน้า: ${prevScene ? `${prevScene.scene_title} (${prevScene.continuity_summary})` : 'นี่คือฉากเริ่มต้น'}\nเนื้อหาเดิมของฉากเป้าหมาย: ${targetExisting ? String(targetExisting.scene_content || '').slice(0, 600) : 'ยังไม่มี'}\n\nภารกิจ: ${verb}\nตอบเป็น JSON object รูปแบบเดียวเท่านั้น:\n{"scene":{"scene_number":${targetSceneNumber},"scene_title":"...","location":"...","time_of_day":"...","scene_content":"เนื้อหาภาษาไทยสละสลวยอย่างน้อย 4 ย่อหน้า มีบทสนทนาธรรมชาติและอารมณ์เข้มข้น","continuity_summary":"สรุปความต่อเนื่องของฉากนี้","featured_character_ids":[]}}`;
    } else if (body.action === 'check_continuity') {
      userPrompt = `${charContext}\n\nจงตรวจสอบความต่อเนื่องของโครงเรื่องทั้งหมด การรักษาบุคลิกตัวละคร ความสมเหตุสมผลของความสัมพันธ์ และจุดที่อาจซ้ำซ้อนหรือขัดแย้ง ตอบเป็นรายงานภาษาไทยที่ชัดเจน กระชับ และแนะนำวิธีปรับปรุงเป็นข้อๆ`;
    } else if (body.action === 'summarize_character') {
      userPrompt = `${charContext}\n\nจงสรุปโปรไฟล์เชิงวรรณกรรม พัฒนาการทางอารมณ์ตั้งแต่ฉาก 1 ถึง 13 จุดเด่นด้านความสัมพันธ์ และแก่นเรื่องของตัวละครนี้เป็นภาษาไทยอย่างสละสลวย`;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: { 'User-Agent': 'aistudio-build' },
        },
      });
      const interaction = (await ai.interactions.create({
        model: 'gemini-helium',
        input: userPrompt,
        system_instruction: systemInstruction,
        store: false,
      })) as {
        outputs?: Array<{ type?: string; text?: string }>;
      };

      const outputs = Array.isArray(interaction.outputs) ? interaction.outputs : [];
      const textOutput = outputs.find(
        (o) => typeof o === 'object' && o !== null && o.type === 'text'
      );
      const rawText = (textOutput?.text || '').trim();

      if (!rawText) {
        res.status(502).json({
          ok: false,
          error: 'Gemini ไม่ได้ส่งข้อความตอบกลับ กรุณาลองใหม่อีกครั้ง',
        });
        return;
      }

      if (body.action === 'check_continuity') {
        res.json({
          ok: true,
          action: body.action,
          model: 'gemini-helium',
          analysisText: rawText,
        });
        return;
      }

      if (body.action === 'summarize_character') {
        res.json({
          ok: true,
          action: body.action,
          model: 'gemini-helium',
          summaryText: rawText,
        });
        return;
      }

      const parsed = extractJsonBlock(rawText) as {
        scenes?: Array<Record<string, unknown>>;
        scene?: Record<string, unknown>;
      };

      if (body.action === 'generate_full_13') {
        const list = Array.isArray(parsed?.scenes) ? parsed.scenes : [];
        if (list.length === 0) {
          res.status(502).json({
            ok: false,
            error: 'รูปแบบข้อมูล 13 ฉากจาก AI ไม่สมบูรณ์ กรุณาลองใหม่',
          });
          return;
        }
        res.json({
          ok: true,
          action: body.action,
          model: 'gemini-helium',
          scenes: list.slice(0, 13).map((item, idx) => ({
            scene_number: Number(item.scene_number) || idx + 1,
            scene_title: String(item.scene_title || `ฉากที่ ${idx + 1}`),
            location: String(item.location || 'ญี่ปุ่น'),
            time_of_day: String(item.time_of_day || 'ยามค่ำคืน'),
            scene_content: String(item.scene_content || ''),
            continuity_summary: String(item.continuity_summary || ''),
            featured_character_ids: Array.isArray(item.featured_character_ids)
              ? item.featured_character_ids.map(String)
              : [],
          })),
        });
        return;
      }

      const sc = parsed?.scene || (parsed as Record<string, unknown>);
      if (!sc || typeof sc.scene_content !== 'string' || sc.scene_content.trim().length < 20) {
        res.status(502).json({
          ok: false,
          error: 'ข้อมูลฉากที่ AI สร้างไม่สมบูรณ์ กรุณาลองใหม่อีกครั้ง',
        });
        return;
      }

      res.json({
        ok: true,
        action: body.action,
        model: 'gemini-helium',
        scene: {
          scene_number: targetSceneNumber,
          scene_title: String(sc.scene_title || `ฉากที่ ${targetSceneNumber}`),
          location: String(sc.location || 'ญี่ปุ่น'),
          time_of_day: String(sc.time_of_day || 'ยามค่ำคืน'),
          scene_content: sc.scene_content.trim(),
          continuity_summary: String(sc.continuity_summary || ''),
          featured_character_ids: Array.isArray(sc.featured_character_ids)
            ? sc.featured_character_ids.map(String)
            : [],
        },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'ไม่สามารถเชื่อมต่อ Gemini AI ได้';
      res.status(502).json({
        ok: false,
        error: `AI Engine เกิดข้อผิดพลาด: ${msg}`,
      });
    }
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
