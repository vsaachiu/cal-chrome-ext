import { fetchEvents, startOfDay, addDays, eventStart, eventEnd, isAllDay, getMeetingLink, getToken } from './lib.js';

let day = startOfDay(new Date());
const $ = (id) => document.getElementById(id);
const fmt = (d) => d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

function msg(text) {
  $('list').textContent = '';
  const d = document.createElement('div');
  d.className = 'msg';
  d.textContent = text;
  $('list').append(d);
  return d;
}

function timeText(ev) {
  return isAllDay(ev) ? 'All day' : fmt(eventStart(ev)) + ' – ' + fmt(eventEnd(ev));
}

function openTab(url) {
  chrome.tabs.create({ url });
}

function showDetail(ev) {
  const el = $('detail');
  el.textContent = '';
  const back = document.createElement('button');
  back.className = 'btn secondary';
  back.textContent = '‹ Back';
  back.onclick = () => { el.hidden = true; $('list').hidden = false; };
  const h = document.createElement('h3');
  h.textContent = ev.summary || '(No title)';
  el.append(back, h);
  const add = (text) => {
    if (!text) return;
    const p = document.createElement('p');
    p.textContent = text;
    el.append(p);
  };
  add(timeText(ev));
  add(ev.calendarName && 'Calendar: ' + ev.calendarName);
  add(ev.location && 'Location: ' + ev.location);
  if (ev.attendees) add('Attendees: ' + ev.attendees.map((a) => a.displayName || a.email).join(', '));
  if (ev.description) {
    const tmp = new DOMParser().parseFromString(ev.description.replace(/<br\s*\/?>/gi, '\n'), 'text/html');
    add(tmp.body.textContent);
  }
  const link = getMeetingLink(ev);
  if (link) {
    const b = document.createElement('button');
    b.className = 'btn';
    b.textContent = /zoom/i.test(link) ? 'Join Zoom' : 'Join Google Meet';
    b.onclick = () => openTab(link);
    el.append(b);
  }
  if (ev.htmlLink) {
    const b = document.createElement('button');
    b.className = 'btn secondary';
    b.textContent = 'Open in Google Calendar';
    b.onclick = () => openTab(ev.htmlLink);
    el.append(b);
  }
  $('list').hidden = true;
  el.hidden = false;
}

async function load() {
  $('detail').hidden = true;
  $('list').hidden = false;
  $('title').textContent = day.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
  msg('Loading…');
  let events;
  try {
    events = await fetchEvents(day, addDays(day, 1));
  } catch (e) {
    const m = msg('Sign in to view your events. ');
    const b = document.createElement('button');
    b.className = 'btn';
    b.textContent = 'Sign in';
    b.onclick = async () => { await getToken(true); chrome.runtime.sendMessage({ type: 'refresh' }); load(); };
    m.append(b);
    return;
  }
  if (!events.length) return msg('No events.');
  $('list').textContent = '';
  const now = new Date();
  for (const ev of events) {
    const row = document.createElement('div');
    row.className = 'event' + (eventEnd(ev) <= now ? ' past' : '');
    const t = document.createElement('div');
    t.className = 'time';
    t.textContent = timeText(ev);
    const s = document.createElement('div');
    s.textContent = ev.summary || '(No title)';
    row.append(t, s);
    row.onclick = () => showDetail(ev);
    $('list').append(row);
  }
}

$('prev').onclick = () => { day = addDays(day, -1); load(); };
$('next').onclick = () => { day = addDays(day, 1); load(); };
$('today').onclick = () => { day = startOfDay(new Date()); load(); };
$('settings').onclick = () => chrome.runtime.openOptionsPage();
load();
