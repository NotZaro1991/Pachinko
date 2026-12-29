import type { CabinetSkillId } from '../../data/cabinetCustomization';
import type { CabinetId } from './types';

export interface CabinetLoreEntry {
  id: CabinetId;
  boundSkillId: CabinetSkillId;
  originStory: string;
  cabinetMotto: string;
}

/**
 * 1:1 Permanent Binding between the 10 Mechanical Cabinets & the 10 Cabinet Skills,
 * plus authentic Japanese Shrine & Five Goddesses origin lore and unique cabinet mottos.
 */
export const CABINET_LORE_MAP: Record<CabinetId, CabinetLoreEntry> = {
  1: {
    id: 1,
    boundSkillId: 'lightning_spinners',
    originStory:
      'หลอมขึ้นจากเสาสายฟ้าแห่งศาลเจ้ามังกรอัสนีบนยอดเขาฟูจิ เพื่อถ่ายทอดแรงเหวี่ยงของพายุมังกรลงสู่ใบพัดทั้งกระดาน',
    cabinetMotto: 'สายฟ้ามังกรหมุนพลิกชะตา ทุกจังหวะคือพลังอันไร้ต้าน',
  },
  2: {
    id: 2,
    boundSkillId: 'magnet_pull',
    originStory:
      'ประดิษฐ์จากเปลือกหอยมุกและคริสตัลกระแสน้ำวนแห่งอ่าวซากามิ ที่เทพธิดามิซึกิประทานพลังดึงดูดโชคลาภไว้ใต้มหาสมุทร',
    cabinetMotto: 'สายน้ำสงบนิ่งดึงดูดทุกความมั่งคั่งให้ไหลรวมสู่จุดเดียว',
  },
  3: {
    id: 3,
    boundSkillId: 'rapid_storm',
    originStory:
      'รังสรรค์โดยช่างกลรุ่นใหม่แห่งย่านอากิฮาบาระ ผสานรางนีออนความเร็วแสงเข้ากับแกนยิงต่อเนื่องระดับอาร์เคดโตเกียว',
    cabinetMotto: 'แสงนีออนไม่เคยหลับ พายุลูกเหล็กพุ่งทะยานไร้ขีดจำกัด',
  },
  4: {
    id: 4,
    boundSkillId: 'golden_giant',
    originStory:
      'สร้างตามแบบวิหารทองคำคินคาคุจิในเกียวโต ประทับตราคำอวยพรทองคำบริสุทธิ์ให้ลูกเหล็กทุกนัดเปี่ยมพลังอันทรงเกียรติ',
    cabinetMotto: 'ประกายทองคำแห่งวิหารศักดิ์สิทธิ์ หนักแน่นมั่นคงทุกคะแนน',
  },
  5: {
    id: 5,
    boundSkillId: 'hyper_bounce',
    originStory:
      'ผลงานชิ้นเอกของปรมาจารย์นาฬิกากลสมัยเอโดะ ที่จัดวางเฟืองและหมุดสปริงให้ทุกแรงกระเด้งประสานกันอย่างลงตัว',
    cabinetMotto: 'ทุกเฟืองที่ขยับ ทุกหมุดที่กระทบ ล้วนคำนวณเพื่อชัยชนะ',
  },
  6: {
    id: 6,
    boundSkillId: 'fever_surge',
    originStory:
      'ถือกำเนิดจากเปลวเพลิงอมตะแห่งหงส์เพลิงสุริยันที่เทพธิดาอากาเนะเฝ้ารักษา เร่งจังหวะฟีเวอร์ให้ลุกโชนเหนือใคร',
    cabinetMotto: 'เปลวไฟหงส์อมตะไม่เคยมอด ปลุกฟีเวอร์ให้ลุกโชนทะลุฟ้า',
  },
  7: {
    id: 7,
    boundSkillId: 'moon_float',
    originStory:
      'แกะสลักจากผลึกน้ำแข็งบริสุทธิ์ใต้แสงจันทร์แห่งเทือกเขาฮอกไกโด ทำให้ลูกเหล็กลอยละล่องนุ่มนวลราวไร้น้ำหนัก',
    cabinetMotto: 'ท่ามกลางความเยือกเย็นใต้แสงจันทร์ วิถีแห่งโชคย่อมแม่นยำเสมอ',
  },
  8: {
    id: 8,
    boundSkillId: 'split_shot',
    originStory:
      'ตู้ทดลองกลไกลมหมุนจากหอคอยเมฆา ที่สามารถแยกเงาลูกเหล็กออกเป็นพายุหลายสายได้ในจังหวะยิงต่อเนื่อง',
    cabinetMotto: 'หนึ่งนัดปลุกพายุลูกเหล็ก แตกเงาโหมกระหน่ำทั่วทั้งกระดาน',
  },
  9: {
    id: 9,
    boundSkillId: 'lucky_gates',
    originStory:
      'สร้างใต้ร่มซากุระพันปีแห่งสวนโยชิโนะ ที่เทพธิดาซากุระโปรยกลีบดอกไม้เปิดปากช่องรางวัลต้อนรับผู้มีวาสนา',
    cabinetMotto: 'เมื่อกลีบซากุระโปรยปราย ประตูแห่งโชคลาภย่อมเปิดออกเสมอ',
  },
  10: {
    id: 10,
    boundSkillId: 'divine_score',
    originStory:
      'ตู้จักรพรรดิสูงสุดแห่งหอวิหารห้าเทพธิดา รวบรวมพรศักดิ์สิทธิ์จากดวงดาวทั้งห้าเพื่อทวีคูณคะแนนสู่จุดสูงสุด',
    cabinetMotto: 'บัลลังก์แห่งห้าเทพธิดา ประทานพรคูณคะแนนสู่ตำนานนิรันดร์',
  },
};

export function getCabinetBoundSkillId(cabinetId: CabinetId): CabinetSkillId {
  return CABINET_LORE_MAP[cabinetId]?.boundSkillId ?? 'lightning_spinners';
}
