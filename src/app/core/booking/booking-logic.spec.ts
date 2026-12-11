import {
  BOOKING_WINDOW_DAYS,
  MIN_LEAD_MINUTES,
  SLOT_LABELS,
  buildDays,
  capitaliseName,
  displaySlot,
  firstOpenDay,
  isValidIndianMobile,
  isValidName,
  isValidOptionalEmail,
  istDate,
  localTimeHint,
  normaliseIndianMobile,
  openSlots,
  slotStart,
  slotStatus,
  upcomingSlots
} from './booking-logic';

describe('booking-logic', () => {
  describe('istDate', () => {
    it('gives the Indian date, not the device date', () => {
      // 23:59:59 IST on 8 Dec
      expect(istDate(new Date('2026-12-08T18:29:59Z'))).toBe('2026-12-08');
      // one second later it is already 9 Dec in India, though still 8 Dec in UTC
      expect(istDate(new Date('2026-12-08T18:30:00Z'))).toBe('2026-12-09');
    });

    it('rolls over the year end', () => {
      expect(istDate(new Date('2026-12-31T19:00:00Z'))).toBe('2027-01-01');
    });
  });

  describe('buildDays', () => {
    const days = buildDays(new Date('2026-12-08T09:00:00Z')); // Tue 8 Dec 2026, 2:30 PM IST

    it('lists the next fourteen days starting today', () => {
      expect(days.length).toBe(BOOKING_WINDOW_DAYS);
      expect(days[0].date).toBe('2026-12-08');
      expect(days[0].isToday).toBeTrue();
      expect(days[13].date).toBe('2026-12-21');
      expect(days.filter((day) => day.isToday).length).toBe(1);
    });

    it('labels days the way the scheduling webhook has always received them', () => {
      expect(days[0].label).toBe('Tue, Dec 8');
      expect(days[1].label).toBe('Wed, Dec 9');
      expect(days[0].weekday).toBe('Tue');
      expect(days[0].dayOfMonth).toBe('8');
      expect(days[0].month).toBe('Dec');
    });

    it('splits the window into two weeks', () => {
      expect(days.slice(0, 7).every((day) => day.week === 0)).toBeTrue();
      expect(days.slice(7).every((day) => day.week === 1)).toBeTrue();
    });

    it('crosses month and year boundaries cleanly', () => {
      const overNewYear = buildDays(new Date('2026-12-25T06:00:00Z'));
      expect(overNewYear[6].date).toBe('2026-12-31');
      expect(overNewYear[7].date).toBe('2027-01-01');
      expect(overNewYear[7].label).toBe('Fri, Jan 1');
    });

    it('starts from the Indian "today" for a visitor whose own date is still yesterday', () => {
      // 8 Dec 21:00 in New York is already 9 Dec 07:30 in India
      const fromAbroad = buildDays(new Date('2026-12-09T02:00:00Z'));
      expect(fromAbroad[0].date).toBe('2026-12-09');
    });

    it('leaves today out once the last time today can no longer be requested', () => {
      // The last session starts at 9 PM and needs an hour of notice, so 8:00 PM is the final moment
      const finalMoment = buildDays(new Date('2026-12-08T14:30:00Z')); // 8:00:00 PM IST
      expect(finalMoment[0].date).toBe('2026-12-08');
      expect(finalMoment[0].isToday).toBeTrue();

      const afterIt = buildDays(new Date('2026-12-08T14:30:01Z')); // 8:00:01 PM IST
      expect(afterIt.length).toBe(BOOKING_WINDOW_DAYS);
      expect(afterIt[0].date).toBe('2026-12-09');
      expect(afterIt[13].date).toBe('2026-12-22');
      expect(afterIt.some((day) => day.isToday)).toBeFalse();
      expect(afterIt.slice(0, 7).every((day) => day.week === 0)).toBeTrue();
      expect(afterIt.slice(7).every((day) => day.week === 1)).toBeTrue();
    });

    it('lists the new day as today from midnight in India', () => {
      const midnight = buildDays(new Date('2026-12-08T18:30:00Z')); // 00:00 IST on 9 Dec
      expect(midnight[0].date).toBe('2026-12-09');
      expect(midnight[0].isToday).toBeTrue();
      expect(midnight[13].date).toBe('2026-12-22');
    });
  });

  describe('slotStart', () => {
    it('places each label at the right instant', () => {
      expect(slotStart('2026-12-08', '03:00 PM').toISOString()).toBe('2026-12-08T09:30:00.000Z');
      expect(slotStart('2026-12-08', '09:00 PM').toISOString()).toBe('2026-12-08T15:30:00.000Z');
    });
  });

  describe('slotStatus', () => {
    const date = '2026-12-08';

    it('treats a time that has already begun as gone', () => {
      const justAfterThree = new Date('2026-12-08T09:43:00Z'); // 3:13 PM IST
      expect(slotStatus(date, '03:00 PM', {}, justAfterThree)).toBe('past');
    });

    it('needs a full hour of notice', () => {
      expect(MIN_LEAD_MINUTES).toBe(60);
      const fourPm = slotStart(date, '04:00 PM').getTime();
      expect(slotStatus(date, '04:00 PM', {}, new Date(fourPm - 59 * 60_000))).toBe('past');
      expect(slotStatus(date, '04:00 PM', {}, new Date(fourPm - 60 * 60_000))).toBe('open');
    });

    it('marks times Leona already has in her diary as booked', () => {
      const morning = new Date('2026-12-08T03:00:00Z');
      const busy = { [date]: ['05:00 PM'] };
      expect(slotStatus(date, '05:00 PM', busy, morning)).toBe('booked');
      expect(slotStatus(date, '07:00 PM', busy, morning)).toBe('open');
      expect(slotStatus('2026-12-09', '05:00 PM', busy, morning)).toBe('open');
    });

    it('prefers "past" over "booked" for a booked time that has gone by', () => {
      const evening = new Date('2026-12-08T16:00:00Z');
      expect(slotStatus(date, '05:00 PM', { [date]: ['05:00 PM'] }, evening)).toBe('past');
    });
  });

  describe('upcomingSlots', () => {
    const sixTwenty = new Date('2026-12-08T12:50:00Z'); // 6:20 PM IST

    it('lists the times the clock has not ruled out, booked or not', () => {
      // 3, 4 and 5 PM have gone by and 7 PM is under an hour away
      expect(upcomingSlots('2026-12-08', sixTwenty)).toEqual(['08:00 PM', '09:00 PM']);
      expect(upcomingSlots('2026-12-09', sixTwenty)).toEqual([...SLOT_LABELS]);
    });

    it('is exactly the times that are not "past"', () => {
      const notPast = SLOT_LABELS.filter((slot) => slotStatus('2026-12-08', slot, { '2026-12-08': ['08:00 PM'] }, sixTwenty) !== 'past');
      expect(upcomingSlots('2026-12-08', sixTwenty)).toEqual(notPast);
    });

    it('has nothing left for today once the last hour of notice has gone', () => {
      expect(upcomingSlots('2026-12-08', new Date('2026-12-08T14:30:01Z'))).toEqual([]);
    });
  });

  describe('openSlots and firstOpenDay', () => {
    const now = new Date('2026-12-08T11:00:00Z'); // 4:30 PM IST
    const days = buildDays(now);

    it('offers only what is still free and far enough away today', () => {
      expect(openSlots('2026-12-08', {}, now)).toEqual(['07:00 PM', '08:00 PM', '09:00 PM']);
      expect(openSlots('2026-12-08', { '2026-12-08': ['08:00 PM'] }, now)).toEqual(['07:00 PM', '09:00 PM']);
    });

    it('offers every time on a clear future day', () => {
      expect(openSlots('2026-12-10', {}, now)).toEqual([...SLOT_LABELS]);
    });

    it('skips days with nothing left', () => {
      const busy = { '2026-12-08': ['07:00 PM', '08:00 PM', '09:00 PM'], '2026-12-09': [...SLOT_LABELS] };
      expect(firstOpenDay(days, busy, now)?.date).toBe('2026-12-10');
    });

    it('returns nothing when the whole window is full', () => {
      const busy = Object.fromEntries(days.map((day) => [day.date, [...SLOT_LABELS]]));
      expect(firstOpenDay(days, busy, now)).toBeUndefined();
    });
  });

  describe('displaySlot', () => {
    it('drops the leading zero', () => {
      expect(displaySlot('03:00 PM')).toBe('3:00 PM');
      expect(displaySlot('09:00 PM')).toBe('9:00 PM');
    });
  });

  describe('localTimeHint', () => {
    it('says nothing to a visitor already on Indian time', () => {
      expect(localTimeHint('2026-12-08', '03:00 PM', 'Asia/Kolkata')).toBeNull();
      expect(localTimeHint('2026-12-08', '03:00 PM', 'Asia/Colombo')).toBeNull(); // also UTC+05:30
    });

    it('shows the same instant on a visitor\'s own clock', () => {
      expect(localTimeHint('2026-12-08', '03:00 PM', 'America/New_York')).toBe('Tue 4:30 AM');
      expect(localTimeHint('2026-12-08', '09:00 PM', 'Europe/London')).toBe('Tue 3:30 PM');
    });

    it('carries the weekday when the date differs', () => {
      // 9 PM on Tuesday in India is 2:30 AM on Wednesday in Sydney
      expect(localTimeHint('2026-12-08', '09:00 PM', 'Australia/Sydney')).toBe('Wed 2:30 AM');
    });

    it('stays silent rather than guessing for an unknown zone', () => {
      expect(localTimeHint('2026-12-08', '03:00 PM', 'Not/AZone')).toBeNull();
    });
  });

  describe('normaliseIndianMobile', () => {
    it('accepts the ways people actually write their number', () => {
      expect(normaliseIndianMobile('9876543210')).toBe('9876543210');
      expect(normaliseIndianMobile('98765 43210')).toBe('9876543210');
      expect(normaliseIndianMobile('+91 98765 43210')).toBe('9876543210');
      expect(normaliseIndianMobile('+91-98765-43210')).toBe('9876543210');
      expect(normaliseIndianMobile('919876543210')).toBe('9876543210');
      expect(normaliseIndianMobile('09876543210')).toBe('9876543210');
      expect(normaliseIndianMobile('091 98765 43210')).toBe('9876543210');
    });

    it('keeps a ten-digit number that happens to begin with 91', () => {
      expect(normaliseIndianMobile('9198765432')).toBe('9198765432');
    });

    it('never trims a number that is too long into a different, valid-looking one', () => {
      const tooLong = normaliseIndianMobile('98765432101');
      expect(tooLong).toBe('98765432101');
      expect(isValidIndianMobile(tooLong)).toBeFalse();
    });
  });

  describe('isValidIndianMobile', () => {
    it('wants ten digits starting 6 to 9', () => {
      expect(isValidIndianMobile('9876543210')).toBeTrue();
      expect(isValidIndianMobile('6000000000')).toBeTrue();
      expect(isValidIndianMobile('5876543210')).toBeFalse();
      expect(isValidIndianMobile('1234567890')).toBeFalse();
      expect(isValidIndianMobile('987654321')).toBeFalse();
      expect(isValidIndianMobile('')).toBeFalse();
    });
  });

  describe('isValidName', () => {
    it('needs at least two characters once trimmed', () => {
      expect(isValidName('Asha')).toBeTrue();
      expect(isValidName('  A  ')).toBeFalse();
      expect(isValidName('')).toBeFalse();
    });
  });

  describe('capitaliseName', () => {
    it('gives the first name and the last name their capitals', () => {
      expect(capitaliseName('asha rao')).toBe('Asha Rao');
      expect(capitaliseName('Asha rao')).toBe('Asha Rao'); // what a phone keyboard set to sentences produces
      expect(capitaliseName('asha kumari rao')).toBe('Asha Kumari Rao');
      expect(capitaliseName('asha')).toBe('Asha');
    });

    it('treats hyphens, initials and the apostrophe in names like D\'Souza as the start of a part', () => {
      expect(capitaliseName('anne-marie')).toBe('Anne-Marie');
      expect(capitaliseName('a.k. sharma')).toBe('A.K. Sharma');
      expect(capitaliseName('k l rahul')).toBe('K L Rahul');
      expect(capitaliseName("d'souza")).toBe("D'Souza");
      expect(capitaliseName('o\u2019brien')).toBe('O\u2019Brien'); // the curly apostrophe phones type
      expect(capitaliseName("priya rao-d'mello")).toBe("Priya Rao-D'Mello");
      // An apostrophe further into a name is part of it, not a break
      expect(capitaliseName("sa'id khan")).toBe("Sa'id Khan");
    });

    it('only ever raises a letter: capitals the visitor typed are kept', () => {
      expect(capitaliseName('McDonald')).toBe('McDonald');
      expect(capitaliseName('mcDonald')).toBe('McDonald');
      expect(capitaliseName('KL Rahul')).toBe('KL Rahul');
      expect(capitaliseName('ASHA RAO')).toBe('ASHA RAO');
      expect(capitaliseName('asha RAO')).toBe('Asha RAO');
      expect(capitaliseName('Asha Rao')).toBe('Asha Rao');
    });

    it('keeps the length and the spacing, so it can run while someone is typing', () => {
      expect(capitaliseName('  asha  rao ')).toBe('  Asha  Rao ');
      expect(capitaliseName('asha ')).toBe('Asha ');
      expect(capitaliseName('')).toBe('');
      for (const typed of ['asha rao', "d'souza", 'ßeta', 'émile zola', 'आशा राव', 'a.k. sharma', 'x æ a-12']) {
        expect(capitaliseName(typed).length).withContext(typed).toBe(typed.length);
      }
    });

    it('leaves alone what has no capital to give', () => {
      expect(capitaliseName('आशा राव')).toBe('आशा राव'); // Devanagari has no capitals
      expect(capitaliseName('ßeta')).toBe('ßeta'); // the capital of ß is two letters
      expect(capitaliseName('émile zola')).toBe('Émile Zola');
      expect(capitaliseName('42 asha')).toBe('42 Asha');
    });
  });

  describe('isValidOptionalEmail', () => {
    it('allows it to be left blank', () => {
      expect(isValidOptionalEmail('')).toBeTrue();
      expect(isValidOptionalEmail('   ')).toBeTrue();
    });

    it('checks anything that was typed', () => {
      expect(isValidOptionalEmail('asha@example.com')).toBeTrue();
      expect(isValidOptionalEmail(' asha@example.co.in ')).toBeTrue();
      expect(isValidOptionalEmail('asha@example')).toBeFalse();
      expect(isValidOptionalEmail('asha.example.com')).toBeFalse();
      expect(isValidOptionalEmail('asha @example.com')).toBeFalse();
    });
  });
});
