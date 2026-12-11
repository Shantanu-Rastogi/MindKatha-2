import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PRACTICE, spokenLanguages } from '../../core/data/practice';
import { DISCOVERY_CALL_ID } from '../../core/data/services';
import { RevealDirective } from '../../core/directives/reveal.directive';
import { IconComponent, IconName } from '../../shared/icon/icon.component';
import { ThreadComponent } from '../../shared/thread/thread.component';

@Component({
  selector: 'app-about-page',
  standalone: true,
  imports: [RouterLink, RevealDirective, IconComponent, ThreadComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './about-page.component.html',
  styleUrl: './about-page.component.scss'
})
export class AboutPageComponent {
  readonly practice = PRACTICE;
  readonly discoveryId = DISCOVERY_CALL_ID;

  /**
   * Leona's portrait (4:5, 800 x 1000). To change it, replace the file and re-crop
   * 'assets/photos/leona-avatar.webp', which the author line uses.
   * Set this to null to show her consultation room instead.
   */
  readonly portraitUrl: string | null = 'assets/photos/leona.webp';

  readonly facts: { icon: IconName; label: string; value: string }[] = [
    {
      icon: 'award',
      label: 'Qualification',
      value: `${PRACTICE.clinician.qualification} (RCI #${PRACTICE.clinician.rciNumber})`
    },
    { icon: 'message', label: 'Languages', value: spokenLanguages(' & ') },
    { icon: 'map-pin', label: 'Consultations', value: 'Viman Nagar Clinic (Pune) & Online Video' }
  ];

  readonly pillars: { icon: IconName; title: string; text: string }[] = [
    {
      icon: 'compass',
      title: 'Evidence-grounded care',
      text: 'Integrating CBT, DBT, ACT, and Narrative Therapy into practical clinical tools you can apply in daily life.'
    },
    {
      icon: 'rainbow',
      title: 'Neuro- & queer-affirming',
      text: 'A safe, de-pathologizing clinical space tailored for adult ADHD, neurodivergence, and LGBTQIA+ clients.'
    },
    {
      icon: 'heart',
      title: 'Warm & non-judgmental',
      text: 'No rigid formulas or clinical detachment. Honest, collaborative conversations paced around your readiness.'
    }
  ];
}
