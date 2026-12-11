import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AppComponent } from './app.component';

describe('AppComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [provideRouter([])]
    }).compileComponents();
  });

  it('renders the shell: skip link, header, main landmark and footer', () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('.mk-skip-link')?.textContent).toContain('Skip to content');
    expect(el.querySelector('app-header header')).not.toBeNull();
    expect(el.querySelector('main#main')).not.toBeNull();
    expect(el.querySelector('app-footer footer')).not.toBeNull();
  });

  it('always offers a way to book and the crisis lines', () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('app-header a[href="/book"]')).not.toBeNull();
    const helplines = Array.from(el.querySelectorAll('app-footer a[href^="tel:"]')).map((a) => a.getAttribute('href'));
    expect(helplines).toContain('tel:112');
    expect(helplines).toContain('tel:14416');
  });
});
