/**
 * The complete list of analytics events. Properties must never contain personal
 * data (no names, emails, free text, room codes or precise timestamps).
 */
export type AnalyticsEvent =
  | { name: 'app_opened' }
  | { name: 'consent_decided'; props: { analytics: boolean; crash_reports: boolean } }
  | { name: 'session_started'; props: { planned_min: number } }
  | {
      name: 'session_result';
      props: { result: 'completed' | 'bitter' | 'cancelled'; minutes_bucket: string };
    }
  | { name: 'building_built'; props: { type: string } }
  | { name: 'lock_classification'; props: { result: 'locked' | 'app_switch' | 'unknown' } };

/** Buckets minutes so exact durations are not sent. */
export function minutesBucket(min: number): string {
  if (min < 15) return '<15';
  if (min < 30) return '15-29';
  if (min < 60) return '30-59';
  if (min < 120) return '60-119';
  return '120+';
}
