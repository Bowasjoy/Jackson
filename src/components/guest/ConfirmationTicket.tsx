import { useEffect, useState } from 'react';
import { jsPDF } from 'jspdf';
import { Calendar, CheckCircle2, Church, Download, FileText, Loader2, Utensils } from 'lucide-react';
import couplePortraitFallbackImg from '../../assets/images/memory_special_day_1794843622213.jpg';
import { WEDDING_CONFIG } from '../../config/weddingConfig';
import { useWeddingTheme } from '../../context/ThemeContext';
import type { WeddingTheme } from '../../config/themes';
import { formatWeddingTimeDisplay } from '../../lib/timeFormat';
import type { RsvpResponseRecord, SafeWeddingContext } from '../../types/database';
import { BotanicalCornerGarland } from '../BotanicalOrnaments';

interface ConfirmationTicketProps {
  guestName: string;
  rsvp: RsvpResponseRecord;
  wedding: SafeWeddingContext;
}

function sanitizeImageUrl(url: string | null | undefined): string {
  if (!url) return couplePortraitFallbackImg;
  const trimmed = url.trim();
  if (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('/') ||
    trimmed.startsWith('data:image/')
  ) {
    return trimmed;
  }
  return couplePortraitFallbackImg;
}

function slugifyFileName(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'guest'
  );
}

function loadImageForCanvas(src: string, useAnonymousCors: boolean): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (useAnonymousCors && (src.startsWith('http://') || src.startsWith('https://'))) {
      img.crossOrigin = 'anonymous';
    }
    img.referrerPolicy = 'no-referrer';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Image load failed'));
    img.src = src;
  });
}

