import type { CharacterRelationshipEntity } from './types';

/**
 * Part 5: Interconnected Relationship Network across all 10 core characters.
 * Every character is connected to 3–4 peers with strict narrative continuity:
 * - No character knows secrets they did not witness or weren't explicitly told.
 * - Cameo appearances in the 130 scenes strictly respect these shared events & statuses.
 */
export const INITIAL_CHARACTER_RELATIONSHIPS: CharacterRelationshipEntity[] = [
  {
    id: 'rel_sakura_kaori',
    character_a: 'sakura',
    character_b: 'kaori',
    relationship_type: 'เพื่อนร่วมวงการพฤกษศาสตร์และสหายสนิท',
    closeness_level: 88,
    trust_level: 92,
    feelings_toward_each_other: 'อบอุ่น เข้าใจกันโดยไม่ต้องเอ่ยคำ มักแลกเปลี่ยนดอกไม้และกลิ่นหอมยามค่ำคืน',
    shared_events: [
      'ร่วมจัดนิทรรศการดอกซากุระและน้ำหอมวิสทีเรียที่เกียวโต',
      'คาโอริปรุงน้ำหอมกลิ่นชาขาว-ซากุระรุ่นพิเศษมอบให้เรือนชาของซากุระ',
    ],
    conflict_history:
      'เคยเห็นต่างกันครั้งหนึ่งเรื่องการเปิดเรือนพฤกษาให้แขกภายนอกเข้าชม แต่ปรับความเข้าใจกันอย่างอ่อนโยน',
    relationship_status: 'พันธมิตรใกล้ชิดที่ไว้ใจกันที่สุด',
    relationship_history:
      'รู้จักกันตั้งแต่งานประกวดศิลปะพฤกษศาสตร์เมื่อสองปีก่อน และคอยส่งวัตถุดิบดอกไม้หายากให้กันเสมอ',
  },
  {
    id: 'rel_sakura_hinata',
    character_a: 'sakura',
    character_b: 'hinata',
    relationship_type: 'ที่ปรึกษาด้านบูรณะเรือนไม้และพี่น้องทางใจ',
    closeness_level: 80,
    trust_level: 86,
    feelings_toward_each_other: 'ซากุระเคารพความอบอุ่นมั่นคงของฮินาตะ ส่วนฮินาตะเอ็นดูความตั้งใจของซากุระ',
    shared_events: [
      'ฮินาตะช่วยออกแบบช่องแสงธรรมชาติให้เรือนชาศาลเจ้าซากุระโดยไม่ทำลายโครงไม้โบราณ',
    ],
    conflict_history: 'ไม่มีความขัดแย้งรุนแรง มีเพียงความเป็นห่วงที่ทั้งคู่ชอบฝืนทำงานหนักเกินไป',
    relationship_status: 'กัลยาณมิตรที่ช่วยเหลือกันสม่ำเสมอ',
    relationship_history:
      'พบกันในงานอนุรักษ์สถาปัตยกรรมญี่ปุ่นและร่วมวางแผนฟื้นฟูเรือนชาศาลเจ้าให้รอดพ้นการรื้อถอน',
  },
  {
    id: 'rel_sakura_ayame',
    character_a: 'sakura',
    character_b: 'ayame',
    relationship_type: 'ผู้อุปถัมภ์ศิลปะและทายาทศาลเจ้า',
    closeness_level: 62,
    trust_level: 70,
    feelings_toward_each_other: 'ซากุระเกรงใจบารมีลึกลับของอายาเมะ ส่วนอายาเมะชื่นชมความบริสุทธิ์ใจที่ไม่เสแสร้งของซากุระ',
    shared_events: [
      'อายาเมะเคยสั่งช่ออิเคบานะขนาดใหญ่จากซากุระไปประดับโถงงานประมูลศิลปะในคฤหาสน์ราตรีสีทอง',
    ],
    conflict_history:
      'อายาเมะเคยเตือนซากุระอย่างตรงไปตรงมาว่าความใจดีเกินไปจะทำให้เสียที่ดินศาลเจ้าให้ญาติโลภมาก',
    relationship_status: 'เคารพซึ่งกันและกันและเริ่มเปิดใจมากขึ้น',
    relationship_history:
      'เชื่อมโยงผ่านวงการศิลปะชั้นสูง อายาเมะเป็นคนแรกที่แนะนำให้ซากุระตรวจสอบเอกสารสิทธิ์ที่ดินอย่างละเอียด',
  },
  {
    id: 'rel_mizuki_ayame',
    character_a: 'mizuki',
    character_b: 'ayame',
    relationship_type: 'พันธมิตรวงการศิลปะและคู่สนทนาผู้เท่าเทียม',
    closeness_level: 76,
    trust_level: 78,
    feelings_toward_each_other: 'ต่างชื่นชมความสุขุมเฉียบแหลมของกันและกัน แต่อยู่ในระยะที่รักษามารยาทชั้นสูง',
    shared_events: [
      'ร่วมจัดนิทรรศการศิลปะแสงใต้น้ำและภาพเขียนโบราณในงานกาล่าราตรีโอซาก้า',
      'อายาเมะช่วยสืบเบาะแสนักลงทุนเงาที่เชื่อมโยงกับอดีตคนรักของมิซึกิ',
    ],
    conflict_history: 'เคยปะทะคารมเรื่องลิขสิทธิ์การจัดแสงในห้องแสดงงาน แต่จบลงด้วยข้อตกลงที่ยุติธรรม',
    relationship_status: 'พันธมิตรเชิงกลยุทธ์ที่ไว้ใจกันได้ในยามวิกฤต',
    relationship_history:
      'พบกันในงานประมูลศิลปะเมื่อสองปีก่อน และต่างรับรู้ว่าอีกฝ่ายกำลังสู้กับเกมอำนาจในโลกของตน',
  },
  {
    id: 'rel_mizuki_kaori',
    character_a: 'mizuki',
    character_b: 'kaori',
    relationship_type: 'คู่หูออกแบบบรรยากาศแสงและกลิ่น',
    closeness_level: 74,
    trust_level: 82,
    feelings_toward_each_other: 'สงบ ละเมียดละไม และให้เกียรติพื้นที่ส่วนตัวของกันและกันอย่างสมบูรณ์',
    shared_events: [
      'สร้างโซนธาราแสงจันทร์ที่ผสานละอองกลิ่นลิลลี่ขาวและวิสทีเรียในพิพิธภัณฑ์สัตว์น้ำกลางคืน',
    ],
    conflict_history: 'ไม่เคยมีเรื่องบาดหมาง มีเพียงความต่างระหว่างแนวคิดวิทยาศาสตร์ของมิซึกิกับสัญชาตญาณของคาโอริ',
    relationship_status: 'เพื่อนร่วมงานคนสนิท',
    relationship_history:
      'มิซึกิเชิญคาโอริมาออกแบบกลิ่นประจำโถงพิพิธภัณฑ์จนกลายเป็นจุดขายระดับตำนานของโอซาก้า',
  },
  {
    id: 'rel_mizuki_yuki',
    character_a: 'mizuki',
    character_b: 'yuki',
    relationship_type: 'ผู้หลงใหลความเงียบงันและดนตรีคลาสสิก',
    closeness_level: 72,
    trust_level: 80,
    feelings_toward_each_other: 'สบายใจเมื่ออยู่ร่วมห้องเดียวกันแม้แทบไม่ต้องเอ่ยคำพูด',
    shared_events: [
      'ยูกิเคยได้รับเชิญไปเดี่ยวไวโอลินท่ามกลางโถงกระจกใต้น้ำในคืนปิดรอบพิเศษของมิซึกิ',
    ],
    conflict_history: 'ไม่มีความขัดแย้ง แต่ต่างฝ่ายต่างเก็บความลับส่วนตัวไว้ไม่ก้าวก่ายกัน',
    relationship_status: 'มิตรภาพอันเยือกเย็นแต่จริงใจ',
    relationship_history:
      'รู้จักกันผ่านงานแสดงดนตรีคลาสสิกในโอซาก้าและมักส่งบัตรเชิญรอบพิเศษให้กันเสมอ',
  },
  {
    id: 'rel_akari_mirai',
    character_a: 'akari',
    character_b: 'mirai',
    relationship_type: 'คู่หูเวทีเทศกาลและดนตรีอิเล็กทรอนิกส์',
    closeness_level: 90,
    trust_level: 88,
    feelings_toward_each_other: 'สนุกสนาน กระตุ้นไฟฝันให้กันเสมอ และพร้อมออกโรงปกป้องอีกฝ่ายทันที',
    shared_events: [
      'มิไรทำซาวด์รีมิกซ์กลองไทโกะผสมซินธ์ให้การแสดงเดี่ยวเทศกาลฤดูร้อนของอาการิ',
      'แอบหนีงานไปกินราเม็งเผ็ดตอนตีสองหลังซ้อมเวทีใหญ่ด้วยกันหลายครั้ง',
    ],
    conflict_history:
      'เคยเถียงกันเรื่องจังหวะบีตที่เร็วเกินไปจนทำให้อาการิเกือบเสียหลัก แต่กลายเป็นการแสดงที่ดีที่สุด',
    relationship_status: 'เพื่อนซี้สายพลังที่รู้ใจกันที่สุด',
    relationship_history:
      'พบกันในงานโชว์เคสศิลปินรุ่นใหม่ที่โตเกียวและตกลงร่วมโปรเจกต์ผสานดนตรีอนาคตกับการรำเปลวเพลิง',
  },
  {
    id: 'rel_akari_reina',
    character_a: 'akari',
    character_b: 'reina',
    relationship_type: 'ดาวรุ่งเวทีและผู้สนับสนุนลับแห่งกินซ่า',
    closeness_level: 58,
    trust_level: 64,
    feelings_toward_each_other: 'อาการิแอบหมั่นไส้ท่าทีเหนือชั้นของเรนะ แต่ลึกๆ ขอบคุณที่เรนะช่วยเปิดโอกาสให้',
    shared_events: [
      'เรนะเคยเปิดพื้นที่เลานจ์ให้ทีมเต้นของอาการิซ้อมรอบพิเศษและช่วยเจรจาสปอนเซอร์เทศกาลไฟ',
    ],
    conflict_history:
      'อาการิเคยเข้าใจผิดคิดว่าเรนะเข้ามาตีสนิทเพื่อผลประโยชน์ทางธุรกิจ ก่อนจะรู้ว่าเรนะแค่ชอบคนสู้ชีวิต',
    relationship_status: 'พี่น้องต่างขั้วที่แอบห่วงใยกัน',
    relationship_history:
      'เรนะประทับใจแววตาไม่ยอมแพ้ของอาการิตั้งแต่วันแรกที่เห็นเธอซ้อมเต้นท่ามกลางสายฝน',
  },
  {
    id: 'rel_akari_sora',
    character_a: 'akari',
    character_b: 'sora',
    relationship_type: 'เพื่อนสาวต่างเมืองผู้รักฤดูร้อน',
    closeness_level: 78,
    trust_level: 80,
    feelings_toward_each_other: 'อาการิหลงรักความสดใสอ่อนหวานของโซระ ส่วนโซระชื่นชมความกล้าหาญของอาการิ',
    shared_events: [
      'อาการิเคยไปแสดงระบำไฟในงานเทศกาลริมหาดเกาะลากูนของโซระเมื่อฤดูร้อนปีก่อน',
    ],
    conflict_history: 'ไม่เคยมีเรื่องบาดหมาง มีเพียงการแซวกันเรื่องหัวใจอย่างสนุกสนาน',
    relationship_status: 'เพื่อนสนิทข้ามเกาะที่ติดต่อกันเสมอ',
    relationship_history:
      'รู้จักกันจากเทศกาลดนตรีริมทะเลโอกินาวะและสัญญาว่าจะกลับมาดูพลุร่วมกันอีก',
  },
  {
    id: 'rel_reina_ayame',
    character_a: 'reina',
    character_b: 'ayame',
    relationship_type: 'คู่แข่งทางสังคมชั้นสูงและพันธมิตรลับแห่งรัตติกาล',
    closeness_level: 70,
    trust_level: 66,
    feelings_toward_each_other: 'เต็มไปด้วยแรงตึงเครียดเชิงชั้นเชิง ความเคารพ และความเข้าใจหัวอกสตรีผู้แบกอาณาจักร',
    shared_events: [
      'เผชิญหน้ากันในงานประมูลไวน์และภาพเขียนหายากที่กินซ่า',
      'แลกเปลี่ยนข่าวกรองเกี่ยวกับกลุ่มทุนที่จ้องฮุบทั้งเลานจ์ของเรนะและมรดกของอายาเมะ',
    ],
    conflict_history:
      'เคยแย่งประมูลภาพวาดกุหลาบทองคำและปะทะคารมกลางงานกาล่า แต่ความขัดแย้งนั้นกลับสร้างความนับถือลึกๆ',
    relationship_status: 'คู่ปรับที่รู้ทันกันทุกฝีก้าวและจับมือกันเฉพาะกิจ',
    relationship_history:
      'โคจรมาเจอกันในวงการนักสะสมและธุรกิจหรูแห่งโตเกียว ต่างฝ่ายต่างรู้ว่าอีกคนไม่ธรรมดา',
  },
  {
    id: 'rel_reina_mirai',
    character_a: 'reina',
    character_b: 'mirai',
    relationship_type: 'เจ้าของเลานจ์หรูและแขกวีไอพีลับ',
    closeness_level: 68,
    trust_level: 76,
    feelings_toward_each_other: 'เรนะเอ็นดูความฉลาดแสบซนของมิไร ส่วนมิไรไว้ใจว่าเรนะจะเก็บความลับตัวตนจริงของเธอได้',
    shared_events: [
      'เรนะเปิดห้องรับรองหลังบาร์ให้มิไรหลบปาปารัซซี่และนักข่าวในคืนที่เกิดดราม่าออนไลน์',
    ],
    conflict_history: 'เรนะเคยดุมิไรที่ประมาทเรื่องสัญญาค่ายเพลง แต่นั่นทำให้มิไรตาสว่างทันเวลา',
    relationship_status: 'พี่สาวที่ปรึกษาที่ไว้ใจได้ในยามคับขัน',
    relationship_history:
      'มิไรแอบมาฟังแผ่นเสียงไวนิลในเลานจ์ของเรนะยามดึกเพื่อหาแรงบันดาลใจแต่งเพลง',
  },
  {
    id: 'rel_kaori_ayame',
    character_a: 'kaori',
    character_b: 'ayame',
    relationship_type: 'นักปรุงน้ำหอมประจำคฤหาสน์และลูกค้าระดับสูงสุด',
    closeness_level: 72,
    trust_level: 79,
    feelings_toward_each_other: 'อายาเมะปกป้องพรสวรรค์ของคาโอริ ส่วนคาโอริสัมผัสได้ถึงความเหงาใต้กลิ่นไม้กฤษณาของอายาเมะ',
    shared_events: [
      'คาโอริปรุงกลิ่นกล้วยไม้ทองคำรุ่นเอ็กซ์คลูซีฟให้ห้องรับรองชั้นบนของคฤหาสน์อายาเมะ',
    ],
    conflict_history: 'อายาเมะเคยปฏิเสธไม่ให้คาโอริขายสูตรกลิ่นประจำคฤหาสน์ให้คนนอกอย่างเด็ดขาด',
    relationship_status: 'ความไว้วางใจอันประณีตและมั่นคง',
    relationship_history:
      'ติดต่อกันมายาวนานผ่านการสั่งปรุงน้ำหอมเฉพาะบุคคล และอายาเมะคอยกันนายทุนไม่ดีออกจากเรือนวิสทีเรีย',
  },
  {
    id: 'rel_yuki_hinata',
    character_a: 'yuki',
    character_b: 'hinata',
    relationship_type: 'ศิลปินเดี่ยวและสถาปนิกออกแบบเรือนดนตรี',
    closeness_level: 84,
    trust_level: 90,
    feelings_toward_each_other: 'ฮินาตะเป็นหนึ่งในไม่กี่คนที่ทำให้ยูกิยิ้มอย่างผ่อนคลายได้โดยไม่เกร็ง',
    shared_events: [
      'ฮินาตะออกแบบสตูดิโอซ้อมไวโอลินเรือนกระจกรับแสงธรรมชาติริมอ่าวให้ยูกิใช้พักฟื้นใจ',
    ],
    conflict_history: 'ไม่มีความขัดแย้ง มีเพียงความห่วงใยที่ยูกิแอบสังเกตว่าฮินาตะชอบฝืนยิ้มเวลาเหนื่อย',
    relationship_status: 'เพื่อนสนิทผู้เยียวยาใจกันและกัน',
    relationship_history:
      'รู้จักกันเมื่อฮินาตะมาขอคำปรึกษาเรื่องเสียงสะท้อนในอาคารหอประชุมดนตรีคามาคุระ',
  },
  {
    id: 'rel_yuki_mirai',
    character_a: 'yuki',
    character_b: 'mirai',
    relationship_type: 'ดนตรีคลาสสิกและดนตรีอิเล็กทรอนิกส์แห่งอนาคต',
    closeness_level: 66,
    trust_level: 74,
    feelings_toward_each_other: 'ยูกิมองว่ามิไรวุ่นวายแต่จริงใจ ส่วนมิไรปลื้มฝีมือไวโอลินของยูกิสุดหัวใจ',
    shared_events: [
      'ทดลองอัดเสียงไวโอลินสดผสมซาวด์อิเล็กทรอนิกส์ในสตูดิโอตอนตีสองจนเกิดเดโม่ลับสุดพิเศษ',
    ],
    conflict_history: 'เคยโต้เถียงเรื่องความบริสุทธิ์ของเสียงอะคูสติกกับซินธิไซเซอร์อย่างจริงจัง',
    relationship_status: 'คู่ทดลองดนตรีต่างขั้วที่เริ่มสนิทกัน',
    relationship_history:
      'มิไรเป็นฝ่ายตามตื๊อขอลองร่วมงานกับยูกิหลังประทับใจเสียงโซนาต้าในหอคอนเสิร์ต',
  },
  {
    id: 'rel_hinata_sora',
    character_a: 'hinata',
    character_b: 'sora',
    relationship_type: 'พันธมิตรอนุรักษ์ชายฝั่งและพี่สาวคนสนิท',
    closeness_level: 89,
    trust_level: 93,
    feelings_toward_each_other: 'อบอุ่นราวพี่น้องแท้ๆ ต่างรักท้องทะเลและธรรมชาติอย่างสุดหัวใจ',
    shared_events: [
      'ฮินาตะช่วยออกแบบโครงสร้างบาร์ไม้ไผ่ริมลากูนให้ทนพายุฤดูมรสุมโดยไม่รบกวนแนวปะการัง',
      'โซระส่งสมุนไพรทะเลและไข่มุกธรรมชาติมาให้ฮินาตะในวันเปิดตัวโครงการคามาคุระ',
    ],
    conflict_history: 'ไม่เคยขัดแย้ง มีแต่คอยปลอบใจกันเรื่องความกลัวที่จะสูญเสียสถานที่อันเป็นที่รัก',
    relationship_status: 'พี่น้องร่วมอุดมการณ์ที่ผูกพันแน่นแฟ้น',
    relationship_history:
      'รู้จักกันจากโครงการสถาปัตยกรรมชายฝั่งยั่งยืนเมื่อสามปีก่อนและช่วยเหลือกันมาตลอด',
  },
  {
    id: 'rel_sora_mizuki',
    character_a: 'sora',
    character_b: 'mizuki',
    relationship_type: 'นักดำน้ำทะเลธรรมชาติและนักชีววิทยาทางทะเล',
    closeness_level: 75,
    trust_level: 82,
    feelings_toward_each_other: 'โซระทำให้มิซึกิยิ้มออกได้ด้วยความสดใส ส่วนมิซึกิคอยให้คำแนะนำเชิงวิชาการแก่โซระ',
    shared_events: [
      'ร่วมสำรวจแนวปะการังและปรากฏการณ์แพลงก์ตอนเรืองแสงที่อ่าวลากูนโอกินาวะ',
    ],
    conflict_history: 'เคยเห็นต่างเรื่องการนำสิ่งมีชีวิตทะเลหายากเข้าจัดแสดง แต่ตกลงใช้ระบบอนุรักษ์ร่วมกัน',
    relationship_status: 'มิตรภาพแห่งท้องทะเล',
    relationship_history:
      'มิซึกิเดินทางลงเกาะใต้เพื่อวิจัยแพลงก์ตอนเรืองแสงและได้โซระเป็นผู้นำทางดำน้ำ',
  },
  {
    id: 'rel_hinata_mizuki',
    character_a: 'hinata',
    character_b: 'mizuki',
    relationship_type: 'สถาปนิกอนุรักษ์ชายฝั่งและนักวิจัยระบบนิเวศทางทะเล',
    closeness_level: 70,
    trust_level: 84,
    feelings_toward_each_other: 'ต่างเคารพความเชี่ยวชาญและความมุ่งมั่นในการปกป้องท้องทะเลของกันและกัน',
    shared_events: [
      'ร่วมแลกเปลี่ยนข้อมูลกระแสน้ำและแนวกันคลื่นธรรมชาติผ่านเครือข่ายอนุรักษ์ของโซระเพื่อปกป้องอ่าวคามาคุระและโอกินาวะ',
    ],
    conflict_history: 'ไม่เคยมีข้อขัดแย้ง มีเพียงความแตกต่างด้านสไตล์การทำงานระหว่างความอบอุ่นของฮินาตะกับความเคร่งครัดเชิงวิทยาศาสตร์ของมิซึกิ',
    relationship_status: 'พันธมิตรวิชาการด้านการอนุรักษ์ชายฝั่ง',
    relationship_history:
      'โซระเป็นผู้แนะนำให้ทั้งสองรู้จักกันและร่วมสนับสนุนข้อมูลวิทยาศาสตร์และโครงสร้างนิเวศชายฝั่งให้กันเสมอ',
  },
];

export function getRelationshipsForCharacter(
  characterId: string,
  allRelationships: CharacterRelationshipEntity[]
): CharacterRelationshipEntity[] {
  return allRelationships.filter(
    (rel) => rel.character_a === characterId || rel.character_b === characterId
  );
}

export function getDirectRelationship(
  charA: string,
  charB: string,
  allRelationships: CharacterRelationshipEntity[]
): CharacterRelationshipEntity | undefined {
  return allRelationships.find(
    (rel) =>
      (rel.character_a === charA && rel.character_b === charB) ||
      (rel.character_a === charB && rel.character_b === charA)
  );
}
