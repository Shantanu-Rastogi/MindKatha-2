import { Injectable } from '@angular/core';
import { BusySlots } from './booking-logic';

/**
 * Deployed Google Apps Script web app (owned by psychotherapy.leona@gmail.com).
 * It reads Leona's Google Calendar for busy times and emails her each request for approval.
 * Source of the script: google-calendar-webhook.gs in the project root.
 */
export const CALENDAR_WEBHOOK_URL =
  'https://script.google.com/macros/s/AKfycbxJ6r6WqItOdO3vpetfXsCw9rn-Y9VuwKBZFCbn7Ok44bj62Ia_R6sy4EUavsEjeUEl/exec';

export interface BookingRequest {
  clientName: string;
  /** "+91 9876543210" */
  phoneNumber: string;
  clientEmail: string;
  /** The service label Leona sees in her approval email. */
  service: string;
  durationMinutes: number;
  /** Free text: where the session happens. */
  mode: string;
  /** YYYY-MM-DD (IST). */
  date: string;
  /** "Tue, Dec 9" */
  dayLabel: string;
  /** "03:00 PM" */
  slot: string;
}

/**
 * Why a request could not be confirmed as delivered.
 *  - offline:     the device has no connection, so nothing was sent.
 *  - rejected:    the scheduling script answered, and said it failed.
 *  - unconfirmed: no readable answer came back (timeout, network drop, blocked request). The request
 *                 may or may not have arrived, and the page must say so honestly.
 */
export type BookingFailure = 'offline' | 'rejected' | 'unconfirmed';

export class BookingError extends Error {
  constructor(readonly reason: BookingFailure, detail?: string) {
    super(detail ?? reason);
    this.name = 'BookingError';
  }
}

const AVAILABILITY_TIMEOUT_MS = 15_000;
/** Apps Script can take several seconds to wake up and send its emails. */
const REQUEST_TIMEOUT_MS = 30_000;

@Injectable({ providedIn: 'root' })
export class BookingApiService {
  /** Busy times between two IST dates (inclusive). Throws if the calendar cannot be read. */
  async fetchBusySlots(startDate: string, endDate: string): Promise<BusySlots> {
    const query = new URLSearchParams({
      action: 'getBusySlots',
      start: startDate,
      end: endDate,
      _t: String(Date.now())
    });

    const data = await this.getJson(`${CALENDAR_WEBHOOK_URL}?${query}`, AVAILABILITY_TIMEOUT_MS);
    if (!isRecord(data) || !isRecord(data['busySlots'])) {
      throw new Error('Unexpected availability response');
    }

    const busy: BusySlots = {};
    for (const [date, slots] of Object.entries(data['busySlots'])) {
      if (Array.isArray(slots)) busy[date] = slots.filter((slot): slot is string => typeof slot === 'string');
    }
    return busy;
  }

  /**
   * Sends a session request to Leona for approval. Resolves only when the script confirms it accepted
   * the request; otherwise throws a BookingError that says what is and is not known.
   *
   * The previous form sent this with `mode: 'no-cors'`, which makes the reply unreadable, and then showed
   * "Request sent" regardless. A failed send therefore looked exactly like a successful one.
   */
  async requestBooking(request: BookingRequest): Promise<void> {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      throw new BookingError('offline');
    }

    const query = new URLSearchParams({
      action: 'requestBooking',
      webhookUrl: CALENDAR_WEBHOOK_URL,
      clientName: request.clientName,
      phoneNumber: request.phoneNumber,
      clientEmail: request.clientEmail,
      service: request.service,
      durationMinutes: String(request.durationMinutes),
      mode: request.mode,
      date: request.date,
      dayLabel: request.dayLabel,
      slot: request.slot
    });

    let data: unknown;
    try {
      data = await this.getJson(`${CALENDAR_WEBHOOK_URL}?${query}`, REQUEST_TIMEOUT_MS);
    } catch (error) {
      throw new BookingError('unconfirmed', error instanceof Error ? error.message : undefined);
    }

    // The script answers every unrecognised action with the availability list and status "ok". If that
    // comes back here, the request was never routed to the booking handler and no email was sent.
    const accepted = isRecord(data) && data['status'] === 'ok' && !('busySlots' in data);
    if (!accepted) {
      const detail = isRecord(data) && typeof data['message'] === 'string' ? data['message'] : undefined;
      throw new BookingError('rejected', detail);
    }
  }

  private async getJson(url: string, timeoutMs: number): Promise<unknown> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url, { method: 'GET', cache: 'no-store', signal: controller.signal });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return await response.json();
    } finally {
      clearTimeout(timer);
    }
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
