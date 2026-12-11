import { CLINICAL_SERVICES, CONCERNS, SERVICES, SERVICE_GROUPS, resolveService, serviceById } from './services';

describe('service catalogue', () => {
  it('has unique ids and unique booking names', () => {
    expect(new Set(SERVICES.map((s) => s.id)).size).toBe(SERVICES.length);
    expect(new Set(SERVICES.map((s) => s.bookingName)).size).toBe(SERVICES.length);
  });

  /**
   * These are the labels the scheduling webhook has always received and that appear in Leona's
   * approval emails and calendar events. Renaming one changes what she sees, so it must be deliberate.
   */
  it('still sends the booking labels the webhook has always received', () => {
    expect(SERVICES.map((s) => s.bookingName)).toEqual([
      'Free Discovery Audio Call (Complimentary)',
      'Individual Psychotherapy & Emotional Regulation',
      'Occupational Burnout & High-Performance Restoration',
      'Trauma-Informed Healing & Complex Grief Processing',
      'Comprehensive Adult ADHD Diagnostic Evaluation',
      'Neurodivergent Executive Functioning & De-Masking Support',
      'Couples & Relational Communication Mediation',
      'Pre-Marital Alignment & Relational Readiness Track',
      'Queer, Trans & LGBTQIA+ Affirmative Psychotherapy',
      'Standardized Psychometric & Personality Assessment (MCMI-IV, MMPI-2)',
      'Adolescent, College & Emerging Adulthood Mentorship',
      'Grief, Bereavement & Life Transition Counseling',
      'Perfectionism, Self-Worth & Inner Critic Restructuring',
      'Other / Custom Clinical Inquiry'
    ]);
  });

  it('keeps the calendar event lengths the webhook has always been sent', () => {
    const minutes = Object.fromEntries(SERVICES.map((s) => [s.id, s.durationMinutes]));
    expect(minutes['discovery-call']).toBe(30);
    expect(minutes['couples-therapy']).toBe(60);
    expect(SERVICES.filter((s) => !['discovery-call', 'couples-therapy'].includes(s.id)).every((s) => s.durationMinutes === 50)).toBeTrue();
  });

  it('gives every clinical service a full write-up and a group that is shown on the services page', () => {
    const groupIds = SERVICE_GROUPS.map((group) => group.id);
    expect(CLINICAL_SERVICES.length).toBe(12);
    for (const service of CLINICAL_SERVICES) {
      expect(groupIds).withContext(service.id).toContain(service.group);
      expect(service.modality).withContext(service.id).toBeTruthy();
      expect(service.approach).withContext(service.id).toBeTruthy();
      expect(service.delivery).withContext(service.id).toBeTruthy();
      expect(service.includes?.length).withContext(service.id).toBeGreaterThan(0);
    }
  });

  it('only the discovery call is taken by phone', () => {
    expect(SERVICES.filter((s) => s.byPhone).map((s) => s.id)).toEqual(['discovery-call']);
  });

  it('points every "what brings you here" concern at a real service', () => {
    for (const concern of CONCERNS) {
      expect(serviceById(concern.serviceId)).withContext(concern.id).toBeDefined();
    }
  });
});

describe('resolveService (the ?service= link parameter)', () => {
  it('accepts the stable id', () => {
    expect(resolveService('couples-therapy')?.id).toBe('couples-therapy');
    expect(resolveService(' Discovery-Call ')?.id).toBe('discovery-call');
  });

  it('still understands the long names used by links from the previous site', () => {
    const old: Record<string, string> = {
      'Free Discovery Audio Call (Complimentary)': 'discovery-call',
      'Individual Psychotherapy & Emotional Regulation (50 mins)': 'individual-therapy',
      'Occupational Burnout & High-Performance Restoration (50 mins)': 'burnout',
      'Trauma-Informed Healing & Complex Grief Processing (50 mins)': 'trauma',
      'Comprehensive Adult ADHD Diagnostic Evaluation': 'adhd-evaluation',
      'Couples & Relational Communication Mediation (60 mins)': 'couples-therapy',
      'Pre-Marital Alignment & Relational Readiness': 'pre-marital',
      'Standardized Psychometric & Personality Assessment': 'psychometric-assessment',
      'Queer, Trans & LGBTQIA+ Affirmative Psychotherapy': 'queer-affirmative',
      'Grief, Bereavement & Life Transition Counseling': 'grief'
    };
    for (const [name, id] of Object.entries(old)) {
      expect(resolveService(name)?.id).withContext(name).toBe(id);
    }
  });

  it('never passes unknown text from a URL through as a service', () => {
    expect(resolveService('Totally made up service <script>')).toBeUndefined();
    expect(resolveService('Free money, click to confirm')).toBeUndefined();
    expect(resolveService('')).toBeUndefined();
    expect(resolveService(null)).toBeUndefined();
    expect(resolveService(undefined)).toBeUndefined();
    expect(resolveService('abc')).toBeUndefined();
  });
});
