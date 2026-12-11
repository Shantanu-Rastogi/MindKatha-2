import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  NgZone,
  OnDestroy,
  inject,
  signal
} from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { Subscription } from 'rxjs';
import { filter } from 'rxjs/operators';
import { IconComponent } from '../../../shared/icon/icon.component';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './header.component.html',
  styleUrl: './header.component.scss'
})
export class HeaderComponent implements AfterViewInit, OnDestroy {
  readonly menuOpen = signal(false);

  readonly links = [
    { path: '/services', label: 'Services' },
    { path: '/about', label: 'About Leona' },
    { path: '/contact', label: 'Visit & contact' }
  ];

  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private readonly zone = inject(NgZone);
  private readonly router = inject(Router);
  private readonly navSub: Subscription;
  private removeScrollListener?: () => void;

  constructor() {
    // Any navigation closes the phone menu
    this.navSub = this.router.events
      .pipe(filter((event) => event instanceof NavigationEnd))
      .subscribe(() => this.menuOpen.set(false));
  }

  ngAfterViewInit(): void {
    // The hairline under the header appears once the page has moved. Toggled as a plain class,
    // outside Angular, so scrolling never triggers change detection.
    this.zone.runOutsideAngular(() => {
      const bar = this.host.querySelector('.site-header');
      const update = () => bar?.classList.toggle('is-scrolled', window.scrollY > 8);
      window.addEventListener('scroll', update, { passive: true });
      this.removeScrollListener = () => window.removeEventListener('scroll', update);
      update();
    });
  }

  ngOnDestroy(): void {
    this.navSub.unsubscribe();
    this.removeScrollListener?.();
  }

  toggleMenu(): void {
    this.menuOpen.update((open) => !open);
  }

  @HostListener('document:keydown.escape')
  closeMenu(): void {
    this.menuOpen.set(false);
  }
}
