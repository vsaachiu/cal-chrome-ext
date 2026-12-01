import { fetchEvents, eventStart, isAllDay, formatCountdown } from './lib.js';

async function updateBadge() {
  try {
    const now = new Date();
    const events = await fetchEvents(now, new Date(now.getTime() + 24 * 3600 * 1000));
    const next = events.find((e) => !isAllDay(e) && eventStart(e) > now);
    if (!next) {
      await chrome.action.setBadgeText({ text: '' });
      await chrome.action.setTitle({ title: 'No upcoming meetings' });
      return;
    }
    const ms = eventStart(next) - now;
    await chrome.action.setBadgeBackgroundColor({ color: ms <= 15 * 60000 ? '#d93025' : '#1a73e8' });
    await chrome.action.setBadgeText({ text: formatCountdown(ms) });
    await chrome.action.setTitle({ title: 'Next: ' + (next.summary || '(No title)') });
  } catch (e) {
    await chrome.action.setBadgeText({ text: '' });
  }
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.alarms.create('refresh', { periodInMinutes: 1 });
  updateBadge();
});
chrome.runtime.onStartup.addListener(() => {
  chrome.alarms.create('refresh', { periodInMinutes: 1 });
  updateBadge();
});
chrome.alarms.onAlarm.addListener((a) => { if (a.name === 'refresh') updateBadge(); });
chrome.storage.onChanged.addListener(updateBadge);
chrome.runtime.onMessage.addListener((m) => { if (m && m.type === 'refresh') updateBadge(); });
