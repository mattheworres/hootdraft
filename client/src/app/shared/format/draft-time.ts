import { formatDate } from '@angular/common';
import { ordinal } from './ordinal';

/**
 * A time as "Tuesday, December 1st 2026, 12:05 am". The format is the one of the AngularJS client (moment's
 * "dddd, MMMM Do YYYY, h:mm a"). The time zone differs on purpose: this is the viewer's own, and AngularJS shows
 * UTC (W-51 of docs/flow-inventory.md).
 */
export function formatDraftTime(time: Date): string {
  const part = (format: string) => formatDate(time, format, 'en-US');
  const half = time.getHours() < 12 ? 'am' : 'pm';

  return `${part('EEEE, MMMM')} ${ordinal(time.getDate())} ${part('y, h:mm')} ${half}`;
}
