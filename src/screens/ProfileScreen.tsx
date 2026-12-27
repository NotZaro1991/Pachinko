import { useEffect, useState } from 'react';
import { LogIn, LogOut, Save, Shield, SlidersHorizontal } from 'lucide-react';
import { GODDESS_MAP } from '../data/characters';
import type { PlayerProfile, ScreenId, SessionResult } from '../types/game';

interface ProfileScreenProps {
  profile: PlayerProfile;
  authEmail: string | null;
  history: SessionResult[];
  loadingHistory: boolean;
  isAdmin: boolean;
  onSignInGoogle: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onUpdateDisplayName: (name: string) => Promise<void>;
  onNavigate: (screen: ScreenId) => void;
}

export function ProfileScreen({
  profile,
  authEmail,
  history,
  loadingHistory,
  isAdmin,
  onSignInGoogle,
  onSignOut,
  onUpdateDisplayName,
  onNavigate,
}: ProfileScreenProps) {
  const [nameInput, setNameInput] = useState(profile.displayName);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  // Sync input when Firebase Auth or cloud profile updates displayName asynchronously
  useEffect(() => {
    setNameInput(profile.displayName);
  }, [profile.displayName]);

  const activeGoddess = GODDESS_MAP[profile.selectedCharacterId];

  const handleSaveName = async () => {
    setSaving(true);
    setStatusMsg(null);
    try {
      await onUpdateDisplayName(nameInput);
      setStatusMsg('อัปเดตชื่อผู้เล่นเรียบร้อยแล้ว');
    } catch {
      setStatusMsg('ไม่สามารถอัปเดตชื่อผู้เล่นได้ในขณะนี้');
    } finally {
      setSaving(false);
    }
  };

  const handleGoogleLogin = async () => {
    setAuthBusy(true);
    setStatusMsg(null);
    try {
      await onSignInGoogle();
    } catch {
      setStatusMsg('หน้าต่างเข้าสู่ระบบถูกยกเลิกหรือถูกบล็อก');
    } finally {
      setAuthBusy(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-16 pt-6 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-xs font-medium tracking-widest text-pink-300/80">
            บันทึกสถิตินักยิงอาร์เคด
          </div>
          <h1 className="font-display mt-1 text-3xl font-bold text-white">โปรไฟล์ผู้เล่น</h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('settings')}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-xl border border-pink-400/25 bg-pink-500/10 px-4 py-2 text-xs font-semibold text-pink-100 hover:bg-pink-500/20 whitespace-nowrap shrink-0"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            ตั้งค่าตู้เกม
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-4 py-2 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25 whitespace-nowrap shrink-0"
            >
              <Shield className="h-3.5 w-3.5" />
              แผงควบคุมแอดมิน
            </button>
          )}
        </div>
      </div>

      {/* Account Card */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-pink-400/20 bg-[#0d0718]/90 p-6 shadow-xl lg:col-span-7">
          <div className="flex items-center gap-4">
            <img
              src={activeGoddess.imagePath}
              alt={activeGoddess.name}
              referrerPolicy="no-referrer"
              className="h-16 w-16 rounded-2xl border border-pink-400/35 object-cover object-top"
            />
            <div className="min-w-0 flex-1">
              <div className="text-xs text-zinc-400">
                {profile.isGuest ? 'โหมดผู้เยี่ยมชม (บันทึกในเครื่อง)' : `บัญชี Google · ${authEmail || ''}`}
              </div>
              <div className="truncate text-xl font-bold text-white">{profile.displayName}</div>
              <div className="mt-0.5 text-xs text-zinc-400">
                เทพธิดาประจำตู้: {activeGoddess.name} ({activeGoddess.japaneseName}) · สิทธิ์:{' '}
                {isAdmin ? 'ผู้ดูแลระบบ' : 'ผู้เล่น'}
              </div>
            </div>
          </div>

          {/* Display Name Editor */}
          <div className="mt-6 border-t border-white/10 pt-5">
            <label htmlFor="displayNameInput" className="block text-xs font-medium text-zinc-300">
              ชื่อที่แสดงในตู้เกม (แสดงบนกระดานอันดับโลก)
            </label>
            <div className="mt-2 flex flex-col gap-2 sm:flex-row">
              <input
                id="displayNameInput"
                type="text"
                maxLength={40}
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                className="min-h-[42px] flex-1 rounded-xl border border-pink-400/25 bg-[#150c26] px-3.5 text-sm text-white focus:border-pink-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleSaveName}
                disabled={saving}
                className="inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-pink-500 to-purple-500 px-4 text-xs font-bold text-white hover:opacity-95 disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                <Save className="h-3.5 w-3.5" />
                {saving ? 'กำลังบันทึก...' : 'บันทึกชื่อ'}
              </button>
            </div>
            {statusMsg && <p className="mt-2 text-xs text-emerald-300">{statusMsg}</p>}
          </div>

          {/* Auth Actions */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5">
            {profile.isGuest ? (
              <>
                <p className="max-w-sm text-xs text-zinc-400">
                  เข้าสู่ระบบด้วย Google เพื่อซิงค์ความคืบหน้าขึ้นคลาวด์ และส่งคะแนนที่ตรวจสอบโดยเซิร์ฟเวอร์ขึ้นกระดานอันดับโลก
                </p>
                <button
                  type="button"
                  onClick={handleGoogleLogin}
                  disabled={authBusy}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-r from-pink-500 to-purple-500 px-5 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  <LogIn className="h-4 w-4" />
                  {authBusy ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบด้วย Google'}
                </button>
              </>
            ) : (
              <>
                <p className="text-xs text-emerald-300">
                  เชื่อมต่อคลาวด์แล้ว · ความคืบหน้าและคะแนนจะซิงค์อัตโนมัติ
                </p>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 text-xs font-semibold text-zinc-200 hover:bg-white/10 whitespace-nowrap shrink-0"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  ออกจากระบบ (กลับโหมดผู้เยี่ยมชม)
                </button>
              </>
            )}
          </div>
        </div>

        {/* Lifetime Stats */}
        <div className="grid grid-cols-2 gap-4 rounded-2xl border border-pink-400/20 bg-[#0d0718]/90 p-6 shadow-xl lg:col-span-5">
          <div>
            <div className="text-xs text-zinc-400">คะแนนสะสมทั้งหมด</div>
            <div className="font-mono-num mt-1 text-2xl font-bold text-amber-300">
              {profile.totalPoints.toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-xs text-zinc-400">สถิติสูงสุดต่อรอบ</div>
            <div className="font-mono-num mt-1 text-2xl font-bold text-pink-300">
              {profile.bestScore.toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-xs text-zinc-400">จำนวนรอบที่เล่น</div>
            <div className="font-mono-num mt-1 text-xl font-bold text-white">
              {profile.sessionsPlayed}
            </div>
          </div>
          <div>
            <div className="text-xs text-zinc-400">ลูกเหล็กที่ยิงทั้งหมด</div>
            <div className="font-mono-num mt-1 text-xl font-bold text-white">
              {profile.totalBallsLaunched.toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-xs text-zinc-400">เข้าโหมดฟีเวอร์</div>
            <div className="font-mono-num mt-1 text-xl font-bold text-sky-300">
              {profile.feverCount}
            </div>
          </div>
          <div>
            <div className="text-xs text-zinc-400">เข้าซูเปอร์ฟีเวอร์</div>
            <div className="font-mono-num mt-1 text-xl font-bold text-emerald-300">
              {profile.superFeverCount}
            </div>
          </div>
        </div>
      </div>

      {/* Recent Game History Table */}
      <div className="mt-6 rounded-2xl border border-pink-400/20 bg-[#0d0718]/90 p-6 shadow-xl">
        <h2 className="font-display text-lg font-bold text-white">ประวัติการเล่นล่าสุด</h2>
        {loadingHistory ? (
          <p className="mt-4 text-sm text-zinc-400">กำลังโหลดประวัติการเล่น...</p>
        ) : history.length === 0 ? (
          <p className="mt-4 text-sm text-zinc-400">
            ยังไม่มีประวัติการเล่นที่บันทึกไว้ ลองเล่นปาจิงโกะให้จบรอบเพื่อบันทึกสถิติของคุณ
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[540px] text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-xs text-zinc-400">
                  <th className="pb-3 font-medium">เทพธิดา</th>
                  <th className="pb-3 font-medium">คะแนน</th>
                  <th className="pb-3 font-medium">ลูกเหล็ก</th>
                  <th className="pb-3 font-medium">คอมโบสูงสุด</th>
                  <th className="pb-3 font-medium">การยืนยัน</th>
                  <th className="pb-3 text-right font-medium">วันที่</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {history.map((h, i) => {
                  const g = GODDESS_MAP[h.characterId];
                  return (
                    <tr key={h.id || `${h.createdAtMs}-${i}`} className="text-zinc-200">
                      <td className="py-3 font-medium">{g.name}</td>
                      <td className="font-mono-num py-3 font-bold text-white">
                        {h.score.toLocaleString()}
                      </td>
                      <td className="font-mono-num py-3 text-zinc-400">{h.ballsLaunched}</td>
                      <td className="font-mono-num py-3 text-pink-300">{h.maxCombo}×</td>
                      <td className="py-3 text-xs text-emerald-300">
                        {h.serverVerified ? 'ยืนยันโดยเซิร์ฟเวอร์' : 'บันทึกในเครื่อง'}
                      </td>
                      <td className="font-mono-num py-3 text-right text-xs text-zinc-400">
                        {new Date(h.createdAtMs).toLocaleDateString('th-TH')}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
