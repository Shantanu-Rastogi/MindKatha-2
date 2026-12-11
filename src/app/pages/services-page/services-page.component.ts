import { ChangeDetectionStrategy, Component, OnDestroy, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { AuthorBioComponent } from '../../components/author-bio/author-bio.component';
import { CLINICAL_SERVICES, DISCOVERY_CALL_ID, SERVICE_GROUPS, Service, ServiceGroup } from '../../core/data/services';
import { RevealDirective } from '../../core/directives/reveal.directive';
import { IconComponent } from '../../shared/icon/icon.component';

interface Phase {
  title: string;
  text: string;
}

type Filter = 'all' | ServiceGroup;

/** The services whose detail also explains the four stages of a formal assessment. */
const FORMAL_ASSESSMENTS: ReadonlySet<string> = new Set(['adhd-evaluation', 'psychometric-assessment']);

/**
 * The services, as a contents page: one line each, grouped, with a filter to show one group.
 * A service's full write-up opens in place, one at a time, so the page stays a screen or two long
 * however many services there are.
 */
@Component({
  selector: 'app-services-page',
  standalone: true,
  imports: [RouterLink, RevealDirective, IconComponent, AuthorBioComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './services-page.component.html',
  styleUrl: './services-page.component.scss'
})
export class ServicesPageComponent implements OnDestroy {
  readonly discoveryId = DISCOVERY_CALL_ID;
  readonly total = CLINICAL_SERVICES.length;

  readonly groups = SERVICE_GROUPS.map((group) => ({
    ...group,
    services: CLINICAL_SERVICES.filter((service) => service.group === group.id)
  }));

  /** Everything, or one group at a time. */
  readonly filter = signal<Filter>('all');

  /** The one service whose detail is open. Opening another closes it. */
  readonly openId = signal<string | null>(null);

  readonly visibleGroups = computed(() => {
    const filter = this.filter();
    return filter === 'all' ? this.groups : this.groups.filter((group) => group.id === filter);
  });

  readonly shownCount = computed(() => this.visibleGroups().reduce((count, group) => count + group.services.length, 0));

  readonly assessmentPhases: Phase[] = [
    {
      title: 'Clinical Intake & History',
      text: '60-minute developmental clinical interview mapping symptom trajectories, childhood milestones, and differential diagnosis factors.'
    },
    {
      title: 'Testing Battery Execution',
      text: 'Supervised administration of standardized instruments (DIVA-5, ASRS v1.1, MCMI-IV, MMPI-2, and projective indices).'
    },
    {
      title: 'Certified Report Synthesis',
      text: 'Psychometric scoring, quantitative clinical profile creation, and RCI-certified diagnostic report compilation in 3–5 business days.'
    },
    {
      title: '1-on-1 Clinical Debrief',
      text: 'In-depth feedback consultation providing workplace accommodations, educational adjustments, and tailored therapeutic next steps.'
    }
  ];

  readonly preparing: Phase[] = [
    {
      title: 'No need for prior preparation',
      text: 'You do not need a polished summary of your life. Bring whatever you are carrying today, whether it feels overwhelming, uncertain, or quiet.'
    },
    {
      title: 'A confidential clinical space',
      text: 'Every conversation is protected under strict RCI ethical guidelines and the Digital Personal Data Protection Act (DPDP Act 2023).'
    },
    {
      title: 'A co-created treatment plan',
      text: 'Therapy pace is agreed upon mutually. You remain in complete control of what we explore and when.'
    }
  ];

  private readonly fragmentSub: Subscription;

  constructor() {
    // A link such as /services#burnout arrives with that service open, whatever the filter was
    this.fragmentSub = inject(ActivatedRoute).fragment.subscribe((fragment) => {
      if (fragment && CLINICAL_SERVICES.some((service) => service.id === fragment)) {
        this.filter.set('all');
        this.openId.set(fragment);
      }
    });
  }

  ngOnDestroy(): void {
    this.fragmentSub.unsubscribe();
  }

  show(filter: Filter): void {
    this.filter.set(filter);
    const open = CLINICAL_SERVICES.find((service) => service.id === this.openId());
    if (open && filter !== 'all' && open.group !== filter) this.openId.set(null);
  }

  /**
   * Opens a service, or closes it if it was already open.
   *
   * Closing the one above pulls this row up the page, sometimes right off the screen. `row` is the
   * line that was clicked: after the page has redrawn it is put back exactly where it was.
   */
  toggle(id: string, row?: HTMLElement): void {
    const before = row?.getBoundingClientRect().top;
    this.openId.update((current) => (current === id ? null : id));

    if (row && before !== undefined) {
      requestAnimationFrame(() => {
        const moved = row.getBoundingClientRect().top - before;
        if (Math.abs(moved) > 1) window.scrollBy({ top: moved, behavior: 'instant' });
      });
    }
  }

  hasStages(service: Service): boolean {
    return FORMAL_ASSESSMENTS.has(service.id);
  }
}
