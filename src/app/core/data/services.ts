import type { IconName } from '../../shared/icon/icon.component';

/**
 * The service catalogue. One list feeds the home page, the services page and the booking form,
 * so a service can no longer be named three slightly different ways in three places.
 *
 * The clinical titles, modalities, descriptions and inclusions are the practice's own wording.
 * `short` and `blurb` are plain-language summaries of that same wording for menus and pickers.
 */

export type ServiceGroup = 'start' | 'individual' | 'adhd' | 'couples' | 'assessment' | 'specialised';

export interface Service {
  /** Stable slug used in links: /book?service=<id> and /services#<id>. */
  id: string;
  /**
   * The exact label sent to the scheduling webhook and shown in Leona's approval email.
   * These strings are unchanged from the previous booking form — do not reword them casually.
   */
  bookingName: string;
  title: string;
  short: string;
  blurb: string;
  group: ServiceGroup;
  icon: IconName;
  /** Human-readable length, e.g. "50 minutes". */
  duration: string;
  /** Length of the calendar event the webhook creates once Leona approves. */
  durationMinutes: number;
  /** A discovery call happens on the phone, so it never asks "online or in person?". */
  byPhone?: boolean;
  /** Shown in the short list on the booking form; the rest sit behind "more specific". */
  featured?: boolean;
  modality?: string;
  description?: string;
  approach?: string;
  delivery?: string;
  includes?: string[];
  tags?: string[];
}

export const DISCOVERY_CALL_ID = 'discovery-call';
export const OTHER_SERVICE_ID = 'other';

