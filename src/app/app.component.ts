import { ViewportScroller } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterOutlet, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs/operators';
import { HeaderComponent } from './core/layout/header/header.component';
import { FooterComponent } from './components/footer/footer.component';
import { SeoService } from './core/services/seo.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, HeaderComponent, FooterComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class AppComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly seoService = inject(SeoService);
  private readonly scroller = inject(ViewportScroller);
  private readonly destroyRef = inject(DestroyRef);

  ngOnInit(): void {
    this.seoService.updateForUrl(this.router.url);

    // Links to a section (/services#burnout) must stop below the sticky header, not underneath it
    this.scroller.setOffset(() => {
      const header = document.querySelector('app-header');
      return [0, (header?.getBoundingClientRect().height ?? 72) + 16];
    });

    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((event) => {
        this.seoService.updateForUrl(event.urlAfterRedirects || event.url);
        // Links to a section (/#how-it-works) are scrolled by the router; everything else starts at the top.
        if (typeof window !== 'undefined' && window.location.hash.length <= 1) {
          window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
        }
      });
  }

  /** The skip link is a plain in-page anchor; with <base href="/"> it must not trigger a navigation. */
  skipToMain(event: Event): void {
    event.preventDefault();
    const main = document.getElementById('main');
    main?.focus({ preventScroll: true });
    main?.scrollIntoView({ block: 'start' });
  }
}