async function resolveSafeCanvasPortrait(primaryUrl: string): Promise<{
  image: HTMLImageElement | null;
  revoke: () => void;
}> {
  if (primaryUrl.startsWith('http://') || primaryUrl.startsWith('https://')) {
    try {
      const response = await fetch(primaryUrl, { mode: 'cors', cache: 'no-store' });
      if (response.ok) {
        const blob = await response.blob();
        const objectUrl = URL.createObjectURL(blob);
        try {
          const image = await loadImageForCanvas(objectUrl, false);
          return {
            image,
            revoke: () => URL.revokeObjectURL(objectUrl),
          };
        } catch {
          URL.revokeObjectURL(objectUrl);
        }
      }
    } catch {
      // Fallback to direct CORS image request below
    }

    try {
      const separator = primaryUrl.includes('?') ? '&' : '?';
      const cacheBusted = `${primaryUrl}${separator}_pass_export=${Date.now()}`;
      const image = await loadImageForCanvas(cacheBusted, true);
      return { image, revoke: () => {} };
    } catch {
      // Fall through to bundled default portrait
    }
  } else {
    try {
      const image = await loadImageForCanvas(primaryUrl, false);
      return { image, revoke: () => {} };
    } catch {
      // Fall through to bundled default portrait
    }
  }

  if (primaryUrl !== couplePortraitFallbackImg) {
    try {
      const image = await loadImageForCanvas(couplePortraitFallbackImg, false);
      return { image, revoke: () => {} };
    } catch {
      return { image: null, revoke: () => {} };
    }
  }

  return { image: null, revoke: () => {} };
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function wrapTextToLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [''];

  const lines: string[] = [];
  let currentLine = '';

  const pushOversizedWord = (word: string) => {
    let chunk = '';
    for (const char of word) {
      const candidate = chunk + char;
      if (ctx.measureText(candidate).width > maxWidth && chunk) {
        lines.push(chunk);
        chunk = char;
      } else {
        chunk = candidate;
      }
    }
    if (chunk) {
      currentLine = chunk;
    }
  };

  for (const word of words) {
    const candidate = currentLine ? `${currentLine} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      currentLine = candidate;
    } else if (currentLine) {
      lines.push(currentLine);
      currentLine = '';
      if (ctx.measureText(word).width <= maxWidth) {
        currentLine = word;
      } else {
        pushOversizedWord(word);
      }
    } else {
      pushOversizedWord(word);
    }
  }

  if (currentLine) {
    lines.push(currentLine);
  }
  return lines;
}

function fitAdaptiveTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  candidateSizes: number[],
  makeFont: (size: number) => string,
  preferredMaxLines: number
): { fontSize: number; lineHeight: number; lines: string[] } {
  for (let i = 0; i < candidateSizes.length; i += 1) {
    const size = candidateSizes[i];
    ctx.font = makeFont(size);
    const lines = wrapTextToLines(ctx, text, maxWidth);
    if (lines.length <= preferredMaxLines || i === candidateSizes.length - 1) {
      return {
        fontSize: size,
        lineHeight: Math.round(size * 1.2),
        lines,
      };
    }
  }
  const fallbackSize = candidateSizes[candidateSizes.length - 1] ?? 28;
  return {
    fontSize: fallbackSize,
    lineHeight: Math.round(fallbackSize * 1.2),
    lines: [text],
  };
}

async function renderConfirmationTicketCanvas(params: {
  guestName: string;
  rsvp: RsvpResponseRecord;
  wedding: SafeWeddingContext;
  portraitSrc: string;
  theme: WeddingTheme;
}): Promise<HTMLCanvasElement> {
  const { theme } = params;
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed cleanly with loaded fonts
    }
  }

  const width = 1200;
  const scale = 2;
  const canvas = document.createElement('canvas');
  const measureCtx = canvas.getContext('2d');
  if (!measureCtx) {
    throw new Error('Unable to initialize canvas graphics.');
  }

  // Pass 1: Measure dynamic guest name, venue text, and layout heights cleanly
  const plaqueX = 110;
  const plaqueW = width - 220;
  const plaqueY = 674;
  const guestLayout = fitAdaptiveTextLines(
    measureCtx,
    params.guestName,
    plaqueW - 88,
    [44, 38, 33, 28],
    (size) => `600 ${size}px "Cormorant Garamond", Georgia, serif`,
    2
  );
  const plaqueH = Math.max(134, 68 + guestLayout.lines.length * guestLayout.lineHeight + 28);

  const dateY = plaqueY + plaqueH + 54;
  const cardTop = dateY + 34;

  const colW = 476;
  const leftColX = 110;
  const rightColX = width - 110 - colW;
  const churchVenue = params.wedding.church_name || WEDDING_CONFIG.churchCeremony.venueName;
  const receptionVenue =
    params.wedding.reception_venue || WEDDING_CONFIG.beachCelebration.venueName;
  const churchTime = formatWeddingTimeDisplay(
    params.wedding.church_time,
    WEDDING_CONFIG.churchCeremony.timeDisplay
  );
  const receptionTime = formatWeddingTimeDisplay(
    params.wedding.reception_time,
    WEDDING_CONFIG.beachCelebration.timeDisplay
  );

  measureCtx.font = '500 21px "DM Sans", Arial, sans-serif';
  const churchVenueLines = wrapTextToLines(measureCtx, churchVenue, colW - 56);
  const receptionVenueLines = wrapTextToLines(measureCtx, receptionVenue, colW - 56);
  const maxVenueLines = Math.max(churchVenueLines.length, receptionVenueLines.length, 1);
  const venueLineHeight = 28;
  const eventCardH = Math.max(226, 126 + maxVenueLines * venueLineHeight + 66);

  const statsTop = cardTop + eventCardH + 34;
  const subCardTop = statsTop + 74;
  const subCardH = 250;
  const statsH = 74 + subCardH + 64;

  const footerY = statsTop + statsH + 50;
  const cardX = 56;
  const cardY = 56;
  const cardW = width - 112;
  const cardH = footerY + 56 - cardY;
  const height = cardY + cardH + 56;

  // Allocate high-DPI (2x = 2400px wide) canvas for crisp PNG & PDF exports
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Unable to initialize high-resolution canvas context.');
  }
  ctx.setTransform(scale, 0, 0, scale, 0, 0);

  // Background deep themed outer frame
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, theme.primary);
  bgGrad.addColorStop(0.5, theme.primaryMid);
  bgGrad.addColorStop(1, theme.primaryDeep);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Subtle radial golden light behind top crest
  const glowGrad = ctx.createRadialGradient(width / 2, 220, 30, width / 2, 220, 480);
  glowGrad.addColorStop(0, 'rgba(230, 206, 140, 0.22)');
  glowGrad.addColorStop(1, `rgba(${theme.shadowRgb}, 0)`);
  ctx.fillStyle = glowGrad;
  ctx.fillRect(0, 0, width, height);

  // Inner Ivory Keepsake Card
  const ivoryGrad = ctx.createLinearGradient(cardX, cardY, cardX, cardY + cardH);
  ivoryGrad.addColorStop(0, theme.ivorySoft);
  ivoryGrad.addColorStop(0.5, theme.ivory);
  ivoryGrad.addColorStop(1, theme.parchment);
  drawRoundedRectPath(ctx, cardX, cardY, cardW, cardH, 28);
  ctx.fillStyle = ivoryGrad;
  ctx.fill();

  // Double gold filigree border
  drawRoundedRectPath(ctx, cardX + 16, cardY + 16, cardW - 32, cardH - 32, 20);
  ctx.strokeStyle = theme.gold;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  drawRoundedRectPath(ctx, cardX + 28, cardY + 28, cardW - 56, cardH - 56, 14);
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.strokeStyle = theme.gold;
  ctx.lineWidth = 1.25;
  ctx.stroke();
  ctx.restore();

  // Corner gold botanical diamonds
  const cornerMarks = [
    [cardX + 46, cardY + 46],
    [cardX + cardW - 46, cardY + 46],
    [cardX + 46, cardY + cardH - 46],
    [cardX + cardW - 46, cardY + cardH - 46],
  ];
  ctx.fillStyle = theme.gold;
  for (const [cx, cy] of cornerMarks) {
    ctx.beginPath();
    ctx.moveTo(cx, cy - 10);
    ctx.lineTo(cx + 10, cy);
    ctx.lineTo(cx, cy + 10);
    ctx.lineTo(cx - 10, cy);
    ctx.closePath();
    ctx.fill();
  }

  // Top Header Kicker
  ctx.textAlign = 'center';
  ctx.fillStyle = theme.goldDark;
  ctx.font = '600 22px "Cinzel", Georgia, serif';
  ctx.fillText('OFFICIAL WEDDING CONFIRMATION PASS', width / 2, 144);

  // Couple Names in Royal Script
  const coupleDisplay = `${params.wedding.groom_name} & ${params.wedding.bride_name}`;
  ctx.fillStyle = theme.headingInk;
  ctx.font = '400 84px "Great Vibes", "Cormorant Garamond", Georgia, serif';
  ctx.fillText(coupleDisplay, width / 2, 232);

  // Thin ornamental gold divider
  ctx.strokeStyle = theme.gold;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(width / 2 - 190, 262);
  ctx.lineTo(width / 2 - 24, 262);
  ctx.moveTo(width / 2 + 24, 262);
  ctx.lineTo(width / 2 + 190, 262);
  ctx.stroke();

  ctx.fillStyle = theme.gold;
  ctx.beginPath();
  ctx.moveTo(width / 2, 252);
  ctx.lineTo(width / 2 + 10, 262);
  ctx.lineTo(width / 2, 272);
  ctx.lineTo(width / 2 - 10, 262);
  ctx.closePath();
  ctx.fill();

  // Couple Portrait Arch Frame
  const { image: portraitImg, revoke: revokePortraitUrl } = await resolveSafeCanvasPortrait(
    params.portraitSrc
  );
  const frameW = 290;
  const frameH = 340;
  const frameX = width / 2 - frameW / 2;
  const frameY = 296;
  const archR = frameW / 2;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(frameX, frameY + frameH - 18);
  ctx.lineTo(frameX, frameY + archR);
  ctx.arc(width / 2, frameY + archR, archR, Math.PI, 0, false);
  ctx.lineTo(frameX + frameW, frameY + frameH - 18);
  ctx.quadraticCurveTo(frameX + frameW, frameY + frameH, frameX + frameW - 18, frameY + frameH);
  ctx.lineTo(frameX + 18, frameY + frameH);
  ctx.quadraticCurveTo(frameX, frameY + frameH, frameX, frameY + frameH - 18);
  ctx.closePath();
  ctx.clip();

  try {
    if (portraitImg) {
      const imgRatio = portraitImg.width / portraitImg.height;
      const boxRatio = frameW / frameH;
      let drawW = frameW;
      let drawH = frameH;
      let drawX = frameX;
      let drawY = frameY;

      if (imgRatio > boxRatio) {
        drawH = frameH;
        drawW = frameH * imgRatio;
        drawX = frameX - (drawW - frameW) / 2;
      } else {
        drawW = frameW;
        drawH = frameW / imgRatio;
        drawY = frameY - (drawH - frameH) * 0.18;
      }
      ctx.drawImage(portraitImg, drawX, drawY, drawW, drawH);
    } else {
      ctx.fillStyle = theme.primary;
      ctx.fillRect(frameX, frameY, frameW, frameH);
    }
  } finally {
    revokePortraitUrl();
  }
  ctx.restore();

  // Gold arch frame border around portrait
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(frameX, frameY + frameH - 18);
  ctx.lineTo(frameX, frameY + archR);
  ctx.arc(width / 2, frameY + archR, archR, Math.PI, 0, false);
  ctx.lineTo(frameX + frameW, frameY + frameH - 18);
  ctx.quadraticCurveTo(frameX + frameW, frameY + frameH, frameX + frameW - 18, frameY + frameH);
  ctx.lineTo(frameX + 18, frameY + frameH);
  ctx.quadraticCurveTo(frameX, frameY + frameH, frameX, frameY + frameH - 18);
  ctx.closePath();
  ctx.strokeStyle = theme.gold;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.restore();

  // Guest / Family Name Plaque (Dynamically Sized for Any Name Length)
  drawRoundedRectPath(ctx, plaqueX, plaqueY, plaqueW, plaqueH, 18);
  const plaqueGrad = ctx.createLinearGradient(plaqueX, plaqueY, plaqueX + plaqueW, plaqueY + plaqueH);
  plaqueGrad.addColorStop(0, theme.primary);
  plaqueGrad.addColorStop(1, theme.primaryDeep);
  ctx.fillStyle = plaqueGrad;
  ctx.fill();
  ctx.strokeStyle = theme.gold;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = theme.goldLight;
  ctx.font = '600 18px "Cinzel", Georgia, serif';
  ctx.fillText('WITH JOY WE WELCOME', width / 2, plaqueY + 42);

  ctx.fillStyle = theme.onPrimaryText;
  ctx.font = `600 ${guestLayout.fontSize}px "Cormorant Garamond", Georgia, serif`;
  const firstNameLineY = plaqueY + 68 + Math.round(guestLayout.fontSize * 0.72);
  guestLayout.lines.forEach((line, idx) => {
    ctx.fillText(line, width / 2, firstNameLineY + idx * guestLayout.lineHeight);
  });

  // Wedding Date Strip
  ctx.fillStyle = theme.headingInk;
  ctx.font = '600 28px "Cinzel", Georgia, serif';
  ctx.fillText(WEDDING_CONFIG.shortDateLabel.toUpperCase(), width / 2, dateY);

  // Two Event Cards (Church Ceremony & Reception)
  const drawEventCard = (
    x: number,
    kicker: string,
    title: string,
    venueLines: string[],
    time: string
  ) => {
    drawRoundedRectPath(ctx, x, cardTop, colW, eventCardH, 16);
    ctx.fillStyle = theme.ivorySoft;
    ctx.fill();
    ctx.strokeStyle = theme.borderSubtle;
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = theme.goldDark;
    ctx.font = '600 17px "Cinzel", Georgia, serif';
    ctx.fillText(kicker, x + colW / 2, cardTop + 42);

    ctx.fillStyle = theme.headingInk;
    ctx.font = '600 31px "Cormorant Garamond", Georgia, serif';
    ctx.fillText(title, x + colW / 2, cardTop + 82);

    ctx.fillStyle = theme.bodyInk;
    ctx.font = '500 21px "DM Sans", Arial, sans-serif';
    venueLines.forEach((line, idx) => {
      ctx.fillText(line, x + colW / 2, cardTop + 124 + idx * venueLineHeight);
    });

    ctx.fillStyle = theme.headingInk;
    ctx.font = '700 22px "DM Sans", Arial, sans-serif';
    ctx.fillText(time, x + colW / 2, cardTop + eventCardH - 32);
  };

  drawEventCard(leftColX, 'CHURCH CEREMONY', 'Sacred Vows', churchVenueLines, churchTime);
  drawEventCard(
    rightColX,
    'WEDDING RECEPTION',
    'Coastal Celebration',
    receptionVenueLines,
    receptionTime
  );

  // Confirmed Attendance Breakdown Box (Separate Lines per Category)
  drawRoundedRectPath(ctx, 110, statsTop, width - 220, statsH, 18);
  ctx.fillStyle = theme.ivory;
  ctx.fill();
  ctx.strokeStyle = theme.gold;
  ctx.lineWidth = 1.8;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = theme.headingInk;
  ctx.font = '600 22px "Cinzel", Georgia, serif';
  ctx.fillText('CONFIRMED GUEST ATTENDANCE', width / 2, statsTop + 46);

  const churchTotal =
    params.rsvp.church_adults + params.rsvp.church_children + params.rsvp.church_babies;
  const receptionTotal =
    params.rsvp.reception_adults + params.rsvp.reception_children + params.rsvp.reception_babies;

  const subColW = 432;
  const leftSubX = 142;
  const rightSubX = 626;

  const drawAttendanceColumn = (
    subX: number,
    heading: string,
    total: number,
    adults: number,
    children: number,
    babies: number
  ) => {
    const centerX = subX + subColW / 2;

    drawRoundedRectPath(ctx, subX, subCardTop, subColW, subCardH, 14);
    ctx.fillStyle = theme.ivorySoft;
    ctx.fill();
    ctx.strokeStyle = theme.borderSubtle;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = theme.mutedInk;
    ctx.font = '600 17px "DM Sans", Arial, sans-serif';
    ctx.fillText(heading, centerX, subCardTop + 34);

    ctx.fillStyle = theme.headingInk;
    ctx.font = '700 46px "Cormorant Garamond", Georgia, serif';
    ctx.fillText(`${total} ${total === 1 ? 'Guest' : 'Guests'}`, centerX, subCardTop + 82);

    // Subtle horizontal separator above breakdown rows
    ctx.save();
    ctx.globalAlpha = 0.45;
    ctx.strokeStyle = theme.gold;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(subX + 44, subCardTop + 104);
    ctx.lineTo(subX + subColW - 44, subCardTop + 104);
    ctx.stroke();
    ctx.restore();

    const rows: Array<{ label: string; count: number; y: number }> = [
      { label: 'Adults (18+)', count: adults, y: subCardTop + 140 },
      { label: 'Children (5–17)', count: children, y: subCardTop + 176 },
      { label: 'Babies (<5)', count: babies, y: subCardTop + 212 },
    ];

    for (const row of rows) {
      ctx.textAlign = 'left';
      ctx.fillStyle = theme.mutedInk;
      ctx.font = '500 20px "DM Sans", Arial, sans-serif';
      ctx.fillText(row.label, subX + 48, row.y);

      ctx.textAlign = 'right';
      ctx.fillStyle = theme.headingInk;
      ctx.font = '700 21px "DM Sans", Arial, sans-serif';
      ctx.fillText(String(row.count), subX + subColW - 48, row.y);
    }
  };

  drawAttendanceColumn(
    leftSubX,
    'CHURCH CEREMONY',
    churchTotal,
    params.rsvp.church_adults,
    params.rsvp.church_children,
    params.rsvp.church_babies
  );

  // Center vertical divider inside attendance box
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.strokeStyle = theme.gold;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(width / 2, subCardTop + 14);
  ctx.lineTo(width / 2, subCardTop + subCardH - 14);
  ctx.stroke();
  ctx.restore();

  drawAttendanceColumn(
    rightSubX,
    'EVENING RECEPTION',
    receptionTotal,
    params.rsvp.reception_adults,
    params.rsvp.reception_children,
    params.rsvp.reception_babies
  );

  ctx.textAlign = 'center';
  ctx.fillStyle = theme.mutedInk;
  ctx.font = 'italic 22px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(
    'Please present this keepsake pass upon arrival. We look forward to celebrating with you!',
    width / 2,
    subCardTop + subCardH + 38
  );

  // Footer Monogram & Venue Stamp
  ctx.fillStyle = theme.goldDark;
  ctx.font = '600 20px "Cinzel", Georgia, serif';
  ctx.fillText('J & A  ·  GOTHURUTH & AZHIKODE BEACH, KERALA', width / 2, footerY);

  return canvas;
}

export function ConfirmationTicket({
  guestName,
  rsvp,
  wedding,
}: ConfirmationTicketProps) {
  const { theme } = useWeddingTheme();
  const [portraitSrc, setPortraitSrc] = useState<string>(() =>
    sanitizeImageUrl(wedding.couple_photo_url)
  );

  useEffect(() => {
    setPortraitSrc(sanitizeImageUrl(wedding.couple_photo_url));
  }, [wedding.couple_photo_url]);
  const [downloadingType, setDownloadingType] = useState<'png' | 'pdf' | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const churchTotal = rsvp.church_adults + rsvp.church_children + rsvp.church_babies;
  const receptionTotal =
    rsvp.reception_adults + rsvp.reception_children + rsvp.reception_babies;
  const coupleDisplay = `${wedding.groom_name} & ${wedding.bride_name}`;
  const churchTimeDisplay = formatWeddingTimeDisplay(
    wedding.church_time,
    WEDDING_CONFIG.churchCeremony.timeDisplay
  );
  const receptionTimeDisplay = formatWeddingTimeDisplay(
    wedding.reception_time,
    WEDDING_CONFIG.beachCelebration.timeDisplay
  );

  const handleDownloadPng = async () => {
    setDownloadingType('png');
    setDownloadError(null);
    try {
      const canvas = await renderConfirmationTicketCanvas({
        guestName,
        rsvp,
        wedding,
        portraitSrc,
        theme,
      });
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((b) => {
          if (b) resolve(b);
          else reject(new Error('Unable to generate PNG image.'));
        }, 'image/png');
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `Jackson-Ancy-Wedding-Pass-${slugifyFileName(guestName)}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err) {
      setDownloadError(err instanceof Error ? err.message : 'Unable to export PNG ticket.');
    } finally {
      setDownloadingType(null);
    }
  };

  const handleDownloadPdf = async () => {
    setDownloadingType('pdf');
    setDownloadError(null);
    try {
      const canvas = await renderConfirmationTicketCanvas({
        guestName,
        rsvp,
        wedding,
        portraitSrc,
        theme,
      });
      const dataUrl = canvas.toDataURL('image/png', 1.0);
      const pdfWidthMm = 148;
      const pdfHeightMm = Math.round((canvas.height / canvas.width) * pdfWidthMm * 10) / 10;

      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: [pdfWidthMm, pdfHeightMm],
      });
      doc.addImage(dataUrl, 'PNG', 0, 0, pdfWidthMm, pdfHeightMm, undefined, 'SLOW');
      doc.save(`Jackson-Ancy-Wedding-Pass-${slugifyFileName(guestName)}.pdf`);
    } catch (err) {
      setDownloadError(err instanceof Error ? err.message : 'Unable to export PDF ticket.');
    } finally {
      setDownloadingType(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Luxury Themed, Ivory & Gold Confirmation Pass */}
      <div
        className="relative rounded-2xl p-3 sm:p-5 border overflow-hidden"
        style={{
          backgroundImage: `linear-gradient(135deg, ${theme.primary}, ${theme.primaryMid}, ${theme.primaryDeep})`,
          boxShadow: `0 24px 50px -14px rgba(${theme.shadowRgb}, 0.42)`,
          borderColor: `${theme.gold}B3`,
        }}
      >
        <div
          className="relative rounded-xl border-2 px-4 py-6 sm:px-8 sm:py-8 overflow-hidden text-center"
          style={{
            backgroundImage: `linear-gradient(180deg, ${theme.ivorySoft}, ${theme.ivory}, ${theme.parchment})`,
            borderColor: `${theme.gold}CC`,
          }}
        >
          <BotanicalCornerGarland position="top-left" size="sm" uid="ticketCornerTL" />
          <BotanicalCornerGarland position="top-right" size="sm" uid="ticketCornerTR" />
          <BotanicalCornerGarland position="bottom-left" size="sm" uid="ticketCornerBL" />
          <BotanicalCornerGarland position="bottom-right" size="sm" uid="ticketCornerBR" />

          {/* Top Pass Status */}
          <div className="relative z-10 flex flex-col items-center">
            <span
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border font-ornament text-[10px] tracking-[0.18em] uppercase"
              style={{
                backgroundColor: theme.tintSoft,
                borderColor: `${theme.primary}40`,
                color: theme.headingInk,
              }}
            >
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Confirmed Wedding Keepsake Pass</span>
            </span>

            <h3
              className="mt-3 font-script text-4xl sm:text-5xl leading-tight"
              style={{ color: theme.headingInk }}
            >
              {coupleDisplay}
            </h3>

            <div className="mt-1.5 flex items-center justify-center gap-2 w-36">
              <span
                className="h-px flex-1"
                style={{ backgroundImage: `linear-gradient(90deg, transparent, ${theme.gold})` }}
              />
              <span className="font-ornament text-[10px] tracking-[0.2em]" style={{ color: theme.goldDark }}>
                J &amp; A
              </span>
              <span
                className="h-px flex-1"
                style={{ backgroundImage: `linear-gradient(270deg, transparent, ${theme.gold})` }}
              />
            </div>

            {/* Couple Portrait inside Arched Gold Frame (photo kept 100% unfiltered) */}
            <div
              className="mt-4 w-36 h-44 sm:w-44 sm:h-52 rounded-t-full rounded-b-xl border-[3px] overflow-hidden"
              style={{
                borderColor: theme.gold,
                backgroundColor: theme.primary,
                boxShadow: `0 12px 26px -8px rgba(${theme.shadowRgb}, 0.3)`,
              }}
            >
              <img
                src={portraitSrc}
                alt={`${coupleDisplay} wedding portrait`}
                referrerPolicy="no-referrer"
                onError={() => {
                  if (portraitSrc !== couplePortraitFallbackImg) {
                    setPortraitSrc(couplePortraitFallbackImg);
                  }
                }}
                className="w-full h-full object-cover object-top"
              />
            </div>

            {/* Guest / Family Plaque */}
            <div
              className="mt-5 w-full max-w-md rounded-xl emerald-plaque-surface border px-4 sm:px-6 py-4"
              style={{ borderColor: `${theme.gold}B3` }}
            >
              <p
                className="font-ornament text-[10px] tracking-[0.22em] uppercase"
                style={{ color: theme.goldLight }}
              >
                Reserved With Joy For
              </p>
              <p
                className={`mt-1.5 font-serif font-semibold leading-snug break-words [overflow-wrap:anywhere] ${
                  guestName.length > 36 ? 'text-xl sm:text-2xl' : 'text-2xl sm:text-3xl'
                }`}
                style={{ color: theme.onPrimaryText }}
              >
                {guestName}
              </p>
            </div>

            {/* Wedding Date */}
            <p
              className="mt-4 inline-flex items-center gap-2 font-ornament text-xs sm:text-sm font-semibold tracking-[0.18em] uppercase"
              style={{ color: theme.headingInk }}
            >
              <Calendar className="w-4 h-4" style={{ color: theme.gold }} aria-hidden="true" />
              <span>{WEDDING_CONFIG.shortDateLabel}</span>
            </p>

            {/* Ceremony & Reception Summary Cards */}
            <div className="mt-4 w-full grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
              <div
                className="rounded-xl border p-3.5 shadow-xs"
                style={{ backgroundColor: theme.ivorySoft, borderColor: theme.borderSubtle }}
              >
                <div className="flex items-center gap-2" style={{ color: theme.goldDark }}>
                  <Church className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="font-ornament text-[10px] font-semibold tracking-[0.16em] uppercase">
                    Church Ceremony
                  </span>
                </div>
                <p
                  className="mt-1.5 font-serif text-base font-semibold"
                  style={{ color: theme.headingInk }}
                >
                  {wedding.church_name || WEDDING_CONFIG.churchCeremony.venueName}
                </p>
                <p className="mt-0.5 text-xs font-medium" style={{ color: theme.headingInk }}>
                  {churchTimeDisplay}
                </p>
              </div>

              <div
                className="rounded-xl border p-3.5 shadow-xs"
                style={{ backgroundColor: theme.ivorySoft, borderColor: theme.borderSubtle }}
              >
                <div className="flex items-center gap-2" style={{ color: theme.goldDark }}>
                  <Utensils className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="font-ornament text-[10px] font-semibold tracking-[0.16em] uppercase">
                    Wedding Reception
                  </span>
                </div>
                <p
                  className="mt-1.5 font-serif text-base font-semibold"
                  style={{ color: theme.headingInk }}
                >
                  {wedding.reception_venue || WEDDING_CONFIG.beachCelebration.venueName}
                </p>
                <p className="mt-0.5 text-xs font-medium" style={{ color: theme.headingInk }}>
                  {receptionTimeDisplay}
                </p>
              </div>
            </div>

            {/* Confirmed Attendance Breakdown */}
            <div
              className="mt-3 w-full rounded-xl border p-4"
              style={{ backgroundColor: theme.ivory, borderColor: `${theme.gold}8C` }}
            >
              <p
                className="font-ornament text-[10px] font-semibold tracking-[0.18em] uppercase"
                style={{ color: theme.goldDark }}
              >
                Confirmed Attendance Counts
              </p>

              <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div
                  className="rounded-lg border p-3.5"
                  style={{ backgroundColor: theme.ivorySoft, borderColor: theme.borderSubtle }}
                >
                  <p className="text-[11px] uppercase tracking-wider" style={{ color: theme.mutedInk }}>
                    Church Ceremony
                  </p>
                  <p
                    className="font-serif text-2xl font-semibold mt-0.5"
                    style={{ color: theme.headingInk }}
                  >
                    {churchTotal} {churchTotal === 1 ? 'Guest' : 'Guests'}
                  </p>
                  <div
                    className="mt-2.5 pt-2.5 border-t space-y-1.5 text-xs"
                    style={{ borderColor: theme.borderSubtle, color: theme.mutedInk }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span>Adults (18+)</span>
                      <strong className="font-semibold tabular-nums" style={{ color: theme.headingInk }}>
                        {rsvp.church_adults}
                      </strong>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span>Children (5–17)</span>
                      <strong className="font-semibold tabular-nums" style={{ color: theme.headingInk }}>
                        {rsvp.church_children}
                      </strong>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span>Babies (&lt;5)</span>
                      <strong className="font-semibold tabular-nums" style={{ color: theme.headingInk }}>
                        {rsvp.church_babies}
                      </strong>
                    </div>
                  </div>
                </div>

                <div
                  className="rounded-lg border p-3.5"
                  style={{ backgroundColor: theme.ivorySoft, borderColor: theme.borderSubtle }}
                >
                  <p className="text-[11px] uppercase tracking-wider" style={{ color: theme.mutedInk }}>
                    Evening Reception
                  </p>
                  <p
                    className="font-serif text-2xl font-semibold mt-0.5"
                    style={{ color: theme.headingInk }}
                  >
                    {receptionTotal} {receptionTotal === 1 ? 'Guest' : 'Guests'}
                  </p>
                  <div
                    className="mt-2.5 pt-2.5 border-t space-y-1.5 text-xs"
                    style={{ borderColor: theme.borderSubtle, color: theme.mutedInk }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span>Adults (18+)</span>
                      <strong className="font-semibold tabular-nums" style={{ color: theme.headingInk }}>
                        {rsvp.reception_adults}
                      </strong>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span>Children (5–17)</span>
                      <strong className="font-semibold tabular-nums" style={{ color: theme.headingInk }}>
                        {rsvp.reception_children}
                      </strong>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span>Babies (&lt;5)</span>
                      <strong className="font-semibold tabular-nums" style={{ color: theme.headingInk }}>
                        {rsvp.reception_babies}
                      </strong>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <p className="mt-4 font-serif italic text-xs sm:text-sm" style={{ color: theme.mutedInk }}>
              We joyfully await celebrating this blessed day together.
            </p>
          </div>
        </div>
      </div>

      {downloadError && (
        <div
          role="alert"
          className="rounded-lg border border-[#B9382C]/35 bg-[#FDF3F2] px-3.5 py-2 text-xs text-[#8B241A]"
        >
          {downloadError}
        </div>
      )}

      {/* Download Pass Buttons */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => void handleDownloadPng()}
          disabled={downloadingType !== null}
          className="min-h-[46px] px-5 py-2.5 rounded-full emerald-pill-btn text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 transition-transform active:scale-[0.98]"
        >
          {downloadingType === 'png' ? (
            <Loader2 className="w-4 h-4 animate-spin" style={{ color: theme.goldLight }} aria-hidden="true" />
          ) : (
            <Download className="w-4 h-4" style={{ color: theme.goldLight }} aria-hidden="true" />
          )}
          <span>{downloadingType === 'png' ? 'Preparing PNG...' : 'Download Pass as PNG'}</span>
        </button>

        <button
          type="button"
          onClick={() => void handleDownloadPdf()}
          disabled={downloadingType !== null}
          className="min-h-[46px] px-5 py-2.5 rounded-full border text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 transition-opacity hover:opacity-90"
          style={{
            borderColor: theme.gold,
            backgroundColor: theme.ivorySoft,
            color: theme.headingInk,
          }}
        >
          {downloadingType === 'pdf' ? (
            <Loader2 className="w-4 h-4 animate-spin" style={{ color: theme.goldDark }} aria-hidden="true" />
          ) : (
            <FileText className="w-4 h-4" style={{ color: theme.goldDark }} aria-hidden="true" />
          )}
          <span>{downloadingType === 'pdf' ? 'Preparing PDF...' : 'Download Pass as PDF'}</span>
        </button>
      </div>
    </div>
  );
}
