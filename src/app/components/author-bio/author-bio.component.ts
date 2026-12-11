import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PRACTICE } from '../../core/data/practice';

/**
 * "Clinically authored and reviewed by" attribution shown at the foot of content pages.
 * The avatar is a square crop of the About page portrait (assets/photos/leona.webp).
 */
@Component({
  selector: 'app-author-bio',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <aside class="author" aria-label="About the author" itemscope itemtype="https://schema.org/Person">
      <img
        class="author__photo"
        src="assets/photos/leona-avatar.webp"
        width="60"
        height="60"
        alt=""
        loading="lazy"
        decoding="async"
        itemprop="image"
      />
      <div class="author__body">
        <p class="author__kicker">Clinically authored &amp; reviewed by</p>
        <p class="author__name">
          <a routerLink="/about" itemprop="url"><span itemprop="name">{{ clinician.name }}</span></a>
        </p>
        <p class="author__meta">
          <span itemprop="jobTitle">RCI-Licensed Clinical Psychologist</span> · RCI Reg. #{{ clinician.rciNumber }} ·
          {{ clinician.qualification }}
        </p>
      </div>
      <div class="author__actions">
        <a routerLink="/about" class="mk-btn mk-btn--secondary mk-btn--sm">About Leona</a>
        <a routerLink="/book" class="mk-btn mk-btn--primary mk-btn--sm">Book a session</a>
      </div>
    </aside>
  `,
  styles: [
    `
      :host {
        display: block;
      }

      .author {
        display: grid;
        grid-template-columns: auto minmax(0, 1fr);
        gap: 1rem 1.25rem;
        align-items: center;
        padding: clamp(1.25rem, 1rem + 1vw, 1.75rem);
        border: 1px solid var(--line);
        border-radius: var(--radius-l);
        background: var(--paper-raised);
      }

      .author__photo {
        display: block;
        width: 60px;
        height: 60px;
        border-radius: 50%;
        object-fit: cover;
        background: var(--blue-50);
      }

      .author__kicker {
        font-size: var(--text-xs);
        font-weight: 600;
        letter-spacing: 0.1em;
        text-transform: uppercase;
        color: var(--blue-600);
      }

      .author__name {
        margin-top: 0.15rem;
        font-family: var(--font-display);
        font-size: var(--text-xl);
        line-height: 1.2;
        color: var(--ink);
      }

      .author__name a:hover {
        color: var(--blue-600);
      }

      .author__meta {
        margin-top: 0.2rem;
        font-size: var(--text-sm);
        color: var(--ink-3);
      }

      .author__actions {
        grid-column: 1 / -1;
        display: flex;
        flex-wrap: wrap;
        gap: 0.6rem;
      }

      @media (min-width: 820px) {
        .author {
          grid-template-columns: auto minmax(0, 1fr) auto;
        }

        .author__actions {
          grid-column: auto;
        }
      }
    `
  ]
})
export class AuthorBioComponent {
  readonly clinician = PRACTICE.clinician;
}
