import { PRACTICE } from './practice';

describe('practice facts', () => {
  describe('Google Maps links', () => {
    const PLACE_ID = 'ChIJmw8VrafBwjsRNVibpL-pOx8';
    const NAME_AND_ADDRESS = `MindKatha, ${PRACTICE.address.oneLine}`;

    it('opens the practice\'s own listing rather than a search for its address', () => {
      const url = new URL(PRACTICE.mapsUrl);
      expect(url.origin + url.pathname).toBe('https://www.google.com/maps/search/');
      expect(url.searchParams.get('api')).toBe('1');
      expect(url.searchParams.get('query_place_id')).toBe(PLACE_ID);
      // Google requires the text too, and uses it only if the ID cannot be found
      expect(url.searchParams.get('query')).toBe(NAME_AND_ADDRESS);
    });

    it('gives directions to that same listing', () => {
      const url = new URL(PRACTICE.directionsUrl);
      expect(url.origin + url.pathname).toBe('https://www.google.com/maps/dir/');
      expect(url.searchParams.get('api')).toBe('1');
      expect(url.searchParams.get('destination_place_id')).toBe(PLACE_ID);
      expect(url.searchParams.get('destination')).toBe(NAME_AND_ADDRESS);
      // No starting point is named, so Google Maps uses wherever the visitor is
      expect(url.searchParams.has('origin')).toBeFalse();
    });

    it('carries the place reference from the directions link the practice shared', () => {
      // A place ID is that reference, two 64-bit numbers, in Google's packing: base64 of
      // 0a 12 09 <first number, lowest byte first> 11 <second number, lowest byte first>.
      const bytes = Uint8Array.from(atob(PLACE_ID.replace(/-/g, '+').replace(/_/g, '/')), (char) => char.charCodeAt(0));
      const numberAt = (start: number) =>
        Array.from(bytes.slice(start, start + 8))
          .reverse()
          .map((byte) => byte.toString(16).padStart(2, '0'))
          .join('');

      expect(bytes.length).toBe(20);
      expect(`0x${numberAt(3)}:0x${numberAt(12)}`).toBe('0x3bc2c1a7ad150f9b:0x1f3ba9bfa49b5835');
    });
  });
});
