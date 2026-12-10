import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { nextReminderAt } from '@/features/reminder/reminder';
import i18n from '@/lib/i18n';

const CHANNEL = 'brew';
const REMINDER_CHANNEL = 'reminder';
const REMINDER_ID = 'daily-reminder';
let coldId: string | null = null;
let readyId: string | null = null;

export async function setupNotificationChannel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL, {
    name: 'Brewing',
    // eslint-disable-next-line import/namespace -- re-exported via `export *`, verified by tsc
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 120, 80, 120],
  });
  await Notifications.setNotificationChannelAsync(REMINDER_CHANNEL, {
    name: 'Daily reminder',
    // eslint-disable-next-line import/namespace -- re-exported via `export *`, verified by tsc
    importance: Notifications.AndroidImportance.DEFAULT,
  });
}

/**
 * Keeps exactly one pending daily reminder in line with the setting and
 * today's brews. Call on launch, after a brew ends and when the setting changes.
 */
export async function syncReminder(hour: number | null, brewedToday: boolean, now = new Date()) {
  try {
    await Notifications.cancelScheduledNotificationAsync(REMINDER_ID).catch(() => {});
    if (hour === null || !(await hasNotificationPermission())) return;
    const at = nextReminderAt(now, hour, brewedToday);
    await Notifications.scheduleNotificationAsync({
      identifier: REMINDER_ID,
      content: { title: i18n.t('reminder.title'), body: i18n.t('reminder.body') },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: at,
        channelId: REMINDER_CHANNEL,
      },
    });
  } catch (e) {
    console.warn('Reminder scheduling failed', e);
  }
}

export async function cancelAllNotifications() {
  await Notifications.cancelAllScheduledNotificationsAsync().catch(() => {});
  coldId = null;
  readyId = null;
}

export async function hasNotificationPermission(): Promise<boolean> {
  const s = await Notifications.getPermissionsAsync();
  return s.granted;
}

export async function shouldAskNotificationPermission(): Promise<boolean> {
  const s = await Notifications.getPermissionsAsync();
  return !s.granted && s.canAskAgain;
}

export async function requestNotificationPermission(): Promise<boolean> {
  try {
    const s = await Notifications.requestPermissionsAsync();
    return s.granted;
  } catch (e) {
    console.warn('Notification permission request failed', e);
    return false;
  }
}

async function schedule(title: string, body: string, seconds: number): Promise<string | null> {
  try {
    if (!(await hasNotificationPermission())) return null;
    return await Notifications.scheduleNotificationAsync({
      content: { title, body },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: Math.max(1, Math.round(seconds)),
        channelId: CHANNEL,
      },
    });
  } catch (e) {
    console.warn('Notification scheduling failed', e);
    return null;
  }
}

export async function scheduleReady(secondsLeft: number, minutes: number) {
  await cancelReady();
  readyId = await schedule(
    i18n.t('brew.notif.readyTitle'),
    i18n.t('brew.notif.readyBody', { minutes }),
    secondsLeft,
  );
}

export async function cancelReady() {
  if (readyId) await Notifications.cancelScheduledNotificationAsync(readyId).catch(() => {});
  readyId = null;
}

export async function scheduleCold() {
  await cancelCold();
  coldId = await schedule(i18n.t('brew.notif.coldTitle'), i18n.t('brew.notif.coldBody'), 1);
}

export async function cancelCold() {
  if (coldId) {
    const id = coldId;
    coldId = null;
    await Notifications.cancelScheduledNotificationAsync(id).catch(() => {});
    await Notifications.dismissNotificationAsync(id).catch(() => {});
  }
}
