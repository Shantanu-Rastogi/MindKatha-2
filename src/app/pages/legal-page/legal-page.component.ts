import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthorBioComponent } from '../../components/author-bio/author-bio.component';
import { PRACTICE } from '../../core/data/practice';
import { IconComponent } from '../../shared/icon/icon.component';

type LegalTab = 'privacy' | 'consent' | 'terms';

@Component({
  selector: 'app-legal-page',
  standalone: true,
  imports: [RouterLink, IconComponent, AuthorBioComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './legal-page.component.html',
  styleUrl: './legal-page.component.scss'
})
export class LegalPageComponent {
  readonly practice = PRACTICE;

  readonly tabs: { id: LegalTab; label: string; path: string }[] = [
    { id: 'privacy', label: 'Privacy policy', path: '/privacy' },
    { id: 'consent', label: 'Informed consent', path: '/consent' },
    { id: 'terms', label: 'Terms & cancellation', path: '/terms' }
  ];

  /** /privacy, /consent and /terms each show their own document; /legal opens on the privacy policy. */
  readonly activeTab: LegalTab = this.tabFromUrl(inject(Router).url);

  private tabFromUrl(url: string): LegalTab {
    const path = url.split('?')[0].split('#')[0].toLowerCase();
    if (path.includes('terms')) return 'terms';
    if (path.includes('consent')) return 'consent';
    return 'privacy';
  }
}
