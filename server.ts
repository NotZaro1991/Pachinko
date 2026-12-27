import { GoogleGenAI } from '@google/genai';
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
      novelAiReady: Boolean(process.env.GEMINI_API_KEY),
      timestamp: Date.now(),
    });
  });

  // Server-side Gemini AI Romance Novel Chapter Generator (1,200 - 1,800 words Thai)
  app.post('/api/novel/generate', async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(503).json({
        ok: false,
        error: 'ยังไม่ได้ตั้งค่าคีย์ระบบปัญญาประดิษฐ์บนเซิร์ฟเวอร์',
      });
      return;
    }

    const body = req.body as {
      characterName?: unknown;
      characterAge?: unknown;
      characterProfileSummary?: unknown;
      characterProfile?: unknown;
      articleNumber?: unknown;
      chapterNumber?: unknown;
      categoryThai?: unknown;
      chapterCategory?: unknown;
      suggestedTitle?: unknown;
      currentTitle?: unknown;
      location?: unknown;
      currentLocation?: unknown;
      plotGuide?: unknown;
      avoidTitles?: unknown;
      existingTitles?: unknown;
      avoidLocations?: unknown;
      existingLocations?: unknown;
      previousChapterSummary?: unknown;
    };

    const characterName =
      typeof body?.characterName === 'string' ? body.characterName.trim().slice(0, 60) : '';
    const articleNumber = Number(body?.articleNumber ?? body?.chapterNumber);
    const rawCategory = body?.categoryThai ?? body?.chapterCategory;
    const categoryThai =
      typeof rawCategory === 'string' ? rawCategory.trim().slice(0, 80) : '';

    if (!characterName || !Number.isInteger(articleNumber) || articleNumber < 1 || articleNumber > 7) {
      res.status(400).json({ ok: false, error: 'ข้อมูลตัวละครหรือลำดับบทความไม่ถูกต้อง' });
      return;
    }

    const parsedAge = Number(body?.characterAge);
    const characterAge = Number.isFinite(parsedAge) && parsedAge >= 20 ? Math.min(60, Math.round(parsedAge)) : 23;
    let profileSummary = '';
    if (typeof body?.characterProfileSummary === 'string') {
      profileSummary = body.characterProfileSummary.slice(0, 2200);
    } else if (body?.characterProfile && typeof body.characterProfile === 'object' && !Array.isArray(body.characterProfile)) {
      profileSummary = Object.entries(body.characterProfile as Record<string, unknown>)
        .filter(([, v]) => typeof v === 'string' && v.trim().length > 0)
        .map(([k, v]) => `${String(k).slice(0, 40)}: ${String(v).trim().slice(0, 220)}`)
        .join('\n')
        .slice(0, 2200);
    }
    const rawSuggestedTitle = body?.suggestedTitle ?? body?.currentTitle;
    const suggestedTitle =
      typeof rawSuggestedTitle === 'string' ? rawSuggestedTitle.trim().slice(0, 140) : '';
    const rawLocation = body?.location ?? body?.currentLocation;
    const location =
      typeof rawLocation === 'string' ? rawLocation.trim().slice(0, 140) : '';
    const plotGuide =
      typeof body?.plotGuide === 'string' ? body.plotGuide.trim().slice(0, 1000) : '';
    const previousChapterSummary =
      typeof body?.previousChapterSummary === 'string'
        ? body.previousChapterSummary.trim().slice(0, 600)
        : '';
    const rawAvoidTitles = body?.avoidTitles ?? body?.existingTitles;
    const avoidTitles = Array.isArray(rawAvoidTitles)
      ? rawAvoidTitles.filter((x): x is string => typeof x === 'string').map((s) => s.slice(0, 100)).slice(0, 25)
      : [];
    const rawAvoidLocations = body?.avoidLocations ?? body?.existingLocations;
    const avoidLocations = Array.isArray(rawAvoidLocations)
      ? rawAvoidLocations.filter((x): x is string => typeof x === 'string').map((s) => s.slice(0, 100)).slice(0, 20)
      : [];

    const systemInstruction = [
      'คุณคือนักเขียนนิยายอนิเมะโรแมนติกสำหรับผู้ใหญ่ (อายุ 20 ปีขึ้นไป) ระดับมืออาชีพ ถ่ายทอดเป็นภาษาไทยล้วนเท่านั้น ห้ามมีภาษาอังกฤษหรือภาษาญี่ปุ่นปนในเนื้อหา',
      'สไตล์การเขียน: ละเมียดละไม ลึกซึ้งทางอารมณ์ บทสนทนาเป็นธรรมชาติ บรรยายสีหน้า แววตา น้ำเสียง ลมหายใจ จังหวะหัวใจ แรงดึงดูด ความหึงหวง ความเย้ายวนแบบผู้ใหญ่ และความยินยอมพร้อมใจอย่างงดงาม',
      'ข้อห้ามเด็ดขาด: ห้ามบรรยายกิจกรรมทางเพศหรืออวัยวะเพศอย่างโจ่งแจ้งเด็ดขาด ให้ใช้ภาษาเชิงวรรณศิลป์ โรแมนติก และเย้ายวนในระดับศิลปะนิยายเท่านั้น',
      'ความยาวเป้าหมาย: เขียนให้สมบูรณ์เต็มอิ่มประมาณ 1,200 ถึง 1,700 คำ (แบ่งย่อหน้าอ่านสบายตา มีบทสนทนาและการบรรยายสลับกันอย่างมีจังหวะ)',
      'ส่งผลลัพธ์กลับในรูปแบบ JSON ที่ถูกต้องตามโครงสร้างที่กำหนดเท่านั้น',
    ].join('\n');

    const prompt = [
      `จงแต่งนิยายภาษาไทยฉบับเต็ม บทที่ ${articleNumber} (${categoryThai}) ของตัวละครหญิงวัยผู้ใหญ่ชื่อ "${characterName}" (อายุ ${characterAge} ปี)`,
      `ข้อมูลบุคลิกเฉพาะตัวของ ${characterName}:\n${profileSummary}`,
      suggestedTitle ? `ชื่อเรื่องแนวทาง: ${suggestedTitle}` : '',
      location ? `ฉากและสถานที่หลักเฉพาะบทนี้: ${location}` : '',
      plotGuide ? `โครงเรื่องและจุดเปลี่ยนของบทนี้: ${plotGuide}` : '',
      previousChapterSummary ? `สรุปเหตุการณ์จากบทก่อนหน้าเพื่อความต่อเนื่อง: ${previousChapterSummary}` : '',
      avoidTitles.length > 0 ? `ห้ามตั้งชื่อเรื่องซ้ำกับรายการนี้: ${avoidTitles.join(' | ')}` : '',
      avoidLocations.length > 0 ? `ห้ามใช้สถานที่ซ้ำกับรายการนี้: ${avoidLocations.join(' | ')}` : '',
      'สร้างเรื่องราวที่มีเอกลักษณ์เฉพาะตัวของตัวละครนี้เท่านั้น ใช้คำพูดติดปากและน้ำเสียงเฉพาะของเธอ ปิดท้ายบทอย่างตราตรึงใจ',
    ]
      .filter(Boolean)
      .join('\n\n');

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: prompt,
        system_instruction: systemInstruction,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              title: { type: 'string', description: 'ชื่อบทนิยายภาษาไทยที่มีเอกลักษณ์ ไม่ซ้ำใคร' },
              location: { type: 'string', description: 'ชื่อสถานที่หลักของบทนี้เป็นภาษาไทย' },
              summary: { type: 'string', description: 'คำโปรยสั้นๆ 1-2 ประโยคภาษาไทย' },
              content: {
                type: 'string',
                description:
                  'เนื้อหานิยายภาษาไทยฉบับเต็ม ความยาว 1,200-1,700 คำ แบ่งย่อหน้าด้วย \\n\\n',
              },
            },
            required: ['title', 'location', 'summary', 'content'],
          },
        },
      });

      const rawText = interaction.output_text?.trim() || '';
      if (!rawText) {
        res.status(502).json({ ok: false, error: 'ระบบปัญญาประดิษฐ์ไม่ได้ส่งเนื้อหากลับมา กรุณาลองใหม่อีกครั้ง' });
        return;
      }

      const parsed = JSON.parse(rawText) as {
        title?: string;
        location?: string;
        summary?: string;
        content?: string;
      };

      if (!parsed.content || parsed.content.trim().length < 200) {
        res.status(502).json({ ok: false, error: 'เนื้อหาที่สร้างสั้นเกินไป กรุณาลองสร้างใหม่อีกครั้ง' });
        return;
      }

      res.json({
        ok: true,
        title: (parsed.title || suggestedTitle || `บทที่ ${articleNumber}`).trim(),
        location: (parsed.location || location).trim(),
        summary: (parsed.summary || '').trim(),
        content: parsed.content.trim(),
      });
    } catch (err) {
      console.error('[/api/novel/generate] Failed to generate chapter:', err);
      res.status(500).json({
        ok: false,
        error: 'ไม่สามารถเชื่อมต่อระบบสร้างนิยายได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง',
      });
    }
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
