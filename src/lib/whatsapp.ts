import { WEDDING_CONFIG } from '../config/weddingConfig';

export const COUNTRY_DIAL_CODES = [
  { code: '+91', label: 'India (+91)' },
  { code: '+971', label: 'UAE (+971)' },
  { code: '+966', label: 'Saudi Arabia (+966)' },
  { code: '+974', label: 'Qatar (+974)' },
  { code: '+968', label: 'Oman (+968)' },
  { code: '+965', label: 'Kuwait (+965)' },
  { code: '+44', label: 'United Kingdom (+44)' },
  { code: '+1', label: 'USA / Canada (+1)' },
  { code: '+61', label: 'Australia (+61)' },
  { code: '+65', label: 'Singapore (+65)' },
  { code: '+49', label: 'Germany (+49)' },
  { code: '+353', label: 'Ireland (+353)' },
] as const;

export function normalizeWhatsAppNumber(countryCode: string, localDigits: string): string {
  const cleanCode = `+${countryCode.replace(/\D/g, '')}`;
  const cleanLocal = localDigits.replace(/\D/g, '').replace(/^0+/, '');
  return `${cleanCode}${cleanLocal}`;
}

export function splitWhatsAppNumber(fullNumber: string): {
  countryCode: string;
  localNumber: string;
} {
  const cleaned = fullNumber.trim().replace(/[^\d+]/g, '');
  if (!cleaned.startsWith('+')) {
    return { countryCode: '+91', localNumber: cleaned.replace(/\D/g, '') };
  }

  // Match longest known dial code first
  const sorted = [...COUNTRY_DIAL_CODES].sort((a, b) => b.code.length - a.code.length);
  for (const item of sorted) {
    if (cleaned.startsWith(item.code)) {
      return {
        countryCode: item.code,
        localNumber: cleaned.slice(item.code.length),
      };
    }
  }

  // Generic fallback split for 1-3 digit country code
  const match = cleaned.match(/^(\+\d{1,3})(\d+)$/);
  if (match) {
    return { countryCode: match[1], localNumber: match[2] };
  }

  return { countryCode: '+91', localNumber: cleaned.replace(/\D/g, '') };
}

export function validateWhatsAppNumber(fullNumber: string): string | null {
  if (!fullNumber.startsWith('+')) {
    return 'WhatsApp number must include an international country code (e.g. +91).';
  }
  const digitsOnly = fullNumber.slice(1).replace(/\D/g, '');
  if (digitsOnly.length < 8 || digitsOnly.length > 15) {
    return 'Please enter a valid international WhatsApp number (8 to 15 digits including country code).';
  }
  return null;
}

export function buildInvitationMessage(params: {
  guestName: string;
  invitationUrl: string;
}): string {
  const { guestName, invitationUrl } = params;
  return [
    `Dear ${guestName},`,
    '',
    `With joy and gratitude, we warmly invite you to celebrate the wedding of ${WEDDING_CONFIG.coupleNames}!`,
    '',
    `Date: ${WEDDING_CONFIG.shortDateLabel}`,
    `Church Ceremony: ${WEDDING_CONFIG.churchCeremony.timeDisplay} — ${WEDDING_CONFIG.churchCeremony.venueName}`,
    `Wedding Celebration: ${WEDDING_CONFIG.beachCelebration.timeDisplay} — ${WEDDING_CONFIG.beachCelebration.venueName}`,
    '',
    `Open your personal wedding invitation:`,
    invitationUrl,
    '',
    'We will send your private 6-digit RSVP PIN in a separate message.',
    '',
    `With love,`,
    WEDDING_CONFIG.coupleNames,
  ].join('\n');
}

export function buildPinMessage(params: {
  guestName: string;
  pin: string;
}): string {
  const { guestName, pin } = params;
  return [
    `Dear ${guestName},`,
    '',
    `Here is your private 6-digit PIN for ${WEDDING_CONFIG.coupleNames}'s wedding invitation:`,
    `PIN: ${pin}`,
    '',
    `Please keep this PIN private for confirming your attendance once RSVP opens.`,
  ].join('\n');
}

export function buildWhatsAppClickToChatUrl(whatsappNumber: string, message: string): string {
  const digits = whatsappNumber.replace(/\D/g, '');
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