export const SERVICES: Service[] = [
  {
    id: DISCOVERY_CALL_ID,
    bookingName: 'Free Discovery Audio Call (Complimentary)',
    title: 'Free Discovery Call',
    short: 'Free discovery call',
    blurb:
      'A brief phone conversation to share what brings you to therapy, ask questions about the approach, and confirm fit before booking anything.',
    group: 'start',
    icon: 'phone',
    duration: 'Complimentary',
    durationMinutes: 30,
    byPhone: true,
    featured: true
  },
  {
    id: 'individual-therapy',
    bookingName: 'Individual Psychotherapy & Emotional Regulation',
    title: 'Individual Psychotherapy & Emotional Regulation',
    short: 'Individual therapy',
    blurb: 'One-to-one sessions for chronic anxiety, panic, mood fluctuations and recurring thought loops.',
    group: 'individual',
    icon: 'user',
    duration: '50 minutes',
    durationMinutes: 50,
    featured: true,
    modality: 'CBT • Somatic Grounding • ACT (Acceptance & Commitment)',
    description:
      'A structured, empathetic clinical space to work through chronic anxiety, panic episodes, mood fluctuations, and recurring thought loops using evidence-based psychological tools.',
    approach:
      'Sessions begin with collaborative clinical goal-setting and emotional safety mapping. Rather than conversational venting alone, we integrate Cognitive Behavioral Therapy with nervous system grounding (including the physiological sigh and sensory orienting) so that psychological insights translate into lasting calm and practical coping strategies.',
    delivery: 'In-Person Clinic (Pune) & Telehealth',
    includes: [
      'Individualized Clinical Roadmap',
      'Cognitive Restructuring Tools',
      'Somatic Emergency Coping Toolkit',
      'Audio Grounding Exercises'
    ],
    tags: ['Anxiety & Panic', 'Depressive Episodes', 'Somatic Regulation', 'Emotional Flooding']
  },
  {
    id: 'burnout',
    bookingName: 'Occupational Burnout & High-Performance Restoration',
    title: 'Occupational Burnout & High-Performance Restoration',
    short: 'Burnout & work stress',
    blurb: 'For chronic work exhaustion, imposter fatigue and the loss of boundaries between work and rest.',
    group: 'individual',
    icon: 'battery',
    duration: '50 minutes',
    durationMinutes: 50,
    modality: 'Somatic Experiencing • Polyvagal Protocols • Boundary Restructuring',
    description:
      'Specialized clinical care for software engineers, product managers, founders, and corporate leaders managing chronic work exhaustion, imposter fatigue, and boundary loss.',
    approach:
      'Addresses chronic stress overload caused by high-pressure corporate environments across Pune, Bengaluru, and remote teams. We examine the belief that self-worth depends solely on output, establish sustainable shutdown rituals, and restore healthy sleep patterns.',
    delivery: 'In-Person & Online Telehealth',
    includes: [
      'Allostatic Load Assessment',
      'Work-Life Boundary Framework',
      'Asynchronous Communication Protocol',
      'Rest vs. Recovery Reset'
    ],
    tags: ['Tech Burnout', 'Imposter Syndrome', 'Executive Fatigue', 'Work-Life Boundaries']
  },
  {
    id: 'trauma',
    bookingName: 'Trauma-Informed Healing & Complex Grief Processing',
    title: 'Trauma-Informed Healing & Complex Grief Processing',
    short: 'Trauma & complex grief',
    blurb: 'Gently paced work on childhood trauma, emotional neglect, relational betrayal and complex loss.',
    group: 'individual',
    icon: 'shield',
    duration: '50–60 minutes',
    durationMinutes: 50,
    modality: 'Somatic Experiencing • Attachment Reparenting • Narrative Care',
    description:
      'A gently paced, safe clinical space to process developmental childhood trauma, emotional neglect, relational betrayal, and complex loss without re-traumatization.',
    approach:
      'Trauma is often held physiologically in the nervous system as hyper-vigilance or emotional numbness. Using a phased recovery model (Stabilization, Processing, and Reintegration), we prioritize nervous system safety first so you can process painful experiences at a pace your body can safely tolerate.',
    delivery: 'In-Person Clinic (Viman Nagar) & Telehealth',
    includes: [
      'Somatic Safety Plan',
      'Trigger Mapping & De-escalation Drill',
      'Internal Resource Anchoring',
      'Attachment Reparenting Blueprint'
    ],
    tags: ['Complex PTSD', 'Ambiguous Loss', 'Childhood Attachment', 'Somatic Safety']
  },
  {
    id: 'adhd-evaluation',
    bookingName: 'Comprehensive Adult ADHD Diagnostic Evaluation',
    title: 'Comprehensive Adult ADHD Diagnostic Evaluation',
    short: 'Adult ADHD evaluation',
    blurb: 'A formal, multi-stage diagnostic assessment of attention, task initiation and executive function.',
    group: 'adhd',
    icon: 'zap',
    duration: '2-phase evaluation',
    durationMinutes: 50,
    featured: true,
    modality: 'Gold-Standard Clinical Diagnostic Interview & Rating Batteries',
    description:
      'Formal, multi-stage clinical diagnostic assessment for adult neurodivergence, attention regulation, task initiation paralysis, and executive dysfunction.',
    approach:
      'Many adults spend years blaming themselves before recognizing underlying neurodivergence. Our diagnostic process includes the DIVA-5 clinical diagnostic interview, ASRS v1.1 symptom rating scales, executive functioning indices, and differential screening to distinguish ADHD from anxiety or trauma.',
    delivery: 'In-Person Clinic & Supervised Virtual Battery',
    includes: [
      'Formal Psychologist-Signed Diagnostic Profile',
      'Executive Function Scorecard',
      'Workplace Accommodation Guidance',
      'Post-Diagnostic Clinical Debrief'
    ],
    tags: ['Adult ADHD Assessment', 'DIVA-5 Protocol', 'Executive Dysfunction', 'Task Paralysis']
  },
  {
    id: 'neurodivergent-support',
    bookingName: 'Neurodivergent Executive Functioning & De-Masking Support',
    title: 'Neurodivergent Executive Functioning & De-Masking Support',
    short: 'ADHD & neurodivergent support',
    blurb: 'Practical, non-pathologizing therapy for ADHD and AuDHD adults: unlearning masking shame, building low-friction routines.',
    group: 'adhd',
    icon: 'compass',
    duration: '50 minutes',
    durationMinutes: 50,
    modality: 'Neuro-Affirming Cognitive Scaffolding • Somatic Self-Compassion',
    description:
      'Practical, non-pathologizing therapy tailored for ADHD, AuDHD, and neurodivergent adults looking to unlearn masking shame and build low-friction daily routines.',
    approach:
      'Standard productivity advice often increases shame in ADHD brains. We design dopamine-aligned workflows, externalize working memory with visual anchors, work through Rejection Sensitive Dysphoria (RSD), and build sensory-friendly routines that match your cognitive wiring.',
    delivery: 'In-Person & Online Telehealth',
    includes: [
      'Dopamine-Friendly Workflow Blueprint',
      'RSD Emergency Protocol',
      'Sensory Regulation Menu',
      'Visual Scaffolding Templates'
    ],
    tags: ['Neuro-Affirming', 'ADHD Masking', 'RSD Support', 'Executive Ease']
  },
  {
    id: 'couples-therapy',
    bookingName: 'Couples & Relational Communication Mediation',
    title: 'Couples & Relational Communication Mediation',
    short: 'Couples therapy',
    blurb: 'A neutral, confidential space to untangle recurring arguments and rebuild emotional security.',
    group: 'couples',
    icon: 'users',
    duration: '60–75 minutes',
    durationMinutes: 60,
    featured: true,
    modality: 'Gottman-Informed & Emotion-Focused Therapy (EFT)',
    description:
      'A neutral, confidential clinical space to untangle recurring arguments, repair attachment injuries, reduce defensiveness, and rebuild emotional security.',
    approach:
      'Recurring relationship conflicts often stem from attachment distress and emotional disconnection. We map the pursuer-distancer cycle without assigning blame, reduce criticism and stonewalling, and help partners express primary emotional needs clearly.',
    delivery: 'In-Person (Pune) & Joint Virtual Telehealth',
    includes: [
      'Relational Conflict Cycle Map',
      'Gottman De-escalation Protocol',
      'Primary Emotion Expression Scripts',
      'Weekly Repair Check-in Ritual'
    ],
    tags: ['Anxious-Avoidant Dance', 'Communication Breakdown', 'Attachment Repair', 'Relational Safety']
  },
  {
    id: 'pre-marital',
    bookingName: 'Pre-Marital Alignment & Relational Readiness Track',
    title: 'Pre-Marital Alignment & Relational Readiness',
    short: 'Pre-marital counselling',
    blurb: 'A structured track for couples planning marriage: expectations, family dynamics, finances and conflict styles.',
    group: 'couples',
    icon: 'heart',
    duration: '4-session structured track',
    durationMinutes: 50,
    modality: 'Preventative Systemic & Values-Clarification Counseling',
    description:
      'Proactive, structured consultation for couples planning marriage or long-term partnership to align expectations, family dynamics, finances, and conflict styles.',
    approach:
      'Couples explore core life pillars in a structured setting: financial transparency, family-of-origin boundaries, division of domestic and emotional labor, intimacy expectations, and long-term goals.',
    delivery: 'In-Person & Online Telehealth',
    includes: [
      'Pre-Marital Values Alignment Map',
      'Family Boundary Blueprint',
      'Financial Communication Framework',
      'Relational Health Checklist'
    ],
    tags: ['Pre-Marital Counseling', 'Marriage Readiness', 'Family Boundaries', 'Values Alignment']
  },
  {
    id: 'queer-affirmative',
    bookingName: 'Queer, Trans & LGBTQIA+ Affirmative Psychotherapy',
    title: 'Queer, Trans & LGBTQIA+ Affirmative Psychotherapy',
    short: 'Queer-affirmative therapy',
    blurb: 'An affirming, confidential space for queer, trans, non-binary, asexual and questioning individuals and partners.',
    group: 'specialised',
    icon: 'rainbow',
    duration: '50 minutes',
    durationMinutes: 50,
    modality: 'Identity-Affirmative & Narrative Empowerment Therapy',
    description:
      'An affirming, confidential, and trauma-informed clinical space for queer, trans, non-binary, asexual, and questioning individuals and partners.',
    approach:
      'We provide mental health care that never treats gender identity or sexual orientation as pathology. Sessions address minority stress, family boundaries, gender identity exploration, and queer relationship dynamics.',
    delivery: 'In-Person Clinic & Telehealth',
    includes: [
      'Minority Stress Resilience Toolkit',
      'Affirming Identity Narrative',
      'Relational Boundary Blueprint',
      'Transition Support Scaffolding'
    ],
    tags: ['LGBTQIA+ Affirmative', 'Queer Mental Health', 'Gender Euphoria', 'Minority Stress']
  },
  {
    id: 'psychometric-assessment',
    bookingName: 'Standardized Psychometric & Personality Assessment (MCMI-IV, MMPI-2)',
    title: 'Standardized Psychometric & Personality Assessment',
    short: 'Psychometric assessment',
    blurb: 'Standardized testing for personality profiling and diagnostic clarification, with a written report and feedback session.',
    group: 'assessment',
    icon: 'clipboard',
    duration: 'Multi-phase testing (3–5 days for report)',
    durationMinutes: 50,
    featured: true,
    modality: 'MCMI-IV • MMPI-2 • Projective Batteries • Standardized Inventories',
    description:
      'Objective, standardized clinical diagnostic batteries for personality profiling, diagnostic clarification, and cognitive evaluation with RCI-certified documentation.',
    approach:
      'Uses validated psychometric instruments including MCMI-IV, MMPI-2, Beck Depression/Anxiety Inventories (BDI/BAI), and projective indices to clarify differential diagnoses. Includes a comprehensive clinical report and feedback session.',
    delivery: 'Supervised Clinical Setting & Secure Digital Battery',
    includes: [
      'Official Psychologist-Signed Diagnostic Dossier',
      'Quantitative Severity Profiling',
      'Psychiatric & Therapeutic Treatment Recommendations',
      '1-on-1 Feedback Session'
    ],
    tags: ['MCMI-IV Testing', 'Projective Assessment', 'RCI Certified Report', 'Differential Diagnosis']
  },
  {
    id: 'young-adults',
    bookingName: 'Adolescent, College & Emerging Adulthood Mentorship',
    title: 'Adolescent, College & Emerging Adulthood Mentorship',
    short: 'Students & young adults',
    blurb: 'Support with identity questions, academic pressure and early career transitions.',
    group: 'specialised',
    icon: 'book-open',
    duration: '50 minutes',
    durationMinutes: 50,
    modality: 'Developmental Narrative & Dialectical Behavior Therapy (DBT)',
    description:
      'Psychological support for university students, young adults (18–26), and adolescents navigating identity questions, academic pressure, and early career transitions.',
    approach:
      'We provide practical DBT distress tolerance skills, address academic performance anxiety and peer comparison, support healthy independence from family dynamics, and build emotional regulation.',
    delivery: 'In-Person (Pune) & Telehealth',
    includes: [
      'DBT Distress Tolerance Toolkit',
      'Academic Anxiety Management Guide',
      'Identity Value Compass',
      'Parent-Young Adult Communication Guide'
    ],
    tags: ['Student Mental Health', 'College Transitions', 'Emerging Adulthood', 'DBT Skills']
  },
  {
    id: 'grief',
    bookingName: 'Grief, Bereavement & Life Transition Counseling',
    title: 'Grief, Bereavement & Life Transition Counseling',
    short: 'Grief & life transitions',
    blurb: 'Gentle, structured support through bereavement, relationship endings and major life changes.',
    group: 'specialised',
    icon: 'feather',
    duration: '50 minutes',
    durationMinutes: 50,
    modality: 'Compassion-Focused Therapy • Meaning Reconstruction • Dual Process Model',
    description:
      'Gentle, structured psychological support through bereavement, disenfranchised grief, relationship endings, and major life transitions.',
    approach:
      'Grief does not follow a linear timeline. Using the Dual Process Model, we honor both loss-oriented processing and gradual restoration of daily routines at your own pace.',
    delivery: 'In-Person (Pune) & Telehealth',
    includes: [
      'Grief & Loss Journaling Scaffolding',
      'Somatic Wave Regulation Exercises',
      'Meaning-Making Blueprint',
      'Anniversary Distress Protocol'
    ],
    tags: ['Grief & Bereavement', 'Disenfranchised Grief', 'Life Transitions', 'Compassion Care']
  },
  {
    id: 'perfectionism',
    bookingName: 'Perfectionism, Self-Worth & Inner Critic Restructuring',
    title: 'Perfectionism, Self-Worth & Inner Critic Restructuring',
    short: 'Perfectionism & self-worth',
    blurb: 'For harsh self-judgment, fear of failure, chronic people-pleasing and conditional self-worth.',
    group: 'specialised',
    icon: 'target',
    duration: '50 minutes',
    durationMinutes: 50,
    modality: 'Schema Therapy Insights • Compassion-Focused Therapy (CFT) • Narrative Care',
    description:
      'Targeted clinical therapy for high-achievers experiencing harsh self-judgment, fear of failure, chronic people-pleasing, and conditional self-worth.',
    approach:
      'Explores the developmental origins of a punitive inner critic. We build distress tolerance around imperfection, reduce people-pleasing habits, and strengthen self-worth independent of external validation.',
    delivery: 'In-Person (Pune) & Telehealth',
    includes: [
      'Inner Critic Externalization Exercises',
      'Self-Compassion Somatic Anchors',
      'Boundary Scripting Guide',
      'Core Values Compass'
    ],
    tags: ['Chronic Perfectionism', 'Self-Esteem', 'Inner Critic', 'People-Pleasing']
  },
  {
    id: OTHER_SERVICE_ID,
    bookingName: 'Other / Custom Clinical Inquiry',
    title: 'Something else',
    short: 'Something else',
    blurb: 'Not on the list? Say briefly what you would like to focus on.',
    group: 'start',
    icon: 'message',
    duration: 'To be agreed',
    durationMinutes: 50
  }
];

