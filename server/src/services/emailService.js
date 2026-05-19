import nodemailer from 'nodemailer';

const ALL_DAYS = ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

// ── Build the EXACT same HTML as the frontend's buildPrintHTML ──────────────
function buildTimetableHTML(title, subtitle, entries, teachers, activities, groups, classrooms) {
  const usedDays  = [...new Set(entries.map(e => e.dayOfWeek))].sort((a, b) => a - b);
  const days      = usedDays.length > 0 ? usedDays : [2, 3, 4, 5, 6];
  const usedTimes = [...new Set(entries.map(e => e.startTime))].sort();
  const times     = usedTimes.length > 0 ? usedTimes : [];

  const dayHeaders = days.map(d => `<th>${ALL_DAYS[d] || `Day ${d}`}</th>`).join('');
  const rows = times.map(t => {
    const cells = days.map(d => {
      const evs = entries.filter(e => e.dayOfWeek === d && e.startTime === t);
      const cards = evs.map(e => {
        const act  = activities.find(x => x.id === e.activityId);
        const tch  = teachers.find(x => x.id === e.teacherId);
        const grp  = groups.find(x => x.id === e.groupId);
        const room = classrooms.find(x => x.id === e.classroomId);
        return `<div class="ev" style="border-left:3px solid ${act?.color || '#6366f1'}">
          <b>${act?.name || ''}</b>
          <div class="sub">${grp?.name || ''} &middot; ${tch?.name || ''}</div>
          <div class="sub">${e.startTime || ''}&ndash;${e.endTime || ''} &middot; ${room?.name || ''}</div>
        </div>`;
      }).join('');
      return `<td>${cards}</td>`;
    }).join('');
    return `<tr><td class="time">${t}</td>${cells}</tr>`;
  }).join('');

  const dateStr = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

  return `<!DOCTYPE html>
<html lang="en"><head>
<meta charset="UTF-8">
<title>${title}</title>
<style>
  @page { size: A4 landscape; margin: 12mm; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: Arial, Helvetica, sans-serif; font-size: 9pt; color: #111; background: #fff; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  h1 { font-size: 13pt; margin-bottom: 2pt; }
  .subtitle { font-size: 9pt; color: #555; margin-bottom: 2pt; }
  .meta { font-size: 8pt; color: #666; margin-bottom: 8pt; }
  table { width: 100%; border-collapse: collapse; table-layout: fixed; }
  th { background: #f0f0f0; border: 1px solid #ccc; padding: 5pt 4pt; font-size: 8pt; font-weight: 700; text-align: center; }
  td { border: 1px solid #ddd; padding: 3pt 4pt; vertical-align: top; }
  td.time { width: 44pt; font-size: 7.5pt; color: #888; text-align: right; font-family: monospace; white-space: nowrap; }
  .ev { border-radius: 3pt; padding: 2pt 4pt; margin-bottom: 2pt; background: #f7f7ff; page-break-inside: avoid; }
  .ev b { font-size: 8pt; display: block; }
  .sub { font-size: 7pt; color: #555; }
</style>
</head><body>
<h1>&#128197; ${title}</h1>
${subtitle ? `<div class="subtitle">${subtitle}</div>` : ''}
<div class="meta">Generated ${dateStr} &bull; ${entries.length} session${entries.length !== 1 ? 's' : ''}</div>
<table>
  <thead><tr><th style="width:44pt">Time</th>${dayHeaders}</tr></thead>
  <tbody>${rows || '<tr><td colspan="99" style="text-align:center;color:#999;padding:20pt">No sessions scheduled</td></tr>'}</tbody>
</table>
</body></html>`;
}

// ── Convert HTML to PDF buffer using puppeteer ──────────────────────────────
async function htmlToPdfBuffer(html) {
  const puppeteer = await import('puppeteer');
  const browser = await puppeteer.default.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
  });
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'networkidle0' });
    const pdfBuffer = await page.pdf({
      format: 'A4',
      landscape: true,
      margin: { top: '12mm', right: '12mm', bottom: '12mm', left: '12mm' },
      printBackground: true,
    });
    return Buffer.from(pdfBuffer);
  } finally {
    await browser.close();
  }
}

