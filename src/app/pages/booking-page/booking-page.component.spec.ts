import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { BookingApiService, BookingError, BookingRequest } from '../../core/booking/booking-api.service';
import { BusySlots } from '../../core/booking/booking-logic';
import { BookingPageComponent } from './booking-page.component';

/** Stands in for the scheduling webhook. No test in this file touches the network. */
class FakeBookingApi {
  busy: BusySlots = {};
  availabilityFails = false;
  nextFailure: BookingError | null = null;
  readonly requests: BookingRequest[] = [];

  async fetchBusySlots(): Promise<BusySlots> {
    if (this.availabilityFails) throw new Error('calendar unreachable');
    return this.busy;
  }

  async requestBooking(request: BookingRequest): Promise<void> {
    this.requests.push(request);
    if (this.nextFailure) {
      const failure = this.nextFailure;
      this.nextFailure = null;
      throw failure;
    }
  }
}

describe('BookingPageComponent', () => {
  let fixture: ComponentFixture<BookingPageComponent>;
  let page: BookingPageComponent;
  let api: FakeBookingApi;
  let query: BehaviorSubject<ReturnType<typeof convertToParamMap>>;

  async function create(params: Record<string, string> = {}): Promise<void> {
    localStorage.removeItem('mindkatha_availability_v2');
    api = new FakeBookingApi();
    query = new BehaviorSubject(convertToParamMap(params));

    await TestBed.configureTestingModule({
      imports: [BookingPageComponent],
      providers: [
        provideRouter([]),
        { provide: BookingApiService, useValue: api },
        { provide: ActivatedRoute, useValue: { queryParamMap: query.asObservable() } }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(BookingPageComponent);
    page = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  /** A day five days out: every time on it is open whatever hour the tests run at. */
  function pickFutureTime(): { date: string; label: string } {
    const day = page.days()[5];
    page.chooseDate(day.date);
    page.chooseSlot('04:00 PM');
    return { date: day.date, label: day.label };
  }

  /** Says how to meet, which every service except the phone call asks. */
  function meetOnline(): void {
    page.chooseMode('telehealth');
  }

  function fillDetails(): void {
    page.name.set('Asha Rao');
    page.phoneRaw.set('+91 98765 43210');
    page.email.set('asha@example.com');
  }

  const text = () => (fixture.nativeElement as HTMLElement).textContent ?? '';

  afterEach(() => fixture?.destroy());

  it('starts on the first step with nothing chosen for the visitor', async () => {
    await create();
    expect(page.step()).toBe(1);
    expect(page.service()).toBeUndefined();
    expect(page.mode()).toBeNull();
    expect(page.selectedSlot()).toBeNull();
  });

  it('shows no placeholder words in the "Your request" panel: a line stays blank until it is chosen', async () => {
    await create();
    const values = () =>
      Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('.summary__list dd')).map((dd) => dd.textContent?.trim());

    expect(values()).toEqual(['', '', '']);
    expect(text()).not.toContain('Not chosen yet');

    page.chooseService('individual-therapy');
    fixture.detectChanges();
    expect(values()).toEqual(['Individual therapy', '', '']); // how to meet is still the visitor's to choose

    page.chooseMode('clinic');
    const { label } = pickFutureTime();
    fixture.detectChanges();
    expect(values()).toEqual(['Individual therapy', 'In person, Viman Nagar', `${label} at 4:00 PM IST`]);
  });

  it('does not choose online or in person for the visitor, and will not move on until they have', async () => {
    await create({ service: 'individual-therapy' });
    const root = fixture.nativeElement as HTMLElement;
    expect(page.mode()).toBeNull();
    expect(root.querySelectorAll('input[name="mode"]').length).toBe(2);
    expect(root.querySelector('input[name="mode"]:checked')).toBeNull();

    pickFutureTime();
    page.continueFromTime();
    fixture.detectChanges();
    expect(page.step()).toBe(2);
    expect(text()).toContain('Choose online or in person to continue.');

    page.chooseMode('clinic');
    fixture.detectChanges();
    expect(text()).not.toContain('Choose online or in person to continue.');
    page.continueFromTime();
    expect(page.step()).toBe(3);
  });

  it('does not ask how to meet for a discovery call, which is a phone call', async () => {
    await create({ service: 'discovery-call' });
    expect((fixture.nativeElement as HTMLElement).querySelector('input[name="mode"]')).toBeNull();

    pickFutureTime();
    page.continueFromTime();
    expect(page.step()).toBe(3);
  });

  it('will not send if the service was changed to one that needs "online or in person" and none was chosen', async () => {
    await create({ service: 'discovery-call' });
    pickFutureTime();
    page.continueFromTime();
    fillDetails();

    page.chooseService('individual-therapy');
    await page.submit();
    fixture.detectChanges();

    expect(api.requests.length).toBe(0);
    expect(page.step()).toBe(2);
    expect(text()).toContain('Choose online or in person to continue.');
  });

  it('will not move on until a service is chosen', async () => {
    await create();
    page.continueFromService();
    fixture.detectChanges();
    expect(page.step()).toBe(1);
    expect(text()).toContain('Choose one of the options to continue.');

    page.chooseService('individual-therapy');
    page.continueFromService();
    expect(page.step()).toBe(2);
  });

  it('never pre-selects a time, and will not move on without one', async () => {
    await create({ service: 'individual-therapy' });
    expect(page.step()).toBe(2);
    expect(page.selectedSlot()).toBeNull();

    page.continueFromTime();
    fixture.detectChanges();
    expect(page.step()).toBe(2);
    expect(text()).toContain('Choose a time to continue.');
  });

  it('opens on step two when a link names the service, including links from the old site', async () => {
    await create({ service: 'Couples & Relational Communication Mediation (60 mins)', mode: 'studio' });
    expect(page.service()?.id).toBe('couples-therapy');
    expect(page.mode()).toBe('clinic'); // "studio" is what older links call the clinic
    expect(page.step()).toBe(2);

    query.next(convertToParamMap({ mode: 'telehealth' }));
    expect(page.mode()).toBe('telehealth');
    query.next(convertToParamMap({ mode: 'clinic' }));
    expect(page.mode()).toBe('clinic');
  });

  it('ignores a service it does not recognise instead of trusting the URL', async () => {
    await create({ service: 'Anything an attacker likes' });
    expect(page.service()).toBeUndefined();
    expect(page.step()).toBe(1);
  });

  it('shows times from the calendar as booked and refuses a full day', async () => {
    await create({ service: 'individual-therapy' });
    const day = page.days()[5];
    const full = page.days()[6];
    api.busy = {
      [day.date]: ['03:00 PM'],
      [full.date]: ['03:00 PM', '04:00 PM', '05:00 PM', '07:00 PM', '08:00 PM', '09:00 PM']
    };
    await page.refreshAvailability();
    page.chooseDate(day.date);
    fixture.detectChanges();

    expect(page.availability()).toBe('live');
    expect(page.afternoon().find((view) => view.slot === '03:00 PM')?.status).toBe('booked');
    expect(page.afternoon().find((view) => view.slot === '04:00 PM')?.status).toBe('open');
    expect(page.dayViews().find((view) => view.day.date === full.date)?.open).toBe(0);
  });

  it('drops the chosen time, and says so, if the calendar shows it has since been taken', async () => {
    await create({ service: 'individual-therapy' });
    const { date } = pickFutureTime();
    page.goTo(3);

    api.busy = { [date]: ['04:00 PM'] };
    await page.refreshAvailability();

    expect(page.selectedSlot()).toBeNull();
    expect(page.slotWasTaken()).toBeTrue();
    expect(page.step()).toBe(2);
  });

  it('says plainly when the calendar cannot be reached, and still lets the visitor ask', async () => {
    await create({ service: 'individual-therapy' });
    api.availabilityFails = true;
    await page.refreshAvailability();
    fixture.detectChanges();

    expect(page.availability()).toBe('unavailable');
    expect(text()).toContain('We could not load our calendar');
    meetOnline();
    pickFutureTime();
    page.continueFromTime();
    expect(page.step()).toBe(3);
  });

  it('does not send while the details are incomplete', async () => {
    await create({ service: 'individual-therapy' });
    meetOnline();
    pickFutureTime();
    page.goTo(3);

    await page.submit();
    fixture.detectChanges();

    expect(api.requests.length).toBe(0);
    expect(page.outcome()).toBe('editing');
    expect(text()).toContain('Please enter your name.');
    expect(text()).toContain('Enter a 10-digit Indian mobile number');
  });

  it('rejects a mistyped email but accepts none at all', async () => {
    await create({ service: 'individual-therapy' });
    meetOnline();
    pickFutureTime();
    fillDetails();
    page.email.set('asha@example');
    await page.submit();
    expect(api.requests.length).toBe(0);

    page.email.set('');
    await page.submit();
    expect(api.requests.length).toBe(1);
    expect(api.requests[0].clientEmail).toBe('');
  });

  it('sends the request the webhook expects and then shows it as sent, not booked', async () => {
    await create({ service: 'individual-therapy', mode: 'clinic' });
    const { date, label } = pickFutureTime();
    fillDetails();

    await page.submit();
    fixture.detectChanges();

    expect(api.requests).toEqual([
      {
        clientName: 'Asha Rao',
        phoneNumber: '+91 9876543210',
        clientEmail: 'asha@example.com',
        service: 'Individual Psychotherapy & Emotional Regulation',
        durationMinutes: 50,
        // Not shown to visitors. The script deployed today finds an in-person session by the word
        // "studio" in this label, so it must not change before that script is redeployed.
        mode: 'In-Person Studio (Viman Nagar, Pune)',
        date,
        dayLabel: label,
        slot: '04:00 PM'
      }
    ]);
    expect(page.outcome()).toBe('sent');
    expect(text()).toContain('Your request is with us.');
    expect(text()).toContain('It is not booked yet');
    // The page speaks as the practice ("we"), never for one named person.
    expect(text()).not.toContain('Leona');
    expect(text().toLowerCase()).not.toContain('studio');
  });

  it('sends a discovery call as a phone call, whatever the format toggle last said', async () => {
    await create({ service: 'discovery-call', mode: 'clinic' });
    pickFutureTime();
    fillDetails();
    await page.submit();

    expect(api.requests[0].service).toBe('Free Discovery Audio Call (Complimentary)');
    expect(api.requests[0].mode).toBe('Phone / Audio Call');
    expect(api.requests[0].durationMinutes).toBe(30);
  });

  it('passes the visitor\'s own words along for "something else"', async () => {
    await create();
    page.chooseService('other');
    page.otherDetails.set('  Sleep and night-time anxiety ');
    meetOnline();
    pickFutureTime();
    fillDetails();
    await page.submit();
    expect(api.requests[0].service).toBe('Custom Inquiry: Sleep and night-time anxiety');
  });

  it('never claims success when the request could not be confirmed, and keeps everything for a retry', async () => {
    await create({ service: 'individual-therapy' });
    meetOnline();
    pickFutureTime();
    fillDetails();
    api.nextFailure = new BookingError('unconfirmed');

    await page.submit();
    fixture.detectChanges();

    expect(page.outcome()).toBe('failed');
    expect(page.failure()).toBe('unconfirmed');
    expect(text()).toContain('We could not confirm your request arrived.');
    expect(text()).not.toContain('Your request is with us.');
    expect(page.name()).toBe('Asha Rao');

    await page.submit(); // "Try again"
    fixture.detectChanges();
    expect(api.requests.length).toBe(2);
    expect(page.outcome()).toBe('sent');
  });

  it('tells a rejected request apart from an unconfirmed one', async () => {
    await create({ service: 'individual-therapy' });
    meetOnline();
    pickFutureTime();
    fillDetails();
    api.nextFailure = new BookingError('rejected');
    await page.submit();
    fixture.detectChanges();
    expect(text()).toContain('Your request did not go through.');
  });

  it('will not send twice if the button is pressed again while sending', async () => {
    await create({ service: 'individual-therapy' });
    meetOnline();
    pickFutureTime();
    fillDetails();
    const first = page.submit();
    const second = page.submit();
    await Promise.all([first, second]);
    expect(api.requests.length).toBe(1);
  });

  it('offers the same request as a ready-written email', async () => {
    await create({ service: 'couples-therapy' });
    pickFutureTime();
    page.name.set('Asha Rao');
    const mailto = decodeURIComponent(page.mailtoUrl());
    expect(mailto.startsWith('mailto:psychotherapy.leona@gmail.com?subject=')).toBeTrue();
    expect(mailto).toContain('Couples & Relational Communication Mediation');
    expect(mailto).toContain('at 4:00 PM IST');
    expect(mailto).toContain('Asha Rao');
  });

  describe('the visitor\'s name', () => {
    /** Step three, where the name box is. */
    async function nameBox(): Promise<HTMLInputElement> {
      await create({ service: 'individual-therapy' });
      meetOnline();
      pickFutureTime();
      page.goTo(3);
      fixture.detectChanges();
      return (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>('#client-name')!;
    }

    /** Puts text in the box the way a browser reports typing: the new value, the cursor, an input event. */
    function type(box: HTMLInputElement, value: string, cursor = value.length, composing = false): void {
      box.value = value;
      box.setSelectionRange(cursor, cursor);
      box.dispatchEvent(new InputEvent('input', { bubbles: true, isComposing: composing }));
      fixture.detectChanges();
    }

    it('capitalises the first and last name as they are typed, and leaves the cursor where it was', async () => {
      const box = await nameBox();
      type(box, 'asha rao', 4);

      expect(box.value).toBe('Asha Rao');
      expect(page.name()).toBe('Asha Rao');
      expect(box.selectionStart).toBe(4);
      expect(box.selectionEnd).toBe(4);
    });

    it('keeps capitals the visitor typed', async () => {
      const box = await nameBox();
      type(box, 'KL McDonald');
      expect(box.value).toBe('KL McDonald');
      expect(page.name()).toBe('KL McDonald');
    });

    it('does not touch the box while a keyboard is composing, and capitalises it when the box is left', async () => {
      const box = await nameBox();
      type(box, 'asha rao', 8, true);
      expect(box.value).toBe('asha rao');

      box.dispatchEvent(new Event('blur'));
      fixture.detectChanges();
      expect(box.value).toBe('Asha Rao');
      expect(page.name()).toBe('Asha Rao');
    });

    it('sends the name with its capitals however it reached the form, and shows it that way', async () => {
      await create({ service: 'individual-therapy' });
      meetOnline();
      pickFutureTime();
      page.name.set('  asha rao ');
      page.phoneRaw.set('98765 43210');

      const email = decodeURIComponent(page.mailtoUrl());
      expect(email).toContain('MindKatha session request — Asha Rao');
      expect(email).toContain('• Name: Asha Rao');

      await page.submit();
      fixture.detectChanges();

      // The approval email, the calendar invite and the WhatsApp messages are all written from this
      expect(api.requests[0].clientName).toBe('Asha Rao');
      expect(text().replace(/\s+/g, ' ')).toContain('Thank you, Asha Rao.');
    });
  });

  describe('as the clock moves', () => {
    // Wed 9 Dec 2026, 6:20 PM in India: 3, 4 and 5 PM have gone by, and 7 PM is under an hour away
    const SIX_TWENTY = new Date('2026-12-09T18:20:00+05:30');
    const minutes = (count: number) => count * 60_000;

    beforeEach(() => {
      jasmine.clock().install();
      jasmine.clock().mockDate(SIX_TWENTY);
    });

    afterEach(() => jasmine.clock().uninstall());

    const values = (name: string) =>
      Array.from((fixture.nativeElement as HTMLElement).querySelectorAll<HTMLInputElement>(`input[name="${name}"]`)).map(
        (input) => input.value
      );
    /** The times and days on screen, as the form lists them. */
    const listedTimes = () => values('time');
    const listedDays = () => values('day');
    const periods = () =>
      Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('.times__period')).map((el) => el.textContent?.trim());
    const flatText = () => text().replace(/\s+/g, ' ');

    /** Asks for 8 PM this evening, online, with the details filled in. */
    function askForEightTonight(): void {
      meetOnline();
      page.chooseSlot('08:00 PM');
      fillDetails();
    }

    it('lists only the times still to come: none that has gone by or starts within the hour', async () => {
      await create({ service: 'individual-therapy' });

      expect(page.selectedDate()).toBe('2026-12-09');
      expect(listedTimes()).toEqual(['08:00 PM', '09:00 PM']);
      expect(periods()).toEqual(['Evening']); // every afternoon time has gone, and so has the heading
      expect(text()).not.toContain('Passed');
      expect(text()).not.toContain('Too soon');
    });

    it('still lists a time that is yet to come but already in the diary, as booked', async () => {
      await create({ service: 'individual-therapy' });
      api.busy = { '2026-12-09': ['08:00 PM'] };
      await page.refreshAvailability();
      fixture.detectChanges();

      expect(listedTimes()).toEqual(['08:00 PM', '09:00 PM']);
      expect(page.evening().map((view) => view.status)).toEqual(['booked', 'open']);
      expect(text()).toContain('Booked');
    });

    it('takes a time off the list when it comes within the hour while the page is open, and says so if it was picked', async () => {
      await create({ service: 'individual-therapy' });
      page.chooseSlot('08:00 PM');
      fixture.detectChanges();
      expect(listedTimes()).toEqual(['08:00 PM', '09:00 PM']);

      jasmine.clock().tick(minutes(41)); // 7:01 PM
      fixture.detectChanges();

      expect(listedTimes()).toEqual(['09:00 PM']);
      expect(page.selectedSlot()).toBeNull();
      expect(text()).toContain('The time you had picked is no longer available.');
    });

    it('starts the days from tomorrow once nothing more can be requested for today', async () => {
      await create({ service: 'individual-therapy' });
      expect(listedDays().length).toBe(14);
      expect(listedDays()[0]).toBe('2026-12-09');
      expect(page.dayViews()[0].day.isToday).toBeTrue();

      jasmine.clock().tick(minutes(101)); // 8:01 PM: the 9 PM session is now under an hour away
      fixture.detectChanges();

      expect(listedDays().length).toBe(14);
      expect(listedDays()[0]).toBe('2026-12-10');
      expect(page.dayViews().some((view) => view.day.isToday)).toBeFalse();
      expect(page.selectedDate()).toBe('2026-12-10');
      expect(listedTimes().length).toBe(6);
      expect(text()).not.toContain('Full');
    });

    it('keeps the requested time on the "request sent" screen however long it stays open', async () => {
      await create({ service: 'individual-therapy' });
      askForEightTonight();
      await page.submit();
      fixture.detectChanges();
      expect(page.outcome()).toBe('sent');
      expect(flatText()).toContain('Your request for Wed, Dec 9 at 8:00 PM IST has been sent');

      jasmine.clock().tick(minutes(1)); // the first tick of the clock after sending
      fixture.detectChanges();
      expect(flatText()).toContain('Your request for Wed, Dec 9 at 8:00 PM IST has been sent');

      jasmine.clock().tick(minutes(400)); // past the session itself, and past midnight
      fixture.detectChanges();
      expect(flatText()).toContain('Your request for Wed, Dec 9 at 8:00 PM IST has been sent');
      expect(decodeURIComponent(page.mailtoUrl())).toContain('Preferred time: Wed, Dec 9 at 8:00 PM IST');
    });

    it('returns to the times, with a note, when "Try again" is pressed after the time has gone', async () => {
      await create({ service: 'individual-therapy' });
      askForEightTonight();
      api.nextFailure = new BookingError('unconfirmed');
      await page.submit();
      fixture.detectChanges();
      expect(page.outcome()).toBe('failed');

      jasmine.clock().tick(minutes(60)); // 7:20 PM: 8 PM can no longer be requested
      fixture.detectChanges();
      // Until the visitor acts, the screen goes on saying what was asked for
      expect(flatText()).toContain('Wed, Dec 9 at 8:00 PM IST');

      await page.submit(); // "Try again"
      fixture.detectChanges();

      expect(api.requests.length).toBe(1); // nothing more was sent
      expect(page.outcome()).toBe('editing');
      expect(page.step()).toBe(2);
      expect(page.selectedSlot()).toBeNull();
      expect(text()).toContain('The time you had picked is no longer available.');
      expect(listedTimes()).toEqual(['09:00 PM']);
      expect(page.name()).toBe('Asha Rao'); // the details are kept
    });

    it('does the same from "Edit my details"', async () => {
      await create({ service: 'individual-therapy' });
      askForEightTonight();
      api.nextFailure = new BookingError('rejected');
      await page.submit();
      jasmine.clock().tick(minutes(60));

      page.editDetails();
      fixture.detectChanges();

      expect(page.outcome()).toBe('editing');
      expect(page.step()).toBe(2);
      expect(page.selectedSlot()).toBeNull();
      expect(text()).toContain('The time you had picked is no longer available.');
    });

    it('sends again from "Try again" when the time can still be requested', async () => {
      await create({ service: 'individual-therapy' });
      askForEightTonight();
      api.nextFailure = new BookingError('unconfirmed');
      await page.submit();
      jasmine.clock().tick(minutes(30)); // 6:50 PM: 8 PM is still more than an hour away

      await page.submit();
      fixture.detectChanges();

      expect(api.requests.length).toBe(2);
      expect(api.requests[1].date).toBe('2026-12-09');
      expect(api.requests[1].slot).toBe('08:00 PM');
      expect(page.outcome()).toBe('sent');
    });
  });
});
