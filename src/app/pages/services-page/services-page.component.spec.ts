import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { CLINICAL_SERVICES } from '../../core/data/services';
import { ServicesPageComponent } from './services-page.component';

describe('ServicesPageComponent', () => {
  let fixture: ComponentFixture<ServicesPageComponent>;
  let page: ServicesPageComponent;
  let fragment: BehaviorSubject<string | null>;

  async function create(initialFragment: string | null = null): Promise<void> {
    fragment = new BehaviorSubject<string | null>(initialFragment);

    await TestBed.configureTestingModule({
      imports: [ServicesPageComponent],
      providers: [provideRouter([]), { provide: ActivatedRoute, useValue: { fragment: fragment.asObservable() } }]
    }).compileComponents();

    fixture = TestBed.createComponent(ServicesPageComponent);
    page = fixture.componentInstance;
    fixture.detectChanges();
  }

  const element = () => fixture.nativeElement as HTMLElement;
  const rowIds = () => Array.from(element().querySelectorAll<HTMLElement>('.svc')).map((row) => row.id);
  const openPanels = () =>
    Array.from(element().querySelectorAll<HTMLElement>('.svc__panel')).filter((panel) => !panel.hidden);
  const toggleOf = (id: string) => element().querySelector<HTMLButtonElement>(`#svc-toggle-${id}`) as HTMLButtonElement;

  function click(id: string): void {
    toggleOf(id).click();
    fixture.detectChanges();
  }

  afterEach(() => fixture?.destroy());

  it('lists every service on one line, with nothing opened', async () => {
    await create();

    expect(rowIds().sort()).toEqual(CLINICAL_SERVICES.map((service) => service.id).sort());
    expect(openPanels().length).toBe(0);
    expect(element().querySelectorAll('.svc__toggle[aria-expanded="true"]').length).toBe(0);
    expect(element().querySelector('.filter__count')?.textContent).toContain(`${CLINICAL_SERVICES.length} services`);
  });

  it('shows one group when a filter is chosen, and says how many that is', async () => {
    await create();

    page.show('couples');
    fixture.detectChanges();
    expect(rowIds()).toEqual(['couples-therapy', 'pre-marital']);
    expect(element().querySelector('.filter__count')?.textContent).toContain(`2 of ${CLINICAL_SERVICES.length} services`);
    expect(element().querySelector('.filter__button[aria-pressed="true"]')?.getAttribute('aria-label')).toBe('Couples');

    page.show('all');
    fixture.detectChanges();
    expect(rowIds().length).toBe(CLINICAL_SERVICES.length);
  });

  it('opens one write-up at a time, and closes it when its line is clicked again', async () => {
    await create();

    click('burnout');
    expect(openPanels().length).toBe(1);
    expect(openPanels()[0].textContent).toContain('Occupational Burnout & High-Performance Restoration');
    expect(toggleOf('burnout').getAttribute('aria-expanded')).toBe('true');

    click('trauma');
    expect(openPanels().length).toBe(1);
    expect(openPanels()[0].textContent).toContain('Trauma-Informed Healing & Complex Grief Processing');
    expect(toggleOf('burnout').getAttribute('aria-expanded')).toBe('false');

    click('trauma');
    expect(openPanels().length).toBe(0);
  });

  it('keeps a write-up open if the filter still shows it, and closes it if not', async () => {
    await create();
    click('burnout');

    page.show('individual');
    fixture.detectChanges();
    expect(page.openId()).toBe('burnout');

    page.show('couples');
    fixture.detectChanges();
    expect(page.openId()).toBeNull();
    expect(openPanels().length).toBe(0);
  });

  it('opens the service a link points at, whatever the filter was', async () => {
    await create();
    page.show('couples');

    fragment.next('burnout');
    fixture.detectChanges();

    expect(page.filter()).toBe('all');
    expect(page.openId()).toBe('burnout');
    expect(openPanels()[0].id).toBe('svc-panel-burnout');
  });

  it('ignores a link fragment that is not a service', async () => {
    await create('not-a-service');
    expect(page.openId()).toBeNull();
    expect(openPanels().length).toBe(0);
  });

  it('explains the four assessment stages inside the two formal assessments only', async () => {
    await create();

    click('adhd-evaluation');
    expect(openPanels()[0].querySelectorAll('.svc__stages li').length).toBe(4);
    expect(openPanels()[0].textContent).toContain('Gold-standard testing protocol');
    expect(openPanels()[0].textContent).toContain('from initial interview to official RCI psychologist certification');

    click('psychometric-assessment');
    expect(openPanels()[0].querySelectorAll('.svc__stages li').length).toBe(4);

    click('individual-therapy');
    expect(openPanels()[0].querySelector('.svc__stages')).toBeNull();
  });

  it('links each write-up to the booking form with that service already chosen', async () => {
    await create();
    click('couples-therapy');

    const link = openPanels()[0].querySelector<HTMLAnchorElement>('a.svc__book');
    expect(link?.getAttribute('href')).toBe('/book?service=couples-therapy');
  });
});
