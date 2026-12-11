import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Input,
  NgZone,
  OnDestroy,
  OnInit,
  inject
} from '@angular/core';
import { canAnimateOnScroll, onceInView } from '../../core/utils/in-view';
import { THREADS, ThreadShape } from './thread-paths';

/**
 * The site's one decorative motif: a line that starts as a tangle and comes to rest.
 * With [draw]="true" it draws itself once, the first time it scrolls into view.
 *
 * `window` crops the drawing to a horizontal slice of its own width, e.g. [0, 0.34] shows only the
 * tangled first third. The "how it works" steps use this to show one stretch of the same line each.
 */
@Component({
  selector: 'app-thread',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg
      class="mk-thread"
      [class.mk-thread--draw]="animated"
      [attr.viewBox]="viewBox"
      [attr.preserveAspectRatio]="fit"
      aria-hidden="true"
      focusable="false"
    >
      <path [attr.d]="path" pathLength="1" />
    </svg>
  `,
  styles: [
    `
      :host {
        display: block;
        pointer-events: none;
      }
      svg {
        width: 100%;
        height: 100%;
      }
    `
  ]
})
export class ThreadComponent implements OnInit, OnDestroy {
  @Input() shape: ThreadShape = 'hero';
  @Input() draw = false;
  /** SVG preserveAspectRatio. "slice" keeps the line the same weight on a phone as on a desktop. */
  @Input() fit = 'xMinYMid slice';
  @Input() window: readonly [number, number] | null = null;

  animated = false;

  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private readonly zone = inject(NgZone);
  private cancel?: () => void;

  get path(): string {
    return THREADS[this.shape].d;
  }

  get viewBox(): string {
    const full = THREADS[this.shape].viewBox;
    if (!this.window) return full;
    const [x, y, width, height] = full.split(' ').map(Number);
    const from = x + width * this.window[0];
    const span = width * (this.window[1] - this.window[0]);
    return `${from} ${y} ${span} ${height}`;
  }

  ngOnInit(): void {
    if (!this.draw || !canAnimateOnScroll()) return;
    this.animated = true;
    this.zone.runOutsideAngular(() => {
      this.cancel = onceInView(this.host, () => this.host.querySelector('svg')?.classList.add('is-in'));
    });
  }

  ngOnDestroy(): void {
    this.cancel?.();
  }
}
