import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  NgZone,
  OnDestroy,
  OnInit,
  computed,
  inject,
  signal
} from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { BookingApiService, BookingError, BookingFailure } from '../../core/booking/booking-api.service';
import {
  AFTERNOON_SLOTS,
  BookingDay,
  BusySlots,
  EVENING_SLOTS,
  SlotLabel,
  SlotStatus,
  buildDays,
  capitaliseName,
  displaySlot,
  firstOpenDay,
  isValidIndianMobile,
  isValidName,
  isValidOptionalEmail,
  localTimeHint,
  normaliseIndianMobile,
  openSlots,
  slotStatus
} from '../../core/booking/booking-logic';
import { PRACTICE } from '../../core/data/practice';
import { OTHER_SERVICE_ID, SERVICES, Service, resolveService, serviceById } from '../../core/data/services';
import { IconComponent } from '../../shared/icon/icon.component';

type Step = 1 | 2 | 3;
type Mode = 'telehealth' | 'clinic';
/** loading: asking Leona's calendar · live: showing her real diary · unavailable: could not reach it. */
type Availability = 'loading' | 'live' | 'unavailable';
type Outcome = 'editing' | 'sending' | 'sent' | 'failed';

interface SlotView {
  slot: SlotLabel;
  label: string;
  /** A time the clock has ruled out is left off the list, so a listed time is one of these two. */
  status: Exclude<SlotStatus, 'past'>;
  /** "Booked" when the time is already taken. Empty when it is open. */
  reason: string;
  /** The same time on the visitor's own clock, when they are not in India. */
  local: string | null;
}

const CACHE_KEY = 'mindkatha_availability_v2';
const CACHE_MAX_AGE_MS = 30 * 60_000;
const REFRESH_MIN_INTERVAL_MS = 60_000;

/**
 * What the scheduling script is told for an in-person session. Visitors never see this label: the
 * page says "clinic". The script deployed today looks for the word "studio" in it to decide whether
 * a confirmation carries the clinic's address, so it must stay as it is until the updated script
 * (google-calendar-webhook.gs, which accepts either word and writes "Clinic") has been redeployed.
 */
const WEBHOOK_MODE_IN_PERSON = 'In-Person Studio (Viman Nagar, Pune)';

