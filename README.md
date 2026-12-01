# cal-chrome-ext
Chrome extension that is a calendar and connects with google calendar

## Setup
1. Create an OAuth client (type "Chrome extension", using your unpacked extension's ID) in Google Cloud with the Calendar API enabled, and put its client ID in `manifest.json` (`oauth2.client_id`).
2. Load the folder via `chrome://extensions` → Developer mode → Load unpacked.
3. Open the extension options to sign in and choose calendars.

Click the toolbar icon for the day view (‹ / › change day, click the date to return to today). Past events are shaded; click an event for details, a Join (Meet/Zoom) button and an Open in Google Calendar link. The icon badge shows time to the next meeting.
