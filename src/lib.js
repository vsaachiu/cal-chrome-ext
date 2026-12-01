export async function getToken(interactive = false) {
  const res = await chrome.identity.getAuthToken({ interactive });
  return typeof res === 'string' ? res : res && res.token;
}

async function api(path, params = {}, retry = true) {
  const token = await getToken(false);
  if (!token) throw new Error('Not signed in');
  const url = new URL('https://www.googleapis.com/calendar/v3' + path);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  const r = await fetch(url, { headers: { Authorization: 'Bearer ' + token } });
  if (r.status === 401 && retry) {
    await chrome.identity.removeCachedAuthToken({ token });
    return api(path, params, false);
  }
  if (!r.ok) throw new Error('Calendar API error ' + r.status);
  return r.json();
}

export async function listCalendars() {
  const data = await api('/users/me/calendarList');
  return data.items || [];
}

export async function getSelectedIds() {
  const { selectedCalendarIds } = await chrome.storage.sync.get('selectedCalendarIds');
  return selectedCalendarIds || ['primary'];
}

export function startOfDay(d) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function addDays(d, n) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
}

export function eventStart(ev) {
  return new Date(ev.start.dateTime || ev.start.date + 'T00:00:00');
}

export function eventEnd(ev) {
  return new Date(ev.end.dateTime || ev.end.date + 'T00:00:00');
}

export function isAllDay(ev) {
  return !ev.start.dateTime;
}

export async function fetchEvents(from, to) {
  const ids = await getSelectedIds();
  const results = await Promise.all(ids.map(async (id) => {
    try {
      const data = await api('/calendars/' + encodeURIComponent(id) + '/events', {
        timeMin: from.toISOString(),
        timeMax: to.toISOString(),
        singleEvents: 'true',
        orderBy: 'startTime',
        maxResults: '250'
      });
      return (data.items || []).map((e) => ({ ...e, calendarId: id, calendarName: data.summary }));
    } catch (e) {
      if (ids.length === 1) throw e;
      return [];
    }
  }));
  return results.flat()
    .filter((e) => e.status !== 'cancelled' && e.start && e.end)
    .filter((e) => !(e.attendees || []).some((a) => a.self && a.responseStatus === 'declined'))
    .sort((a, b) => eventStart(a) - eventStart(b));
}

export function getMeetingLink(ev) {
  const entry = ((ev.conferenceData && ev.conferenceData.entryPoints) || []).find((p) => p.entryPointType === 'video');
  if (entry) return entry.uri;
  if (ev.hangoutLink) return ev.hangoutLink;
  const text = [ev.location, ev.description].filter(Boolean).join(' ');
  const m = text.match(/https:\/\/(?:[\w-]+\.)?(?:zoom\.us|zoomgov\.com)\/[^\s"'<>)]+/i) ||
    text.match(/https:\/\/meet\.google\.com\/[^\s"'<>)]+/i);
  return m ? m[0] : null;
}

export function formatCountdown(ms) {
  const mins = Math.max(0, Math.ceil(ms / 60000));
  if (mins < 60) return mins + 'm';
  return Math.floor(mins / 60) + 'h';
}
