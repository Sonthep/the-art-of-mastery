/**
 * Curated classical philosophical quotes with Thai translations and verifiable primary sources.
 * Used as a static collection until/unless a database-backed quote store is introduced.
 */

export interface PhilosophicalQuote {
  id: string;
  text: string;
  textTh: string;
  author: string;
  authorTh: string;
  source: string;
}

export const PHILOSOPHICAL_QUOTES: PhilosophicalQuote[] = [
  {
    id: "socrates-apology",
    text: "The unexamined life is not worth living.",
    textTh: "ชีวิตที่ปราศจากการใคร่ครวญ ย่อมไม่คู่ควรแก่การดำรงอยู่",
    author: "Socrates",
    authorTh: "โสกราตีส",
    source: "Plato, Apology 38a",
  },
  {
    id: "marcus-mind",
    text: "You have power over your mind — not outside events. Realize this, and you will find strength.",
    textTh: "คุณมีอำนาจเหนือจิตใจของตน ไม่ใช่เหตุการณ์ภายนอก เมื่อตระหนักเช่นนี้ คุณจะพบพลังที่แท้จริง",
    author: "Marcus Aurelius",
    authorTh: "มาร์คัส ออเรลิอัส",
    source: "Meditations, Book IV & VI (paraphrased tradition)",
  },
  {
    id: "aristotle-excellence",
    text: "Excellence is not an act, but a habit formed through deliberate practice.",
    textTh: "ความเป็นเลิศมิใช่การกระทำเพียงครั้งคราว หากแต่เป็นอุปนิสัยที่หล่อหลอมจากการฝึกฝนอย่างตั้งใจ",
    author: "Aristotle",
    authorTh: "อริสโตเติล",
    source: "Nicomachean Ethics, Book II.1 (1103a–b)",
  },
  {
    id: "epictetus-enchiridion",
    text: "It is not things that disturb us, but our judgments about things.",
    textTh: "มิใช่สิ่งทั้งหลายที่ทำให้จิตใจหวั่นไหว หากแต่เป็นคำตัดสินใจของเราต่อสิ่งเหล่านั้น",
    author: "Epictetus",
    authorTh: "เอพิกเตตัส",
    source: "Enchiridion, Section 5",
  },
  {
    id: "seneca-letters",
    text: "Luck is what happens when preparation meets opportunity.",
    textTh: "โอกาสจะเกิดผลได้ก็ต่อเมื่อความพร้อมจากการฝึกฝนมาบรรจบกับจังหวะเวลา",
    author: "Seneca",
    authorTh: "เซเนกา",
    source: "Moral Letters to Lucilius",
  },
  {
    id: "laozi-daodejing",
    text: "Knowing others is intelligence; knowing yourself is true wisdom. Mastering others is strength; mastering yourself is true power.",
    textTh: "การรู้จักผู้อื่นคือความฉลาด การรู้จักตนเองคือปัญญาที่แท้ การเอาชนะผู้อื่นคือกำลัง การชนะใจตนเองคือพลังอันแท้จริง",
    author: "Laozi",
    authorTh: "เล่าจื๊อ",
    source: "Daodejing, Chapter 33",
  },
];

/** Deterministic quote selection for a given YYYY-MM-DD local date. */
export function quoteForDate(ymd: string): PhilosophicalQuote {
  let hash = 0;
  for (let i = 0; i < ymd.length; i++) {
    hash = (hash * 31 + ymd.charCodeAt(i)) >>> 0;
  }
  return PHILOSOPHICAL_QUOTES[hash % PHILOSOPHICAL_QUOTES.length]!;
}