/** Services that have a full write-up on the services page (everything except the two utility entries). */
export const CLINICAL_SERVICES = SERVICES.filter((s) => !!s.description);

/** `tab` is the label's short form, for the filter buttons on narrow screens. */
export const SERVICE_GROUPS: { id: ServiceGroup; label: string; tab: string; intro: string }[] = [
  {
    id: 'individual',
    label: 'Individuals',
    tab: 'Individuals',
    intro: 'One-to-one psychotherapy, in person in Viman Nagar or online.'
  },
  {
    id: 'adhd',
    label: 'Adult ADHD & neurodiversity',
    tab: 'ADHD',
    intro: 'Formal evaluation, and ongoing support that works with your wiring.'
  },
  {
    id: 'couples',
    label: 'Couples',
    tab: 'Couples',
    intro: 'For partners who want to argue less and understand each other more.'
  },
  {
    id: 'assessment',
    label: 'Psychometric testing',
    tab: 'Testing',
    intro: 'Standardized assessments with a signed written report.'
  },
  {
    id: 'specialised',
    label: 'Specialised care',
    tab: 'Specialised',
    intro: 'Focused support for particular stages and experiences of life.'
  }
];

export function serviceById(id: string | null | undefined): Service | undefined {
  return id ? SERVICES.find((s) => s.id === id) : undefined;
}

