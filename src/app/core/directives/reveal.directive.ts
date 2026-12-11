import { Directive, ElementRef, Input, NgZone, OnDestroy, OnInit, inject } from '@angular/core';
import { canAnimateOnScroll, onceInView } from '../utils/in-view';

/**
 * Lets an element rise gently into place the first time it scrolls into view.
 *
 * The hiding class is added here, in JavaScript, and only when the browser can also reveal it again
 * (IntersectionObserver present, reduced-motion not requested). If the script never runs, or motion
 * is switched off, the content simply stays visible.
 */
@Directive({
  selector: '[appReveal]',
  standalone: true
})
export class RevealDirective implements OnInit, OnDestroy {
  /** Stagger in milliseconds, for siblings that enter together. */
  @Input() revealDelay = 0;

  private readonly el: HTMLElement = inject(ElementRef).nativeElement;
  private readonly zone = inject(NgZone);
  private cancel?: () => void;

  ngOnInit(): void {
    if (!canAnimateOnScroll()) return;

    this.el.classList.add('mk-reveal');
    if (this.revealDelay > 0) {
      this.el.style.setProperty('--reveal-delay', `${Math.min(this.revealDelay, 400)}ms`);
    }

    this.zone.runOutsideAngular(() => {
      this.cancel = onceInView(this.el, () => this.el.classList.add('is-in'));
    });
  }

  ngOnDestroy(): void {
    this.cancel?.();
  }
}
