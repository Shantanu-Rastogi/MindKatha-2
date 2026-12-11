/**
 * Pure scheduling rules for the booking form. No Angular, no network, no clock of its own
 * (every function takes `now`), so all of it is covered by plain unit tests.
 *
 * Everything is reasoned about in Indian Standard Time, because that is how the practice keeps its
 * diary: IST is UTC+05:30 all year round, with no daylight saving.
 */

const IST_OFFSET_MINUTES = 330;

/**
 * The session start times the practice offers. These labels are a contract with the scheduling
 * webhook (google-calendar-webhook.gs → SLOT_START_HOURS): it matches on the exact strings.
 */
export const SLOT_LABELS = ['03:00 PM', '04:00 PM', '05:00 PM', '07:00 PM', '08:00 PM', '09:00 PM'] as const;
export type SlotLabel = (typeof SLOT_LABELS)[number];

const SLOT_HOUR: Record<SlotLabel, number> = {
  '03:00 PM': 15,
  '04:00 PM': 16,
  '05:00 PM': 17,
  '07:00 PM': 19,
  '08:00 PM': 20,
  '09:00 PM': 21
};

export const AFTERNOON_SLOTS: SlotLabel[] = ['03:00 PM', '04:00 PM', '05:00 PM'];
export const EVENING_SLOTS: SlotLabel[] = ['07:00 PM', '08:00 PM', '09:00 PM'];

/**
 * A time can only be requested if it is at least this far away. Leona approves every request by
 * hand, so a slot that starts in ten minutes could never be confirmed in time.
 */
export const MIN_LEAD_MINUTES = 60;

export const BOOKING_WINDOW_DAYS = 14;

/** date (YYYY-MM-DD, IST) → the slot labels already taken on that day. */
export type BusySlots = Record<string, string[]>;

/**
 * open: can be requested · booked: still to come, but already in Leona's diary ·
 * past: ruled out by the clock, because it has begun or begins within MIN_LEAD_MINUTES.
 * The form lists open and booked times only. A past one is never shown.
 */
export type SlotStatus = 'open' | 'booked' | 'past';

export interface BookingDay {
  /** YYYY-MM-DD in IST. */
  date: string;
  weekday: string;
  dayOfMonth: string;
  month: string;
  /** "Tue, Dec 9" — the form the webhook and Leona's emails have always received. */
  label: string;
  isToday: boolean;
  week: 0 | 1;
}

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

/** Today's date in IST, whatever time zone the visitor's device is in. */
export function istDate(now: Date): string {
  const shifted = new Date(now.getTime() + IST_OFFSET_MINUTES * 60_000);
  return `${shifted.getUTCFullYear()}-${pad(shifted.getUTCMonth() + 1)}-${pad(shifted.getUTCDate())}`;
}

/**
 * The next `count` calendar days in IST that can still have a time requested on them. That starts
 * today, until the last time today is out of reach; from then on the list starts tomorrow.
 */
export function buildDays(now: Date, count: number = BOOKING_WINDOW_DAYS): BookingDay[] {
  const today = istDate(now);
  const [year, month, day] = today.split('-').map(Number);
  const first = upcomingSlots(today, now).length > 0 ? 0 : 1;
  const days: BookingDay[] = [];

  for (let i = first; i < first + count; i++) {
    // Midday UTC keeps the date arithmetic clear of any day boundary
    const date = new Date(Date.UTC(year, month - 1, day + i, 12));
    const weekday = date.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' });
    const monthName = date.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' });
    const dayOfMonth = String(date.getUTCDate());

    days.push({
      date: `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`,
      weekday,
      dayOfMonth,
      month: monthName,
      label: `${weekday}, ${monthName} ${dayOfMonth}`,
      isToday: i === 0,
      week: i - first < 7 ? 0 : 1
    });
  }

  return days;
}

/** The instant a slot begins. */
export function slotStart(date: string, slot: SlotLabel): Date {
  return new Date(`${date}T${pad(SLOT_HOUR[slot])}:00:00+05:30`);
}

/** True once a time has begun, or begins too soon to be confirmed by hand. */
function outOfReach(date: string, slot: SlotLabel, now: Date): boolean {
  const minutesAway = (slotStart(date, slot).getTime() - now.getTime()) / 60_000;
  return minutesAway < MIN_LEAD_MINUTES;
}