@Component({
  selector: 'app-booking-page',
  standalone: true,
  imports: [RouterLink, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './booking-page.component.html',
  styleUrl: './booking-page.component.scss'
})
export class BookingPageComponent implements OnInit, OnDestroy {
  private readonly api = inject(BookingApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private readonly zone = inject(NgZone);

  readonly practice = PRACTICE;
  readonly otherId = OTHER_SERVICE_ID;

  /** The short list shown first; everything else sits behind "more specific support". */
  readonly featuredServices = SERVICES.filter((s) => s.featured);
  readonly moreServices = SERVICES.filter((s) => !s.featured && s.id !== OTHER_SERVICE_ID);
  readonly otherService = serviceById(OTHER_SERVICE_ID) as Service;

  readonly stepNames: { step: Step; label: string }[] = [
    { step: 1, label: 'What' },
    { step: 2, label: 'When' },
    { step: 3, label: 'Your details' }
  ];

  // ---- Where the visitor is in the flow ----
  readonly step = signal<Step>(1);
  readonly outcome = signal<Outcome>('editing');
  readonly failure = signal<BookingFailure | null>(null);

  // ---- Step 1: what ----
  readonly serviceId = signal<string | null>(null);
  readonly otherDetails = signal('');
  readonly showMore = signal(false);
  readonly serviceMissing = signal(false);

  // ---- Step 2: when and where ----
  /** Online or in person. Nothing is chosen for the visitor: they pick one (a link may already have). */
  readonly mode = signal<Mode | null>(null);
  readonly modeMissing = signal(false);
  readonly now = signal(new Date());
  readonly busy = signal<BusySlots>({});
  readonly availability = signal<Availability>('loading');
  readonly selectedDate = signal('');
  readonly selectedSlot = signal<SlotLabel | null>(null);
  readonly slotMissing = signal(false);
  /** Set when the time the visitor had picked is no longer free. */
  readonly slotWasTaken = signal(false);

  // ---- Step 3: who ----
  readonly name = signal('');
  readonly phoneRaw = signal('');
  readonly email = signal('');
  readonly nameTouched = signal(false);
  readonly phoneTouched = signal(false);
  readonly emailTouched = signal(false);
  readonly submitAttempted = signal(false);

  // ---- Derived ----
  readonly service = computed(() => serviceById(this.serviceId()));
  readonly byPhone = computed(() => !!this.service()?.byPhone);

  readonly days = computed(() => buildDays(this.now()));
  readonly dayViews = computed(() =>
    this.days().map((day) => ({ day, open: openSlots(day.date, this.busy(), this.now()).length }))
  );
  readonly selectedDay = computed<BookingDay | undefined>(() =>
    this.days().find((day) => day.date === this.selectedDate())
  );
  readonly noTimesAtAll = computed(() => this.dayViews().every((view) => view.open === 0));

  readonly afternoon = computed(() => this.slotViews(AFTERNOON_SLOTS));
  readonly evening = computed(() => this.slotViews(EVENING_SLOTS));
  readonly dayHasOpenTime = computed(() =>
    [...this.afternoon(), ...this.evening()].some((view) => view.status === 'open')
  );
  /** Shown once, above the times, when the visitor's clock is not on Indian time. */
  readonly showsLocalTimes = computed(() => [...this.afternoon(), ...this.evening()].some((view) => view.local));

  readonly phoneDigits = computed(() => normaliseIndianMobile(this.phoneRaw()));
  /**
   * The visitor's name as it is shown back to them and sent on: "asha rao" goes out as "Asha Rao".
   * Everything that carries the name (the confirmation screen, the request the practice receives, and
   * so the emails, invite and WhatsApp messages written from it) reads it from here.
   */
  readonly clientName = computed(() => capitaliseName(this.name().trim()));
  readonly nameValid = computed(() => isValidName(this.name()));
  readonly phoneValid = computed(() => isValidIndianMobile(this.phoneDigits()));
  readonly emailValid = computed(() => isValidOptionalEmail(this.email()));
  readonly formValid = computed(() => this.nameValid() && this.phoneValid() && this.emailValid());

  readonly showNameError = computed(() => (this.nameTouched() || this.submitAttempted()) && !this.nameValid());
  readonly showPhoneError = computed(() => (this.phoneTouched() || this.submitAttempted()) && !this.phoneValid());
  readonly showEmailError = computed(() => (this.emailTouched() || this.submitAttempted()) && !this.emailValid());

  /** How the session happens, in the visitor's words. */
  readonly modeText = computed(() => {
    if (this.byPhone()) return 'Phone call';
    const mode = this.mode();
    return mode === 'clinic' ? 'In person, Viman Nagar' : mode === 'telehealth' ? 'Online video' : '';
  });

  readonly whenText = computed(() => {
    const day = this.selectedDay();
    const slot = this.selectedSlot();
    return day && slot ? `${day.label} at ${displaySlot(slot)} IST` : '';
  });

  /** A ready-written email carrying the same request, for when the form cannot be used. */
  readonly mailtoUrl = computed(() => {
    const service = this.service();
    const name = this.clientName();
    const lines = [
      'Hi MindKatha team, I would like to request a session:',
      '',
      `• Name: ${name || ''}`,
      ...(this.phoneDigits() ? [`• WhatsApp: +91 ${this.phoneDigits()}`] : ['• Phone / WhatsApp: ']),
      ...(this.email().trim() ? [`• Email: ${this.email().trim()}`] : []),
      `• Service: ${service ? this.serviceLabel(service) : ''}`,
      `• Format: ${service ? this.modeText() : ''}`,
      `• Preferred time: ${this.whenText()}`
    ];
    const subject = `MindKatha session request${name ? ' — ' + name : ''}`;
    return `mailto:${PRACTICE.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join('\n'))}`;
  });

  private querySub?: Subscription;
  private clock?: ReturnType<typeof setInterval>;
  private lastFetchAt = 0;

  ngOnInit(): void {
    // Links such as /book?service=couples-therapy&mode=clinic arrive with the choice already made.
    // "studio" is what older links call the clinic.
    this.querySub = this.route.queryParamMap.subscribe((params) => {
      const mode = params.get('mode');
      if (mode === 'clinic' || mode === 'studio') this.mode.set('clinic');
      else if (mode === 'telehealth') this.mode.set('telehealth');

      const linked = resolveService(params.get('service'));
      if (linked && this.outcome() === 'editing') {
        this.serviceId.set(linked.id);
        if (!linked.featured) this.showMore.set(true);
        if (this.step() === 1) this.step.set(2);
      }
    });

    this.restoreCachedAvailability();
    this.chooseFirstOpenDay();
    void this.refreshAvailability();

    // Keep "now" current so times drop off the list as they go by while the page is open. The timer
    // is registered outside Angular so a page with this form open can still become "stable".
    this.zone.runOutsideAngular(() => {
      this.clock = setInterval(() => this.zone.run(() => this.syncClock()), 60_000);
    });
  }

  ngOnDestroy(): void {
    this.querySub?.unsubscribe();
    if (this.clock) clearInterval(this.clock);
  }

  /** Coming back to the tab re-reads Leona's calendar (at most once a minute). */
  @HostListener('window:focus')
  onWindowFocus(): void {
    if (this.outcome() === 'editing' && Date.now() - this.lastFetchAt > REFRESH_MIN_INTERVAL_MS) {
      void this.refreshAvailability();
    }
  }

  // ------------------------------- Availability -------------------------------

  async refreshAvailability(): Promise<void> {
    const days = this.days();
    this.lastFetchAt = Date.now();
    try {
      const busy = await this.api.fetchBusySlots(days[0].date, days[days.length - 1].date);
      this.busy.set(busy);
      this.availability.set('live');
      this.cacheAvailability(busy);
    } catch {
      // Keep whatever was known and say plainly that it is not live
      this.availability.set('unavailable');
    }
    this.syncClock();
  }

  private restoreCachedAvailability(): void {
    try {
      const raw = localStorage.getItem(CACHE_KEY);
      if (!raw) return;
      const cached = JSON.parse(raw) as { savedAt?: number; busy?: BusySlots };
      if (cached.busy && typeof cached.savedAt === 'number' && Date.now() - cached.savedAt < CACHE_MAX_AGE_MS) {
        this.busy.set(cached.busy);
      }
    } catch {
      // Unreadable storage is not a problem: the live answer is on its way
    }
  }

  private cacheAvailability(busy: BusySlots): void {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({ savedAt: Date.now(), busy }));
    } catch {
      // Private browsing or a full disk: carry on without the cache
    }
  }

  /**
   * Brings the form up to the present: the clock, and with it which days and times can still be
   * asked for. Only while the visitor is still choosing. Once a request is on its way, sent or has
   * failed, the screen is reporting what was asked for, and that must not change under them.
   */
  private syncClock(): void {
    if (this.outcome() !== 'editing') return;
    this.now.set(new Date());
    this.reconcileSelection();
  }

  /** After the diary or the clock changes, make sure the visitor's choice is still possible. */
  private reconcileSelection(): void {
    const date = this.selectedDate();
    const slot = this.selectedSlot();

    if (slot && slotStatus(date, slot, this.busy(), this.now()) !== 'open') {
      this.selectedSlot.set(null);
      this.slotWasTaken.set(true);
      if (this.step() === 3) this.goTo(2);
    }

    const dayStillListed = this.days().some((day) => day.date === date);
    const dayHasTimes = dayStillListed && openSlots(date, this.busy(), this.now()).length > 0;
    if (!this.selectedSlot() && !dayHasTimes) this.chooseFirstOpenDay();
  }

  private chooseFirstOpenDay(): void {
    const day = firstOpenDay(this.days(), this.busy(), this.now()) ?? this.days()[0];
    this.selectedDate.set(day.date);
  }

  /**
   * The times to list for the chosen day. One that has gone by, or starts too soon to be confirmed,
   * is left out altogether; one that is already in the diary is listed as booked.
   */
  private slotViews(slots: SlotLabel[]): SlotView[] {
    const date = this.selectedDate();
    const now = this.now();
    const views: SlotView[] = [];
    for (const slot of slots) {
      const status = slotStatus(date, slot, this.busy(), now);
      if (status === 'past') continue;
      views.push({
        slot,
        label: displaySlot(slot),
        status,
        reason: status === 'booked' ? 'Booked' : '',
        local: localTimeHint(date, slot)
      });
    }
    return views;
  }

  // --------------------------------- Choices ---------------------------------

  chooseService(id: string): void {
    this.serviceId.set(id);
    this.serviceMissing.set(false);
  }

  chooseDate(date: string): void {
    this.selectedDate.set(date);
    this.slotWasTaken.set(false);
    const slot = this.selectedSlot();
    if (slot && slotStatus(date, slot, this.busy(), this.now()) !== 'open') {
      this.selectedSlot.set(null);
    }
  }

  chooseMode(mode: Mode): void {
    this.mode.set(mode);
    this.modeMissing.set(false);
  }

  chooseSlot(slot: SlotLabel): void {
    this.selectedSlot.set(slot);
    this.slotMissing.set(false);
    this.slotWasTaken.set(false);
  }

  onText(target: 'name' | 'phone' | 'email' | 'other', event: Event): void {
    const input = event.target as HTMLInputElement;
    if (target === 'name') this.name.set(this.capitaliseWhileTyping(input, event));
    else if (target === 'phone') this.phoneRaw.set(input.value);
    else if (target === 'email') this.email.set(input.value);
    else this.otherDetails.set(input.value);
  }

  /** Leaving the name box: capitalise anything the keyboard was still composing, then show any error. */
  onNameBlur(): void {
    this.name.update(capitaliseName);
    this.nameTouched.set(true);
  }

  /**
   * Capitalises the name in its box as it is typed and leaves the cursor where it was. While a
   * keyboard is still composing a character or a word the box is not touched, since changing it then
   * can break what is being typed; it is capitalised when the box is left instead.
   */
  private capitaliseWhileTyping(input: HTMLInputElement, event: Event): string {
    const typed = input.value;
    const capitalised = capitaliseName(typed);
    if (capitalised === typed || (event as InputEvent).isComposing) return typed;

    const { selectionStart, selectionEnd, selectionDirection } = input;
    input.value = capitalised;
    if (selectionStart !== null && selectionEnd !== null) {
      input.setSelectionRange(selectionStart, selectionEnd, selectionDirection ?? undefined);
    }
    return capitalised;
  }

  // -------------------------------- Navigation --------------------------------

  continueFromService(): void {
    if (!this.service()) {
      this.serviceMissing.set(true);
      return;
    }
    this.goTo(2);
  }

  continueFromTime(): void {
    const modeMissing = this.needsMode();
    const slotMissing = !this.selectedSlot();
    this.modeMissing.set(modeMissing);
    this.slotMissing.set(slotMissing);

    // "Online or in person" sits at the top of the step, so bring it back into view
    if (modeMissing) return this.focusOn('input[name="mode"]');
    if (slotMissing) return;
    this.goTo(3);
  }

  /** Every service except a phone call needs the visitor to say how they want to meet. */
  private needsMode(): boolean {
    return !this.byPhone() && !this.mode();
  }

  goTo(step: Step): void {
    this.step.set(step);
    this.focusHeading();
  }

  /** Moves keyboard and screen-reader focus to the new step, and brings it into view. */
  private focusHeading(): void {
    this.focusOn('[data-step-heading]');
  }

  /** Moves focus to one part of the form and, if it is off the screen, scrolls it into view. */
  private focusOn(selector: string): void {
    setTimeout(() => {
      const target = this.host.querySelector<HTMLElement>(selector);
      if (!target) return;
      target.focus({ preventScroll: true });
      // A choice inside a group is shown from the group's own label down
      const top = (target.closest('fieldset') ?? target).getBoundingClientRect().top;
      if (top < 80 || top > window.innerHeight * 0.6) {
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        window.scrollTo({ top: window.scrollY + top - 110, behavior: reduce ? 'auto' : 'smooth' });
      }
    });
  }

  // --------------------------------- Sending ---------------------------------

  async submit(): Promise<void> {
    if (this.outcome() === 'sending') return;
    this.submitAttempted.set(true);
    // Pressing Enter sends without leaving the name box, so capitalise it here as well
    this.name.update(capitaliseName);

    const service = this.service();
    const day = this.selectedDay();
    const slot = this.selectedSlot();

    if (!service) return this.goTo(1);
    if (!day || !slot) return this.goTo(2);
    if (this.needsMode()) {
      this.modeMissing.set(true);
      return this.goTo(2);
    }

    if (!this.formValid()) {
      setTimeout(() => this.host.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }

    // The clock may have moved on since the time was picked. "Try again" on the did-not-go-through
    // screen comes through here as well, so the form is brought back before saying so.
    this.now.set(new Date());
    if (slotStatus(day.date, slot, this.busy(), this.now()) !== 'open') {
      this.outcome.set('editing');
      this.reconcileSelection();
      return;
    }

    this.outcome.set('sending');
    this.failure.set(null);

    try {
      await this.api.requestBooking({
        clientName: this.clientName(),
        phoneNumber: `+91 ${this.phoneDigits()}`,
        clientEmail: this.email().trim(),
        service: this.serviceLabel(service),
        durationMinutes: service.durationMinutes,
        mode: this.webhookMode(),
        date: day.date,
        dayLabel: day.label,
        slot
      });

      // Show the requested time as taken if the visitor goes on to make another request
      this.busy.update((busy) => ({ ...busy, [day.date]: [...(busy[day.date] ?? []), slot] }));
      this.outcome.set('sent');
    } catch (error) {
      this.failure.set(error instanceof BookingError ? error.reason : 'unconfirmed');
      this.outcome.set('failed');
    }
    this.focusHeading();
  }

  /** From the "did not go through" screen: back to the form with everything still filled in. */
  editDetails(): void {
    this.outcome.set('editing');
    this.goTo(3);
    // The clock stood still while that screen was up. If the time has gone meanwhile, this says so
    // and returns the visitor to the times.
    this.syncClock();
  }

  /** The label Leona sees. "Something else" carries the visitor's own words, as it always has. */
  private serviceLabel(service: Service): string {
    const details = this.otherDetails().trim();
    return service.id === OTHER_SERVICE_ID && details ? `Custom Inquiry: ${details}` : service.bookingName;
  }

  /** The "Format" line in Leona's email and the location of the calendar event. */
  private webhookMode(): string {
    if (this.byPhone()) return 'Phone / Audio Call';
    return this.mode() === 'clinic' ? WEBHOOK_MODE_IN_PERSON : 'Encrypted Online Video';
  }
}
