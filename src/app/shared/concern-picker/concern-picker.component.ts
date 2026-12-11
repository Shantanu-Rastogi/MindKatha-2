import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CONCERNS, Concern, serviceById } from '../../core/data/services';
import { IconComponent } from '../icon/icon.component';

/**
 * "What brings you here today?" Pick a concern, see the service the practice suggests for it,
 * and go straight to booking that service. Used on the home page and the services page.
 */
@Component({
  selector: 'app-concern-picker',
  standalone: true,
  imports: [RouterLink, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './concern-picker.component.html',
  styleUrl: './concern-picker.component.scss'
})
export class ConcernPickerComponent {
  readonly concerns = CONCERNS;
  readonly selected = signal<Concern | null>(null);
  readonly recommended = computed(() => serviceById(this.selected()?.serviceId));

  select(concern: Concern): void {
    this.selected.update((current) => (current?.id === concern.id ? null : concern));
  }
}
