// SPDX-License-Identifier: MPL-2.0
import { siteConfig } from '@/config';

function toDate(input: Date | string): Date | null {
  const date = typeof input === 'string' ? new Date(input) : input;
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * True for calendar dates written as `YYYY-MM-DD`.
 * Those are parsed as UTC midnight, so they must not be shifted by the site
 * timezone (which would move the date back one day in western timezones).
 */
export function isDateOnly(input: Date | string): boolean {
  if (typeof input === 'string') {
    return /^\d{4}-\d{2}-\d{2}$/.test(input.trim());
  }
  return (
    input.getUTCHours() === 0 &&
    input.getUTCMinutes() === 0 &&
    input.getUTCSeconds() === 0 &&
    input.getUTCMilliseconds() === 0
  );
}

function dateParts(date: Date): { year: string; month: string; day: string } {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    ...(siteConfig.timezone ? { timeZone: siteConfig.timezone } : {}),
  });
  const parts = formatter.formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? '';
  return { year: get('year'), month: get('month'), day: get('day') };
}

/** Format a post date as `YYYY/MM/DD` (or `YYYY-MM-DD` for date-only input). */
export function formatDate(input?: Date | string): string {
  if (!input) return '';
  if (typeof input === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input.trim())) {
    return input.trim().replaceAll('-', '/');
  }
  const date = toDate(input);
  if (!date) return '';
  if (isDateOnly(date)) return date.toISOString().slice(0, 10).replaceAll('-', '/');
  const { year, month, day } = dateParts(date);
  return `${year}/${month}/${day}`;
}

/** Format a date as `MM-DD`, used by the archive timeline. */
export function formatMonthDay(input?: Date | string): string {
  if (!input) return '';
  if (typeof input === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input.trim())) {
    return input.trim().slice(5);
  }
  const date = toDate(input);
  if (!date) return '';
  if (isDateOnly(date)) return date.toISOString().slice(5, 10);
  const { month, day } = dateParts(date);
  return `${month}-${day}`;
}

/** Return the calendar year used to group a post in the archive. */
export function getDateYear(input?: Date | string): number {
  if (!input) return 0;
  if (typeof input === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input.trim())) {
    return Number(input.trim().slice(0, 4));
  }
  const date = toDate(input);
  if (!date) return 0;
  if (isDateOnly(date)) return date.getUTCFullYear();
  return Number(dateParts(date).year);
}

/** ISO date for `<time datetime="...">`. */
export function toDateAttribute(input?: Date | string): string {
  if (!input) return '';
  if (typeof input === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input.trim())) {
    return input.trim();
  }
  const date = toDate(input);
  if (!date) return '';
  if (isDateOnly(date)) return date.toISOString().slice(0, 10);
  const { year, month, day } = dateParts(date);
  return `${year}-${month}-${day}`;
}
