import D, { svc, therapist } from './catalog.js';
import { at } from './format.js';

export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function buzz() {
  if (navigator.vibrate) navigator.vibrate(10);
}

/** Download an .ics file with a 2-hour reminder. */
export function downloadIcs(b) {
  const s = svc(b.serviceId);
  const f = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const ics = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Kriya//Booking//EN', 'BEGIN:VEVENT',
    `UID:${b.id}@kriya`, `DTSTAMP:${f(new Date())}`,
    `DTSTART:${f(at(b.date, b.min))}`, `DTEND:${f(at(b.date, b.min + b.duration))}`,
    `SUMMARY:${s.name} at ${D.spa.name}`,
    `LOCATION:${D.spa.address}\\, ${D.spa.city}`,
    `DESCRIPTION:With ${therapist(b.therapistId).name}. Arrive 15 minutes early to settle in.`,
    'BEGIN:VALARM', 'TRIGGER:-PT2H', 'ACTION:DISPLAY', 'DESCRIPTION:Your ritual starts soon', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
  a.download = `kriya-${s.id}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through */
  }
  const t = document.createElement('textarea');
  t.value = text;
  document.body.appendChild(t);
  t.select();
  try {
    document.execCommand('copy');
  } catch {
    /* ignore */
  }
  t.remove();
  return true;
}
