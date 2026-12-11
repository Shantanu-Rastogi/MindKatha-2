import { TestBed } from '@angular/core/testing';
import { BookingApiService, BookingError, BookingRequest, CALENDAR_WEBHOOK_URL } from './booking-api.service';

/**
 * window.fetch is replaced in every test here: nothing in this file can reach the real scheduling
 * webhook, which emails a real person. navigator.onLine is replaced too, so the results do not
 * depend on whether the machine running the tests has a connection.
 */
describe('BookingApiService', () => {
  let api: BookingApiService;
  let fetchSpy: jasmine.Spy;
  let onLine: jasmine.Spy;

  const request: BookingRequest = {
    clientName: 'Asha Rao',
    phoneNumber: '+91 9876543210',
    clientEmail: 'asha@example.com',
    service: 'Individual Psychotherapy & Emotional Regulation',
    durationMinutes: 50,
    mode: 'Encrypted Online Video',
    date: '2026-12-10',
    dayLabel: 'Thu, Dec 10',
    slot: '04:00 PM'
  };

  function respondWith(body: unknown, status = 200): void {
    fetchSpy.and.resolveTo(new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } }));
  }

  async function failureOf(promise: Promise<unknown>): Promise<BookingError> {
    try {
      await promise;
    } catch (error) {
      return error as BookingError;
    }
    throw new Error('expected the request to fail');
  }

  beforeEach(() => {
    fetchSpy = spyOn(window, 'fetch');
    onLine = spyOnProperty(navigator, 'onLine').and.returnValue(true);
    api = TestBed.inject(BookingApiService);
  });

  describe('fetchBusySlots', () => {
    it('asks the webhook for the given date range and returns the busy times', async () => {
      respondWith({ status: 'ok', busySlots: { '2026-12-10': ['03:00 PM', '08:00 PM'] } });

      const busy = await api.fetchBusySlots('2026-12-08', '2026-12-21');

      expect(busy).toEqual({ '2026-12-10': ['03:00 PM', '08:00 PM'] });
      const url = new URL(fetchSpy.calls.mostRecent().args[0] as string);
      expect(url.origin + url.pathname).toBe(CALENDAR_WEBHOOK_URL);
      expect(url.searchParams.get('action')).toBe('getBusySlots');
      expect(url.searchParams.get('start')).toBe('2026-12-08');
      expect(url.searchParams.get('end')).toBe('2026-12-21');
    });

    it('ignores anything in the answer that is not a list of slot labels', async () => {
      respondWith({ status: 'ok', busySlots: { '2026-12-10': ['03:00 PM', 7, null], '2026-12-11': 'oops' } });
      expect(await api.fetchBusySlots('2026-12-08', '2026-12-21')).toEqual({ '2026-12-10': ['03:00 PM'] });
    });

    it('fails loudly when the calendar cannot be read', async () => {
      respondWith({ status: 'error', message: 'boom' });
      await expectAsync(api.fetchBusySlots('2026-12-08', '2026-12-21')).toBeRejected();

      fetchSpy.and.rejectWith(new TypeError('Failed to fetch'));
      await expectAsync(api.fetchBusySlots('2026-12-08', '2026-12-21')).toBeRejected();

      respondWith({}, 500);
      await expectAsync(api.fetchBusySlots('2026-12-08', '2026-12-21')).toBeRejected();
    });
  });

  describe('requestBooking', () => {
    it('sends every field the webhook expects, under the names it expects', async () => {
      respondWith({ status: 'ok', message: 'Approval request sent to Leona.' });

      await api.requestBooking(request);

      expect(fetchSpy).toHaveBeenCalledTimes(1);
      const url = new URL(fetchSpy.calls.mostRecent().args[0] as string);
      const sent: Record<string, string> = {};
      url.searchParams.forEach((value, key) => (sent[key] = value));
      expect(sent).toEqual({
        action: 'requestBooking',
        webhookUrl: CALENDAR_WEBHOOK_URL,
        clientName: 'Asha Rao',
        phoneNumber: '+91 9876543210',
        clientEmail: 'asha@example.com',
        service: 'Individual Psychotherapy & Emotional Regulation',
        durationMinutes: '50',
        mode: 'Encrypted Online Video',
        date: '2026-12-10',
        dayLabel: 'Thu, Dec 10',
        slot: '04:00 PM'
      });
    });

    it('reads the reply (never "no-cors"), so a failure cannot pass for success', async () => {
      respondWith({ status: 'ok', message: 'Approval request sent to Leona.' });
      await api.requestBooking(request);

      const init = fetchSpy.calls.mostRecent().args[1] as RequestInit;
      expect(init.mode).not.toBe('no-cors');
      expect(init.method).toBe('GET');
    });

    it('resolves only when the script confirms it took the request', async () => {
      respondWith({ status: 'ok', message: 'Approval request sent to Leona.' });
      await expectAsync(api.requestBooking(request)).toBeResolved();
    });

    it('reports "rejected" when the script says it failed', async () => {
      respondWith({ status: 'error', message: 'Service invoked too many times for one day: email.' });
      const error = await failureOf(api.requestBooking(request));
      expect(error instanceof BookingError).toBeTrue();
      expect(error.reason).toBe('rejected');
      expect(error.message).toContain('too many times');
    });

    it('reports "rejected" when the reply is the availability list: the request was never routed to booking', async () => {
      respondWith({ status: 'ok', busySlots: {} });
      expect((await failureOf(api.requestBooking(request))).reason).toBe('rejected');
    });

    it('reports "unconfirmed" when no readable answer comes back', async () => {
      fetchSpy.and.rejectWith(new TypeError('Failed to fetch'));
      expect((await failureOf(api.requestBooking(request))).reason).toBe('unconfirmed');

      respondWith({}, 502);
      expect((await failureOf(api.requestBooking(request))).reason).toBe('unconfirmed');

      fetchSpy.and.resolveTo(new Response('<html>not json</html>', { status: 200 }));
      expect((await failureOf(api.requestBooking(request))).reason).toBe('unconfirmed');
    });

    it('does not send anything while the device is offline', async () => {
      onLine.and.returnValue(false);
      expect((await failureOf(api.requestBooking(request))).reason).toBe('offline');
      expect(fetchSpy).not.toHaveBeenCalled();
    });
  });
});
