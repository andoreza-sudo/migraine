// Hands the phone a calendar file with two daily alerts. It only ever sees two clock times and today's date. Nothing is stored.
const T = /^([01]\d|2[0-3]):[0-5]\d$/;
function build(am, pm, day, url) {
  const ev = (id, t, s) => ['BEGIN:VEVENT', `UID:mj-${id}@migraine-journal`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART:${day}T${t.replace(':', '')}00`, 'DURATION:PT5M', 'RRULE:FREQ=DAILY', 'TRANSP:TRANSPARENT', 'SUMMARY:' + s, 'DESCRIPTION:Tap to check in: ' + url, 'URL:' + url, 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + s, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT'];
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'METHOD:PUBLISH', 'PRODID:-//Migraine journal//EN', ...ev('am', am, 'Morning journal: how did you sleep?'), ...ev('pm', pm, 'Night journal: how was today?'), 'END:VCALENDAR', ''].join('\r\n');
}
module.exports = (req, res) => {
  const q = new URL(req.url, 'https://x').searchParams, am = q.get('am') || '', pm = q.get('pm') || '', day = q.get('d') || '';
  if (!T.test(am) || !T.test(pm) || !/^20\d\d(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])$/.test(day)) { res.statusCode = 400; return res.end('Pick two times first.'); }
  res.setHeader('content-type', 'text/calendar; charset=utf-8'); res.setHeader('content-disposition', 'inline; filename="journal-reminders.ics"'); res.setHeader('cache-control', 'no-store');
  res.end(build(am, pm, day, 'https://migraine-journal-rho.vercel.app/'));
};
module.exports.build = build;
