export const ANNOUNCEMENT_STORAGE_KEY = 'goddess_pachinko_neon_ticker_v2';

export const DEFAULT_ANNOUNCEMENT_MESSAGES: readonly string[] = [
  '✦ ยินดีต้อนรับสู่ NEON CYBER',
  '✦ พลังแห่งเทพธิดากำลังตื่นขึ้น',
  '✦ ขอให้โชคชะตาอยู่ข้างคุณ',
  '✦ คลังนิยายมีข้อความใหม่',
  '✦ พลังรวมใกล้ถึงระดับโบนัสแล้ว',
  '✦ สะสมหลอดพลังงานรวม 5 เทพธิดา รับตัวคูณเริ่มต้น ×0.3',
  '✦ โหมด FEVER ทำงานเรียงลำดับ ขั้น 1 → ขั้น 2 → ขั้น 3 → ขั้น 1',
  '✦ ทุกการยิงและดีดฟลิปเปอร์ช่วยเติมพลังงานรวมอย่างเท่าเทียม',
];

export function loadAnnouncements(): string[] {
  return [...DEFAULT_ANNOUNCEMENT_MESSAGES];
}

export function appendQueuedAnnouncement(
  current: string[],
  message: string,
  maxQueueLength = 14
): string[] {
  const trimmed = message.trim();
  if (!trimmed) return current;
  // Avoid repeating identical latest announcement consecutively
  if (current.length > 0 && current[current.length - 1] === trimmed) {
    return current;
  }
  const next = [...current, trimmed];
  if (next.length > maxQueueLength) {
    return [
      ...DEFAULT_ANNOUNCEMENT_MESSAGES.slice(0, 5),
      ...next.slice(-(maxQueueLength - 5)),
    ];
  }
  return next;
}
