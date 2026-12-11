import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HOME_FAQS, PRACTICE, spokenLanguages } from '../../core/data/practice';
import { DISCOVERY_CALL_ID } from '../../core/data/services';
import { RevealDirective } from '../../core/directives/reveal.directive';
import { ConcernPickerComponent } from '../../shared/concern-picker/concern-picker.component';
import { IconComponent, IconName } from '../../shared/icon/icon.component';
import { ThreadComponent } from '../../shared/thread/thread.component';

interface Step {
  number: string;
  meta: string;
  title: string;
  description: string;
  /** Which stretch of the "steps" thread sits with this step on small screens. */
  thread: readonly [number, number];
  action: { label: string; serviceId: string } | null;
}

interface Format {
  icon: IconName;
  kicker: string;
  title: string;
  description: string;
  points: string[];
  cta: string;
  serviceId: string;
  highlight?: string;
}

@Component({
  selector: 'app-home-page',
  standalone: true,
  imports: [RouterLink, RevealDirective, IconComponent, ThreadComponent, ConcernPickerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './home-page.component.html',
  styleUrl: './home-page.component.scss'
})
export class HomePageComponent {
  readonly practice = PRACTICE;
  readonly faqs = HOME_FAQS;
  readonly discoveryId = DISCOVERY_CALL_ID;

  readonly steps: Step[] = [
    {
      number: '01',
      meta: 'Complimentary, zero pressure',
      title: 'A free discovery call',
      description:
        'A brief phone or audio conversation to share what brings you to therapy, ask questions about our clinical approach, and confirm mutual fit before booking.',
      thread: [0, 0.28],
      action: { label: 'Book the free call', serviceId: DISCOVERY_CALL_ID }
    },
    {
      number: '02',
      meta: 'Your first session',
      title: 'A collaborative intake',
      description:
        'We map your personal history, current stressors, and goals together, building a tailored therapeutic or diagnostic plan at a pace that feels comfortable.',
      thread: [0.33, 0.66],
      action: { label: 'Book a first session', serviceId: 'individual-therapy' }
    },
    {
      number: '03',
      meta: 'Weekly or fortnightly',
      title: 'Ongoing sessions',
      description:
        'Consistent 1-on-1 sessions in our Viman Nagar clinic or encrypted telehealth, combining evidence-based psychotherapy with practical nervous system grounding.',
      thread: [0.7, 1],
      action: null
    }
  ];

  readonly formats: Format[] = [
    {
      icon: 'user',
      kicker: '50 minutes · weekly or fortnightly',
      title: 'Individual psychotherapy',
      description:
        'Dedicated one-on-one therapeutic space integrating CBT, ACT, Narrative Therapy, and somatic grounding for anxiety, mood shifts, grief, and life transitions.',
      points: [
        `Conducted in ${spokenLanguages(', or ')}`,
        'Available at our Viman Nagar clinic or encrypted video',
        'Collaborative goal reviews every 4–6 sessions'
      ],
      cta: 'Book an individual session',
      serviceId: 'individual-therapy',
      highlight: 'Most chosen starting point'
    },
    {
      icon: 'clipboard',
      kicker: '2-phase battery · written report',
      title: 'Psychometric & ADHD evaluations',
      description:
        'Standardized clinical assessments (DIVA-5, WAIS-IV, MCMI-IV, Rorschach & TAT) for adult ADHD, personality profiling, and differential diagnosis.',
      points: [
        'Structured clinical interviews & standardized testing',
        'Signed RCI-registered diagnostic report & debrief',
        'Actionable accommodations & psychiatrist coordination'
      ],
      cta: 'Schedule an assessment',
      serviceId: 'adhd-evaluation'
    },
    {
      icon: 'users',
      kicker: '60–75 minutes · joint & individual slots',
      title: 'Couples & relational mediation',
      description:
        'Emotionally Focused Therapy (EFT) and Gottman-informed mediation to de-escalate reactive conflict cycles, repair attachment injuries, and build secure intimacy.',
      points: [
        'Neutral, non-blaming clinical facilitation',
        'Addresses anxious-avoidant communication loops',
        'Structured 4-session Pre-Marital Alignment track available'
      ],
      cta: 'Book a couples consultation',
      serviceId: 'couples-therapy'
    }
  ];

  scrollTo(id: string): void {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}
