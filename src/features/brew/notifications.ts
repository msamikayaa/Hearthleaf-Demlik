import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { nextReminderAt } from '@/features/reminder/reminder';
import { CHAIN_ROUND_MIN, chainPlan } from './chain';
import i18n from '@/lib/i18n';

const CHANNEL = 'brew';
const REMINDER_CHANNEL = 'reminder';
const REMINDER_ID = 'daily-reminder';
let coldId: string | null = null;
/**
 * 'Ready' notifications (one brew, or a whole chain plan) carry this prefix,
 * so they can be cancelled even after the app process was restarted.
 */
const READY_PREFIX = 'ready-';
let readySeq = 0;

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

async function schedule(
  title: string,
  body: string,
  seconds: number,
  identifier?: string,
): Promise<string | null> {
  try {
    if (!(await hasNotificationPermission())) return null;
    return await Notifications.scheduleNotificationAsync({
      ...(identifier ? { identifier } : {}),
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
  await schedule(
    i18n.t('brew.notif.readyTitle'),
    i18n.t('brew.notif.readyBody', { minutes }),
    secondsLeft,
    readyId(),
  );
}

function readyId(): string {
  readySeq += 1;
  return `${READY_PREFIX}${Date.now().toString(36)}-${readySeq}`;
}

/**
 * Plans every notification left in a chain up front (round ends and break
 * ends), so they arrive even if the app is never opened in between.
 */
export async function scheduleChain(firstRoundLeftSec: number, roundsLeftAfterThis: number) {
  await cancelReady();
  const plan = chainPlan(firstRoundLeftSec, roundsLeftAfterThis);
  for (const at of plan.readyAt) {
    await schedule(
      i18n.t('brew.notif.readyTitle'),
      i18n.t('brew.notif.readyBody', { minutes: CHAIN_ROUND_MIN }),
      at,
      readyId(),
    );
  }
  for (const at of plan.breakOverAt) {
    await schedule(
      i18n.t('notifExtra.breakOverTitle'),
      i18n.t('notifExtra.breakOverBody'),
      at,
      readyId(),
    );
  }
}

export async function cancelReady() {
  try {
    const pending = await Notifications.getAllScheduledNotificationsAsync();
    await Promise.all(
      pending
        .filter((n) => n.identifier.startsWith(READY_PREFIX))
        .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier).catch(() => {})),
    );
  } catch (e) {
    console.warn('Cancelling ready notifications failed', e);
  }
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