export function slotStatus(date: string, slot: SlotLabel, busy: BusySlots, now: Date): SlotStatus {
  if (outOfReach(date, slot, now)) return 'past';
  return busy[date]?.includes(slot) ? 'booked' : 'open';
}

/** The times on a day that the clock has not ruled out, whether or not they are booked. */
export function upcomingSlots(date: string, now: Date): SlotLabel[] {
  return SLOT_LABELS.filter((slot) => !outOfReach(date, slot, now));
}

export function openSlots(date: string, busy: BusySlots, now: Date): SlotLabel[] {
  return SLOT_LABELS.filter((slot) => slotStatus(date, slot, busy, now) === 'open');
}

/** The first day that still has a time to offer. */
export function firstOpenDay(days: BookingDay[], busy: BusySlots, now: Date): BookingDay | undefined {
  return days.find((day) => openSlots(day.date, busy, now).length > 0);
}

/** "3:00 PM" from the webhook's zero-padded "03:00 PM". */
export function displaySlot(slot: SlotLabel): string {
  return slot.replace(/^0/, '');
}

/**
 * The same instant on the visitor's own clock, e.g. "Tue 4:30 AM". Returns null when the visitor is
 * already on Indian time, so the hint only appears for people it helps.
 */
export function localTimeHint(date: string, slot: SlotLabel, timeZone?: string): string | null {
  const start = slotStart(date, slot);
  const wall = (zone: string | undefined) =>
    new Intl.DateTimeFormat('en-US', {
      weekday: 'short',
      hour: 'numeric',
      minute: '2-digit',
      timeZone: zone
    })
      .format(start)
      // Some browsers put a narrow no-break space before AM/PM; keep the text the same everywhere
      .replace(/[\u202f\u00a0]/g, ' ');

  let local: string;
  try {
    local = wall(timeZone);
  } catch {
    return null; // an unknown time zone name: say nothing rather than something wrong
  }
  return local === wall('Asia/Kolkata') ? null : local;
}

/* ------------------------------ Contact details ------------------------------ */

/**
 * Reduces whatever was typed or pasted to a bare Indian mobile number.
 * "+91 98765 43210", "098765 43210" and "9876543210" all become "9876543210".
 * Anything else is returned as its digits, untrimmed, so a number that is too long stays visibly invalid
 * instead of being quietly cut down to ten digits that belong to somebody else.
 */
export function normaliseIndianMobile(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length === 13 && digits.startsWith('091')) return digits.slice(3);
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
  return digits;
}

/** Indian mobile numbers are ten digits and begin with 6, 7, 8 or 9. */
export function isValidIndianMobile(digits: string): boolean {
  return /^[6-9]\d{9}$/.test(digits);
}

export function isValidName(raw: string): boolean {
  return raw.trim().length >= 2;
}

const LETTER = /\p{L}/u;
const PART_BREAK = /[\s.\-\u2010\u2011]/;
const APOSTROPHE = /['\u2019]/;

/**
 * Gives each part of a name its capital: "asha rao" becomes "Asha Rao", "anne-marie d'souza" becomes
 * "Anne-Marie D'Souza" and "a.k. sharma" becomes "A.K. Sharma".
 *
 * It only ever raises a letter and never lowers one, so "McDonald", "KL Rahul" and a name typed all
 * in capitals come through exactly as they were written. The text keeps its length and its spacing,
 * which lets the form apply this while someone is still typing.
 */
export function capitaliseName(raw: string): string {
  let out = '';
  let opensPart = true; // the next letter begins a part of the name
  let afterOpeningLetter = false; // the last character was the one letter that began a part: the O of O'Brien

  for (const char of raw) {
    if (LETTER.test(char)) {
      const upper = opensPart ? char.toUpperCase() : char;
      // A few letters have no single capital (ß becomes SS). Those are left as they are.
      out += upper.length === char.length ? upper : char;
      afterOpeningLetter = opensPart;
      opensPart = false;
    } else {
      out += char;
      // A space, a hyphen or a full stop begins a new part. So does the apostrophe in O'Brien or
      // D'Souza, which follows a single opening letter, but not the one in Sa'id.
      opensPart = PART_BREAK.test(char) || (afterOpeningLetter && APOSTROPHE.test(char));
      afterOpeningLetter = false;
    }
  }

  return out;
}

/** The email is optional: blank is fine, but anything typed has to look like an address. */
export function isValidOptionalEmail(raw: string): boolean {
  const value = raw.trim();
  return value === '' || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
}
