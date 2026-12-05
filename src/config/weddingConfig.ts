export interface VenueEventConfig {
  id: string;
  kicker: string;
  title: string;
  dateDisplay: string;
  timeDisplay: string;
  venueName: string;
  locationDisplay: string;
  description: string;
  mapsDirectionsUrl: string;
  variant: 'church' | 'beach';
}

export interface OpeningArtworkConfig {
  /** Replaceable image path or URL (e.g. swap with Jackson & Ancy's photo later) */
  src: string;
  alt: string;
}

export interface WelcomeSceneConfig {
  kicker: string;
  backgroundArtwork: OpeningArtworkConfig;
  /** Optional transparent cutout photo URL to replace the animated illustrated couple later */
  coupleArtwork: {
    src: string | null;
    alt: string;
  };
}

export interface WeddingDateConfig {
  coupleNames: string;
  monogram: string;
  waxMonogram: string;
  day: string;
  month: string;
  year: string;
  shortDateLabel: string;
  shortDateVenue: string;
  /** Explicit ISO-8601 target with offset for the live ceremony countdown */
  countdownTargetIso: string;
  /** 24-hour HH:MM:SS ceremony start time in the configured wedding timezone */
  ceremonyTime: string;
  /** Valid IANA timezone identifier (e.g. 'Asia/Kolkata') */
  timeZone: string;
  /** Human-readable ceremony time & location label */
  ceremonyTimeLabel: string;
  openingArtwork: OpeningArtworkConfig;
  welcomeScene: WelcomeSceneConfig;
  churchCeremony: VenueEventConfig;
  beachCelebration: VenueEventConfig;
}

export const WEDDING_CONFIG: WeddingDateConfig = {
  coupleNames: 'Jackson & Ancy',
  monogram: 'J & A',
  waxMonogram: 'J&A',
  day: '14',
  month: 'JANUARY',
  year: '2027',
  shortDateLabel: '14 January 2027',
  shortDateVenue: '14 January 2027 · Kerala, India',
  countdownTargetIso: '2027-01-14T15:00:00+05:30',
  ceremonyTime: '15:00:00',
  timeZone: 'Asia/Kolkata',
  ceremonyTimeLabel: '3:00 PM IST · Gothuruth, Kerala',
  openingArtwork: {
    src: '/src/assets/images/kerala_mural_shiva_parvati_1794838144294.jpg',
    alt: 'Traditional Kerala temple mural painting of Shiva and Parvati inside an antique-gold arch',
  },
  welcomeScene: {
    kicker: 'Welcome to the Wedding of',
    backgroundArtwork: {
      src: '/src/assets/images/taj_mahal_golden_hour_1794840048163.jpg',
      alt: 'Taj Mahal framed symmetrically at golden hour with blush-pink sky and marble reflecting pathway',
    },
    coupleArtwork: {
      src: null,
      alt: 'Bride and groom viewed from behind holding hands while walking toward the Taj Mahal',
    },
  },
  churchCeremony: {
    id: 'church-ceremony-section',
    kicker: 'Sacred Wedding Ceremony',
    title: 'The Sacred Ceremony',
    dateDisplay: '14 January 2027',
    timeDisplay: '3:00 PM',
    venueName: 'St. Sebastian Church, Gothuruth',
    locationDisplay: 'Gothuruth, Kerala, India',
    description:
      'Join us in prayer and celebration as Jackson and Ancy exchange their sacred vows surrounded by family and loved ones.',
    mapsDirectionsUrl:
      'https://www.google.com/maps/search/?api=1&query=St.+Sebastian+Church,+Gothuruth,+Kerala,+India',
    variant: 'church',
  },
  beachCelebration: {
    id: 'beach-celebration-section',
    kicker: 'Evening Coastal Soirée',
    title: 'Wedding Celebration',
    dateDisplay: '14 January 2027',
    timeDisplay: '5:00 PM onwards',
    venueName: 'Azhikode Beach, Kerala',
    locationDisplay: 'Azhikode Beach, Kerala, India',
    description:
      'Continue the celebration along the golden shores of the Arabian Sea as sunset gives way to music, warmth, and coastal cheer.',
    mapsDirectionsUrl:
      'https://www.google.com/maps/search/?api=1&query=Azhikode+Beach,+Kerala,+India',
    variant: 'beach',
  },
};

const MONTH_INDEX: Record<string, number> = {
  JANUARY: 1,
  FEBRUARY: 2,
  MARCH: 3,
  APRIL: 4,
  MAY: 5,
  JUNE: 6,
  JULY: 7,
  AUGUST: 8,
  SEPTEMBER: 9,
  OCTOBER: 10,
  NOVEMBER: 11,
  DECEMBER: 12,
};

/**
 * Resolves the exact UTC epoch timestamp (ms) for the configured wedding
 * date, time, and timezone (`Asia/Kolkata` by default).
 */
export function getWeddingTargetTimestamp(config: WeddingDateConfig = WEDDING_CONFIG): number {
  if (config.countdownTargetIso) {
    const parsed = Date.parse(config.countdownTargetIso);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }

  const year = Number(config.year);
  const month = MONTH_INDEX[config.month.trim().toUpperCase()] ?? 1;
  const day = Number(config.day);
  const [hour = 15, minute = 0, second = 0] = config.ceremonyTime
    .split(':')
    .map((part) => Number(part));

  const utcGuess = Date.UTC(year, month - 1, day, hour, minute, second);

  try {
    const dtf = new Intl.DateTimeFormat('en-US', {
      timeZone: config.timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });

    const toZonedUtcMs = (ts: number) => {
      const parts = dtf.formatToParts(new Date(ts));
      const read = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
      const h = read('hour') === 24 ? 0 : getHour(hVal(read('hour')));
      return Date.UTC(read('year'), read('month') - 1, read('day'), h, read('minute'), read('second'));
    };

    const offset1 = toZonedUtcMs(utcGuess) - utcGuess;
    const refined = utcGuess - offset1;
    const offset2 = toZonedUtcMs(refined) - refined;
    return utcGuess - offset2;
  } catch {
    return utcGuess;
  }
}

function hVal(n: number): number {
  return n;
}

function getHour(h: number): number {
  return h === 24 ? 0 : h;
}
