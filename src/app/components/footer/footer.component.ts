import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HELPLINES, PRACTICE } from '../../core/data/practice';
import { IconComponent } from '../../shared/icon/icon.component';
import { ThreadComponent } from '../../shared/thread/thread.component';

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [RouterLink, IconComponent, ThreadComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './footer.component.html',
  styleUrl: './footer.component.scss'
})
export class FooterComponent {
  readonly practice = PRACTICE;
  readonly helplines = HELPLINES;
  readonly year = new Date().getFullYear();
}
