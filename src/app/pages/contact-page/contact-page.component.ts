import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthorBioComponent } from '../../components/author-bio/author-bio.component';
import { HELPLINES, PRACTICAL_FAQS, PRACTICE } from '../../core/data/practice';
import { DISCOVERY_CALL_ID } from '../../core/data/services';
import { RevealDirective } from '../../core/directives/reveal.directive';
import { IconComponent } from '../../shared/icon/icon.component';

@Component({
  selector: 'app-contact-page',
  standalone: true,
  imports: [RouterLink, RevealDirective, IconComponent, AuthorBioComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './contact-page.component.html',
  styleUrl: './contact-page.component.scss'
})
export class ContactPageComponent {
  readonly practice = PRACTICE;
  readonly helplines = HELPLINES;
  readonly faqs = PRACTICAL_FAQS;
  readonly discoveryId = DISCOVERY_CALL_ID;

  /** Only shown once a real practice number has been entered in core/data/practice.ts. */
  readonly whatsappUrl = PRACTICE.whatsappNumber ? `https://wa.me/${PRACTICE.whatsappNumber}` : null;
}
