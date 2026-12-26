// Günlük tekrar hatırlatması (yalnızca telefonda, internet gerekmez)
import * as Notifications from 'expo-notifications';
import { day, isDue } from './srs';

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

export async function askPermission() {
  await Notifications.setNotificationChannelAsync('tekrar', { name: 'Kelime tekrarı', importance: Notifications.AndroidImportance.DEFAULT });
  const now = await Notifications.getPermissionsAsync();
  return now.granted || (await Notifications.requestPermissionsAsync()).granted;
}

// Önümüzdeki 14 günün her biri için, o gün bekleyecek kart sayısıyla bildirim kurar
export async function schedule(remind, saved) {
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!remind?.on) return;
  for (let i = 0; i < 14; i++) {
    const date = new Date();
    date.setDate(date.getDate() + i);
    date.setHours(remind.hour, remind.minute || 0, 0, 0);
    const due = saved.filter((c) => isDue(c, day(i))).length;
    if (!due || date <= new Date()) continue;
    await Notifications.scheduleNotificationAsync({
      content: { title: 'Kelime Okur', body: `Bugün ${due} kartın var.` },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId: 'tekrar' },
    });
  }
}
