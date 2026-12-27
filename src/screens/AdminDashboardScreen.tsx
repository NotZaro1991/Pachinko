import { useEffect, useState } from 'react';
import { Activity, RefreshCw, Save, ShieldAlert, Unlock } from 'lucide-react';
import { ALL_CHARACTER_IDS, FIVE_GODDESSES, GODDESS_MAP } from '../data/characters';
import { firestoreConnectionStatus } from '../firebase';
import {
  adminUnlockAllForPlayer,
  fetchAdminOverview,
  saveAdminGameConfig,
  verifyAdminWithServer,
} from '../services/gameStore';
import type { GameConfig, PlayerProfile, SessionResult } from '../types/game';

interface AdminDashboardScreenProps {
  isAdmin: boolean;
  config: GameConfig;
  physicsFps: number;
  onConfigUpdated: (next: GameConfig) => void;
}

interface HealthSnapshot {
  status: string;
  uptimeSeconds: number;
  firebaseConfigured: boolean;
  scoreValidationActive: boolean;
}

export function AdminDashboardScreen({
  isAdmin,
  config,
  physicsFps,
  onConfigUpdated,
}: AdminDashboardScreenProps) {
  const [tab, setTab] = useState<'config' | 'characters' | 'players' | 'stats' | 'diagnostics'>(
    'config'
  );
  const [draft, setDraft] = useState<GameConfig>(config);
  const [serverVerifiedAdmin, setServerVerifiedAdmin] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [players, setPlayers] = useState<PlayerProfile[]>([]);
  const [sessions, setSessions] = useState<SessionResult[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [health, setHealth] = useState<HealthSnapshot | null>(null);

  useEffect(() => {
    setDraft(config);
  }, [config]);

  const loadDiagnosticsAndData = async () => {
    setLoadingData(true);
    setFeedback(null);
    try {
      const [verified, healthRes] = await Promise.all([
        verifyAdminWithServer(),
        fetch('/api/health')
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null),
      ]);
      setServerVerifiedAdmin(verified);
      if (healthRes) setHealth(healthRes as HealthSnapshot);

      if (isAdmin) {
        const overview = await fetchAdminOverview();
        setPlayers(overview.players);
        setSessions(overview.recentSessions);
      }
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'ไม่สามารถโหลดข้อมูลผู้ดูแลระบบได้');
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    if (isAdmin) {
      void loadDiagnosticsAndData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin]);

  if (!isAdmin) {
    return (
      <div className="mx-auto flex max-w-lg flex-1 flex-col items-center justify-center px-4 py-20 text-center">
        <ShieldAlert className="h-10 w-10 text-amber-400" />
        <h1 className="font-display mt-4 text-2xl font-bold text-white">
          จำกัดสิทธิ์เฉพาะผู้ดูแลระบบ
        </h1>
        <p className="mt-2 text-sm text-zinc-400">
          แผงควบคุมนี้อยู่ภายใต้การตรวจสอบสิทธิ์ผู้ดูแลระบบของ Firebase และโทเคนเซิร์ฟเวอร์
          กรุณาเข้าสู่ระบบด้วยบัญชีแอดมินที่หน้าโปรไฟล์
        </p>
      </div>
    );
  }

  const handleSaveConfig = async () => {
    setSaving(true);
    setFeedback(null);
    try {
      await saveAdminGameConfig(draft);
      onConfigUpdated(draft);
      setFeedback('บันทึกการตั้งค่าตู้เกมลง Firestore และปรับใช้ทันทีเรียบร้อยแล้ว');
    } catch {
      setFeedback('บันทึกไม่สำเร็จ กรุณาตรวจสอบสิทธิ์ผู้ดูแลระบบ');
    } finally {
      setSaving(false);
    }
  };

  const handleUnlockAll = async (uid: string) => {
    try {
      await adminUnlockAllForPlayer(uid);
      setPlayers((prev) =>
        prev.map((p) =>
          p.uid === uid ? { ...p, unlockedCharacters: [...ALL_CHARACTER_IDS] } : p
        )
      );
      setFeedback('ปลดล็อกเทพธิดาครบทั้ง 10 องค์ให้ผู้เล่นเรียบร้อยแล้ว');
    } catch {
      setFeedback('ไม่สามารถอัปเดตสถานะการปลดล็อกของผู้เล่นได้');
    }
  };

  const totalSessionsPoints = sessions.reduce((s, x) => s + x.score, 0);
  const totalBallsAll = sessions.reduce((s, x) => s + x.ballsLaunched, 0);
  const feverSessions = sessions.filter((s) => s.feverTriggered).length;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-16 pt-6 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-xs font-medium tracking-widest text-emerald-300">
            ระบบควบคุมตู้เกมสำหรับแอดมิน ·{' '}
            {serverVerifiedAdmin ? 'ยืนยันโทเคนเซิร์ฟเวอร์แล้ว' : 'กำลังตรวจสอบโทเคน'}
          </div>
          <h1 className="font-display mt-1 text-3xl font-bold text-white">แผงควบคุมแอดมิน</h1>
        </div>
        <button
          type="button"
          onClick={loadDiagnosticsAndData}
          disabled={loadingData}
          className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-xl border border-pink-400/25 bg-pink-500/10 px-4 text-xs font-semibold text-pink-100 hover:bg-pink-500/20"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loadingData ? 'animate-spin' : ''}`} />
          รีเฟรชข้อมูล
        </button>
      </div>

      {/* Admin Section Tabs */}
      <div className="mt-5 flex flex-wrap gap-1 rounded-xl border border-pink-400/20 bg-[#0d0718] p-1">
        {(
          [
            ['config', 'ตั้งค่าคะแนนและเกม'],
            ['characters', 'จัดการเทพธิดา'],
            ['players', 'จัดการผู้เล่น'],
            ['stats', 'สถิติการเล่น'],
            ['diagnostics', 'ตรวจสอบระบบ'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`cursor-pointer rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              tab === id
                ? 'bg-gradient-to-r from-pink-500 to-purple-500 text-white'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {feedback && (
        <div className="mt-4 rounded-xl border border-emerald-400/35 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-200">
          {feedback}
        </div>
      )}

      {/* TAB 1: Score, Game, Sound & Lighting Settings */}
      {tab === 'config' && (
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-pink-400/20 bg-[#0d0718]/90 p-6">
            <h2 className="text-base font-semibold text-white">ตั้งค่าคะแนนแต่ละช่องประตู</h2>
            <div className="mt-4 grid grid-cols-2 gap-4">
              {(
                [
                  ['ช่องเริ่มต้น', 'normal'],
                  ['ช่องเทพธิดา', 'character'],
                  ['ช่องโบนัส', 'bonus'],
                  ['ช่องฟีเวอร์', 'fever'],
                  ['ช่องซูเปอร์', 'super'],
                ] as const
              ).map(([label, key]) => (
                <div key={key}>
                  <label className="block text-xs text-zinc-400">{label}</label>
                  <input
                    type="number"
                    min={5}
                    max={2000}
                    value={draft.scores[key]}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        scores: { ...draft.scores, [key]: Number(e.target.value) },
                      })
                    }
                    className="font-mono-num mt-1.5 w-full rounded-xl border border-white/15 bg-zinc-900 px-3 py-2 text-sm text-white"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-pink-400/20 bg-[#0d0718]/90 p-6">
            <h2 className="text-base font-semibold text-white">
              ลูกเหล็กเริ่มต้น แสงไฟ และค่าเสียงเริ่มต้น
            </h2>
            <div className="mt-4 grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-zinc-400">จำนวนลูกเหล็กเริ่มต้น</label>
                <input
                  type="number"
                  min={20}
                  max={200}
                  value={draft.startingBalls}
                  onChange={(e) => setDraft({ ...draft, startingBalls: Number(e.target.value) })}
                  className="font-mono-num mt-1.5 w-full rounded-xl border border-white/15 bg-zinc-900 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-400">ระยะเวลาฟีเวอร์ (วินาที)</label>
                <input
                  type="number"
                  min={8}
                  max={60}
                  value={draft.feverDurationSec}
                  onChange={(e) =>
                    setDraft({ ...draft, feverDurationSec: Number(e.target.value) })
                  }
                  className="font-mono-num mt-1.5 w-full rounded-xl border border-white/15 bg-zinc-900 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-400">พรีเซ็ตแสงไฟ RGB</label>
                <select
                  value={draft.lightingPreset}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      lightingPreset: e.target.value as GameConfig['lightingPreset'],
                    })
                  }
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-zinc-900 px-3 py-2 text-sm text-white"
                >
                  <option value="arcade_full">นีออนฟูลสเปกตรัมเต็มกำลัง</option>
                  <option value="soft_luxury">แสงหรูหรานุ่มนวล</option>
                  <option value="minimal">มินิมอลเรียบหรู</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-zinc-400">ระดับเสียง SFX เริ่มต้น (0–1)</label>
                <input
                  type="number"
                  step={0.05}
                  min={0}
                  max={1}
                  value={draft.defaultSfxVolume}
                  onChange={(e) =>
                    setDraft({ ...draft, defaultSfxVolume: Number(e.target.value) })
                  }
                  className="font-mono-num mt-1.5 w-full rounded-xl border border-white/15 bg-zinc-900 px-3 py-2 text-sm text-white"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={handleSaveConfig}
              disabled={saving}
              className="mt-6 inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl bg-emerald-400 px-5 text-sm font-bold text-zinc-950 hover:bg-emerald-300 disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              {saving ? 'กำลังบันทึกลง Firestore...' : 'บันทึกการตั้งค่าและใช้งานทันที'}
            </button>
          </div>
        </div>
      )}

      {/* TAB 2: Character Management */}
      {tab === 'characters' && (
        <div className="mt-6 rounded-2xl border border-pink-400/20 bg-[#0d0718]/90 p-6">
          <h2 className="text-base font-semibold text-white">ตั้งค่าห้าเทพธิดา</h2>
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="block text-xs text-zinc-400">คะแนนปลดล็อก ยูกิ (แต้ม)</label>
              <input
                type="number"
                min={0}
                max={50000}
                value={draft.characterUnlockOverrides.yuki ?? 800}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    characterUnlockOverrides: {
                      ...draft.characterUnlockOverrides,
                      yuki: Number(e.target.value),
                    },
                  })
                }
                className="font-mono-num mt-1.5 w-full rounded-xl border border-white/15 bg-zinc-900 px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400">คะแนนปลดล็อก ฮินาตะ (แต้ม)</label>
              <input
                type="number"
                min={0}
                max={100000}
                value={draft.characterUnlockOverrides.hinata ?? 2000}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    characterUnlockOverrides: {
                      ...draft.characterUnlockOverrides,
                      hinata: Number(e.target.value),
                    },
                  })
                }
                className="font-mono-num mt-1.5 w-full rounded-xl border border-white/15 bg-zinc-900 px-3 py-2 text-sm text-white"
              />
            </div>
          </div>
          <div className="mt-4">
            <label className="block text-xs text-zinc-400">
              ข้อความต้อนรับพิเศษของ ซากุระ (ไม่เกิน 160 ตัวอักษร)
            </label>
            <input
              type="text"
              maxLength={160}
              value={
                draft.characterDialogueOverrides.sakura ?? FIVE_GODDESSES[0].dialogues.greeting
              }
              onChange={(e) =>
                setDraft({
                  ...draft,
                  characterDialogueOverrides: {
                    ...draft.characterDialogueOverrides,
                    sakura: e.target.value,
                  },
                })
              }
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-zinc-900 px-3 py-2 text-sm text-white"
            />
          </div>
          <button
            type="button"
            onClick={handleSaveConfig}
            disabled={saving}
            className="mt-5 inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl bg-emerald-400 px-5 text-xs font-bold text-zinc-950 hover:bg-emerald-300"
          >
            <Save className="h-3.5 w-3.5" />
            บันทึกการตั้งค่าตัวละคร
          </button>
        </div>
      )}

      {/* TAB 3: Player Management */}
      {tab === 'players' && (
        <div className="mt-6 rounded-2xl border border-pink-400/20 bg-[#0d0718]/90 p-6">
          <h2 className="text-base font-semibold text-white">รายชื่อผู้เล่นที่เชื่อมต่อคลาวด์</h2>
          {players.length === 0 ? (
            <p className="mt-4 text-sm text-zinc-400">ยังไม่มีผู้เล่นลงทะเบียนบนคลาวด์</p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-sm">
                <thead>
                  <tr className="border-b border-white/10 text-xs text-zinc-400">
                    <th className="pb-3 font-medium">ชื่อผู้เล่น</th>
                    <th className="pb-3 font-medium">คะแนนสะสม</th>
                    <th className="pb-3 font-medium">สถิติสูงสุด</th>
                    <th className="pb-3 font-medium">เทพธิดา</th>
                    <th className="pb-3 text-right font-medium">การจัดการ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {players.map((p) => (
                    <tr key={p.uid} className="text-zinc-200">
                      <td className="py-3 font-semibold">{p.displayName}</td>
                      <td className="font-mono-num py-3 text-amber-300">
                        {p.totalPoints.toLocaleString()}
                      </td>
                      <td className="font-mono-num py-3 text-white">
                        {p.bestScore.toLocaleString()}
                      </td>
                      <td className="font-mono-num py-3 text-zinc-400">
                        {p.unlockedCharacters.length}/{FIVE_GODDESSES.length}
                      </td>
                      <td className="py-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleUnlockAll(p.uid)}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-white/10"
                        >
                          <Unlock className="h-3.5 w-3.5" />
                          ปลดล็อกครบ 10 องค์
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: Aggregate Game Statistics */}
      {tab === 'stats' && (
        <div className="mt-6 space-y-6">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="rounded-2xl border border-pink-400/20 bg-[#0d0718]/90 p-5">
              <div className="text-xs text-zinc-400">ผู้เล่นที่ลงทะเบียน</div>
              <div className="font-mono-num mt-1 text-2xl font-bold text-white">
                {players.length}
              </div>
            </div>
            <div className="rounded-2xl border border-pink-400/20 bg-[#0d0718]/90 p-5">
              <div className="text-xs text-zinc-400">รอบการเล่นล่าสุด</div>
              <div className="font-mono-num mt-1 text-2xl font-bold text-pink-300">
                {sessions.length}
              </div>
            </div>
            <div className="rounded-2xl border border-pink-400/20 bg-[#0d0718]/90 p-5">
              <div className="text-xs text-zinc-400">คะแนนรวมที่ยืนยันแล้ว</div>
              <div className="font-mono-num mt-1 text-2xl font-bold text-amber-300">
                {totalSessionsPoints.toLocaleString()}
              </div>
            </div>
            <div className="rounded-2xl border border-pink-400/20 bg-[#0d0718]/90 p-5">
              <div className="text-xs text-zinc-400">รอบฟีเวอร์ / ลูกเหล็ก</div>
              <div className="font-mono-num mt-1 text-2xl font-bold text-sky-300">
                {feverSessions} · {totalBallsAll}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-pink-400/20 bg-[#0d0718]/90 p-6">
            <h2 className="text-base font-semibold text-white">รอบการเล่นที่ยืนยันล่าสุด</h2>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[540px] text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-zinc-400">
                    <th className="pb-2 font-medium">ผู้เล่น</th>
                    <th className="pb-2 font-medium">เทพธิดา</th>
                    <th className="pb-2 font-medium">คะแนน</th>
                    <th className="pb-2 font-medium">ลูกเหล็ก</th>
                    <th className="pb-2 font-medium">คอมโบสูงสุด</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-zinc-200">
                  {sessions.slice(0, 12).map((s) => (
                    <tr key={s.id}>
                      <td className="py-2.5 font-medium">{s.displayName}</td>
                      <td className="py-2.5">{GODDESS_MAP[s.characterId].name}</td>
                      <td className="font-mono-num py-2.5 font-bold">{s.score.toLocaleString()}</td>
                      <td className="font-mono-num py-2.5">{s.ballsLaunched}</td>
                      <td className="font-mono-num py-2.5">{s.maxCombo}×</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: Live System Diagnostics */}
      {tab === 'diagnostics' && (
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-pink-400/20 bg-[#0d0718]/90 p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Activity className="h-4 w-4 text-emerald-400" />
              API ตรวจสอบคะแนนฝั่งเซิร์ฟเวอร์
            </div>
            <dl className="mt-4 space-y-2 text-xs">
              <div className="flex justify-between">
                <dt className="text-zinc-400">สถานะเซิร์ฟเวอร์</dt>
                <dd className="font-mono-num text-emerald-300">
                  {health ? health.status.toUpperCase() : 'ไม่สามารถเชื่อมต่อ'}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-zinc-400">เวลาทำงานต่อเนื่อง</dt>
                <dd className="font-mono-num text-zinc-200">
                  {health ? `${health.uptimeSeconds} วินาที` : '—'}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-zinc-400">ยืนยันโทเคนแอดมิน</dt>
                <dd className="font-mono-num text-emerald-300">
                  {serverVerifiedAdmin ? 'ผ่านการยืนยัน (RS256)' : 'รอตรวจสอบ'}
                </dd>
              </div>
            </dl>
          </div>

          <div className="rounded-2xl border border-pink-400/20 bg-[#0d0718]/90 p-5">
            <div className="text-sm font-semibold text-white">เอนจินฟิสิกส์และฐานข้อมูล</div>
            <dl className="mt-4 space-y-2 text-xs">
              <div className="flex justify-between">
                <dt className="text-zinc-400">การเชื่อมต่อ Firestore</dt>
                <dd className="font-mono-num text-sky-300">
                  {firestoreConnectionStatus.toUpperCase()}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-zinc-400">ความถี่คำนวณฟิสิกส์ Matter.js</dt>
                <dd className="font-mono-num text-zinc-200">120 Hz (8.33ms)</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-zinc-400">เฟรมเรตการเรนเดอร์ล่าสุด</dt>
                <dd className="font-mono-num text-zinc-200">{physicsFps} FPS</dd>
              </div>
            </dl>
          </div>
        </div>
      )}
    </div>
  );
}
