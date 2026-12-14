/**
 * Single source of truth for facts about the practice.
 * Every page reads from here, so an address, hour or number only ever needs changing once.
 */

/**
 * The practice's own listing on Google Maps. The ID pins that exact listing. Google asks for the
 * written name and address alongside it, and falls back to that text if the ID ever stops matching.
 * (The ID is the one inside the directions link the practice shared: its place reference
 * 0x3bc2c1a7ad150f9b:0x1f3ba9bfa49b5835, written the way Google's link format expects.)
 */
const MAPS_PLACE_ID = 'ChIJmw8VrafBwjsRNVibpL-pOx8';
const MAPS_PLACE_TEXT = encodeURIComponent(
  'MindKatha, 001, Ground Floor, Disha Eternia Society, Sakore Nagar, Viman Nagar, Pune 411014'
);

export const PRACTICE = {
  name: 'MindKatha',
  legalName: 'MindKatha Psychotherapy Practice',
  url: 'https://mindkatha.com',

  clinician: {
    name: 'Leona Lahkar',
    role: 'Clinical Psychologist',
    qualification: 'M.A. Clinical Psychology & PDCP',
    rciNumber: 'A78884',
    languages: ['English', 'Hindi', 'Assamese']
  },

  address: {
    line1: '001, Ground Floor, Disha Eternia Society',
    line2: 'Sakore Nagar, Viman Nagar',
    city: 'Pune',
    postcode: '411014',
    oneLine: '001, Ground Floor, Disha Eternia Society, Sakore Nagar, Viman Nagar, Pune 411014'
  },

  /** The practice's listing on Google Maps. A plain link: no API key, nothing embedded. */
  mapsUrl: `https://www.google.com/maps/search/?api=1&query=${MAPS_PLACE_TEXT}&query_place_id=${MAPS_PLACE_ID}`,
  /** Google Maps directions to the clinic, from wherever the visitor is. */
  directionsUrl: `https://www.google.com/maps/dir/?api=1&destination=${MAPS_PLACE_TEXT}&destination_place_id=${MAPS_PLACE_ID}`,

  hours: '3:00 – 5:00 PM and 7:00 – 9:00 PM IST',
  email: 'psychotherapy.leona@gmail.com',
  instagram: 'https://www.instagram.com/mindkatha/',

  /**
   * The practice's WhatsApp number in international format, digits only (e.g. '919812345678').
   * Left empty on purpose: no practice number exists anywhere in the project, and one must not be guessed.
   * Fill it in and a "Message on WhatsApp" option appears on the contact page and in the booking fallback.
   */
  whatsappNumber: '' as string
} as const;

/**
 * The languages sessions are offered in, as one phrase: spokenLanguages(' & ') gives
 * "English, Hindi & Assamese". Pages build their sentences from this, so the list lives in one place.
 */
export function spokenLanguages(beforeLast: string): string {
  const all: readonly string[] = PRACTICE.clinician.languages;
  if (all.length < 2) return all.join('');
  return `${all.slice(0, -1).join(', ')}${beforeLast}${all[all.length - 1]}`;
}

export interface Helpline {
  name: string;
  detail: string;
  display: string;
  tel: string;
}

/** Crisis lines shown in the footer, on the contact page and in the legal text. */
export const HELPLINES: Helpline[] = [
  { name: 'Emergency services', detail: 'Immediate danger', display: '112', tel: '112' },
  { name: 'Tele-MANAS', detail: 'Govt. of India, 24×7', display: '14416', tel: '14416' },
  { name: 'Vandrevala Foundation', detail: '24×7', display: '+91 9999 666 555', tel: '+919999666555' },
  { name: 'AASRA', detail: '24×7', display: '+91 98204 66726', tel: '+919820466726' }
];

export interface Faq {
  question: string;
  answer: string;
}

/** Shown on the home page. Mirrors the FAQPage structured data in index.html. */
export const HOME_FAQS: Faq[] = [
  {
    question: 'What happens during the first 60-minute intake session?',
    answer:
      'Your first session is a collaborative, unhurried conversation. Together with Leona Lahkar (RCI-licensed Clinical Psychologist, Reg. #A78884), you will explore what brings you in, review relevant personal and medical context, identify immediate stressors, and co-create a clear clinical roadmap.'
  },
  {
    question: 'How does the Adult ADHD diagnostic evaluation work?',
    answer:
      'Our Adult ADHD assessment is conducted across two structured phases using gold-standard clinical tools (including DIVA-5 and cognitive/executive batteries). We evaluate childhood and adult symptom presentation, screen for overlapping conditions like anxiety or burnout, and provide a signed clinical report along with a 1-on-1 debriefing session.'
  },
  {
    question: 'Can I switch between in-person clinic sessions in Pune and online telehealth?',
    answer:
      'Yes, seamlessly. Many clients in Pune attend key sessions in person at our Disha Eternia clinic in Viman Nagar and switch to encrypted video telehealth during busy workweeks or travel. We also serve clients across Mumbai, Bengaluru, Delhi NCR, and international time zones.'
  },
  {
    question: 'Is everything I share strictly confidential?',
    answer:
      'Yes. MindKatha adheres strictly to Rehabilitation Council of India (RCI) clinical ethics and the DPDP Act 2023. Your attendance, clinical notes, and diagnostic findings are never shared with employers, family members, or third parties without your explicit written consent, except in legally mandated situations of imminent physical harm.'
  },
  {
    question: 'Do you prescribe psychiatric medication?',
    answer:
      'As a clinical psychology practice, our focus is evidence-based psychotherapy, somatic regulation, and standardized diagnostic testing. When medication evaluation is clinically beneficial, we coordinate with trusted, neuro-affirming psychiatrists in Pune and across India.'
  }
];

/** Shown on the contact page: the practical questions. */
export const PRACTICAL_FAQS: Faq[] = [
  {
    question: 'Do you accept insurance or corporate panels?',
    answer:
      'MindKatha operates exclusively as an out-of-network clinical provider. We intentionally do not join insurance panels in order to prevent corporate adjusters from dictating your diagnosis, frequency, or modality of therapy. You are billed directly at the end of each session. On request, we generate an itemized clinical receipt that you can submit to your private insurer or corporate reimbursement program.'
  },
  {
    question: 'What happens in my first intake session?',
    answer:
      'The initial consultation is a structured 50-minute evaluation focused on mapping your personal narrative. We spend the first half exploring relational dynamics and life context, and the second half assessing current nervous system regulation and burnout triggers. Together, we co-create an actionable, pressure-free care roadmap.'
  },
  {
    question: 'Is digital video therapy as effective as in-person?',
    answer:
      'Yes. Extensive clinical outcome studies indicate that secure video telehealth maintains identical therapeutic efficacy rates to physical clinic visits for CBT, ACT, and Narrative modalities. The physical clinic in Viman Nagar, Pune is available whenever you prefer an acoustic, in-person grounding environment.'
  },
  {
    question: 'How often will we meet, and for how long?',
    answer:
      'Standard psychotherapy sessions are scheduled once per week or bi-weekly for 50 minutes to maintain narrative continuity and active behavioral rewiring. As symptom relief consolidates, session frequency naturally tapers to monthly maintenance check-ins.'
  }
];