/**
 * Resolves a `?service=` value from a link. Accepts the stable id, and also the long names that older
 * links, bookmarks and shared URLs still carry (e.g. "Individual Psychotherapy & Emotional Regulation (50 mins)").
 * Anything unrecognised returns undefined — free text from a URL is never passed through to the booking.
 */
export function resolveService(raw: string | null | undefined): Service | undefined {
  if (!raw) return undefined;

  const id = raw.trim().toLowerCase();
  const byId = SERVICES.find((s) => s.id === id);
  if (byId) return byId;

  // Old links append a duration: "… (50 mins)", "… (Complimentary)".
  const wanted = normalise(raw);
  if (wanted.length < 6) return undefined;

  const exact = SERVICES.find((s) => aliases(s).includes(wanted));
  if (exact) return exact;

  // …or carry one word more or less than today's name ("… Readiness" / "… Readiness Track").
  return SERVICES.find((s) => aliases(s).some((name) => name.startsWith(wanted) || wanted.startsWith(name)));
}

function aliases(service: Service): string[] {
  return [service.bookingName, service.title, service.short].map(normalise);
}

/** Lower-cases, drops anything in brackets and reduces punctuation to single spaces. */
function normalise(value: string): string {
  return value
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** "What brings you here?" — each concern points at the service the practice recommends for it. */
export interface Concern {
  id: string;
  label: string;
  detail: string;
  serviceId: string;
}

export const CONCERNS: Concern[] = [
  {
    id: 'anxiety',
    label: 'Anxiety, panic or overwhelm',
    detail: 'Racing heart, catastrophic thinking, nervous system flooding, chest tightness',
    serviceId: 'individual-therapy'
  },
  {
    id: 'burnout',
    label: 'Burnout and work stress',
    detail: 'Constantly exhausted, high work stress, inability to disconnect from work',
    serviceId: 'burnout'
  },
  {
    id: 'adhd',
    label: 'Focus, procrastination, possible ADHD',
    detail: 'Chronic procrastination, time blindness, sensory overload, unlearning masking shame',
    serviceId: 'adhd-evaluation'
  },
  {
    id: 'relationships',
    label: 'Conflict in a relationship',
    detail: 'Recurring arguments, pursuer-distancer disconnect, attachment insecurities',
    serviceId: 'couples-therapy'
  },
  {
    id: 'trauma',
    label: 'Trauma, grief or old wounds',
    detail: 'Processing developmental memories, ambiguous loss, or emotional neglect',
    serviceId: 'trauma'
  },
  {
    id: 'queer',
    label: 'A queer-affirming space',
    detail: 'Minority stress, gender identity, coming out dynamics, celebratory support',
    serviceId: 'queer-affirmative'
  },
  {
    id: 'unsure',
    label: 'I am not sure yet',
    detail: 'That is a fine place to start',
    serviceId: DISCOVERY_CALL_ID
  }
];