// ── Send emails ─────────────────────────────────────────────────────────────
export async function sendScheduleEmails({ settings, timetable, entries, teachers, activities, groups, classrooms, customMessage }) {
  const { smtpHost, smtpPort, smtpUser, smtpPass, senderEmail, senderName } = settings;

  const transporter = nodemailer.createTransport({
    host: smtpHost,
    port: Number(smtpPort) || 587,
    secure: Number(smtpPort) === 465,
    auth: { user: smtpUser, pass: smtpPass },
  });

  // Build full timetable PDF once (shared attachment for all emails)
  const fullHtml = buildTimetableHTML(
    timetable.name,
    'Full School Timetable',
    entries,
    teachers, activities, groups, classrooms
  );
  const fullPdfBuffer = await htmlToPdfBuffer(fullHtml);

  const sent = [];
  const skipped = [];

  for (const teacher of teachers) {
    // Only process teachers who have sessions in this timetable
    const teacherEntries = entries.filter(e => e.teacherId === teacher.id);
    if (teacherEntries.length === 0) continue;

    if (!teacher.email || !teacher.email.includes('@')) {
      skipped.push({ name: teacher.name, reason: 'No email address on file' });
      continue;
    }

    // Build this teacher's personal schedule PDF
    const personalHtml = buildTimetableHTML(
      `Schedule for ${teacher.name}`,
      `${timetable.name} — Personal Schedule`,
      teacherEntries,
      teachers, activities, groups, classrooms
    );
    const personalPdfBuffer = await htmlToPdfBuffer(personalHtml);

    const sessionCount = teacherEntries.length;
    const daysList = [...new Set(teacherEntries.map(e => ALL_DAYS[e.dayOfWeek]).filter(Boolean))].join(', ');

    const htmlBody = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #f8fafc; padding: 0; border-radius: 12px; overflow: hidden;">
        <div style="background: #0f172a; padding: 32px 36px; text-align: center;">
          <div style="color: #10b981; font-size: 28px; margin-bottom: 4px;">📅</div>
          <h1 style="color: #ffffff; font-size: 22px; margin: 0 0 6px;">${timetable.name}</h1>
          <p style="color: #94a3b8; font-size: 14px; margin: 0;">Schedule Notification</p>
        </div>
        <div style="padding: 28px 36px; background: #ffffff;">
          <p style="font-size: 16px; color: #1e293b; margin: 0 0 16px;">Dear <strong>${teacher.name}</strong>,</p>
          ${customMessage ? `<p style="font-size: 14px; color: #334155; line-height: 1.6; margin: 0 0 20px;">${customMessage.replace(/\n/g, '<br>')}</p>` : ''}
          <div style="background: #f1f5f9; border-radius: 10px; padding: 16px 20px; margin: 20px 0;">
            <div style="font-size: 13px; color: #64748b; margin-bottom: 4px;">Your sessions in this timetable</div>
            <div style="font-size: 20px; font-weight: bold; color: #0f172a;">${sessionCount} session${sessionCount !== 1 ? 's' : ''}</div>
            <div style="font-size: 12px; color: #64748b; margin-top: 4px;">Active days: ${daysList || 'N/A'}</div>
          </div>
          <p style="font-size: 13px; color: #64748b; margin: 0;">Two PDF attachments are included:<br>
            <strong style="color: #1e293b;">1. My_Schedule.pdf</strong> — your personal sessions only<br>
            <strong style="color: #1e293b;">2. Full_Timetable.pdf</strong> — the complete school schedule
          </p>
        </div>
        <div style="background: #f8fafc; padding: 16px 36px; text-align: center; border-top: 1px solid #e2e8f0;">
          <p style="font-size: 12px; color: #94a3b8; margin: 0;">Sent automatically from SchoolSync</p>
        </div>
      </div>
    `;

    try {
      await transporter.sendMail({
        from: `"${senderName || 'SchoolSync'}" <${senderEmail}>`,
        to: teacher.email,
        subject: `Your Schedule — ${timetable.name}`,
        html: htmlBody,
        attachments: [
          { filename: 'My_Schedule.pdf',    content: personalPdfBuffer, contentType: 'application/pdf' },
          { filename: 'Full_Timetable.pdf', content: fullPdfBuffer,     contentType: 'application/pdf' },
        ],
      });
      sent.push({ name: teacher.name, email: teacher.email });
    } catch (err) {
      skipped.push({ name: teacher.name, reason: `Send failed: ${err.message}` });
    }
  }

  return { sent, skipped };
}
