import nodemailer from 'nodemailer';

const ALL_DAYS = ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

// ── Build the EXACT same HTML as the frontend's buildPrintHTML ──────────────
function buildTimetableHTML(title, subtitle, entries, teachers, activities, groups, classrooms, pdfTheme = 'classic') {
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

  let styles = '';
  let icon = '📅';
  if (pdfTheme === 'modern') {
    icon = '🗓️';
    styles = `
      body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; font-size: 9pt; color: #1e293b; background: #f8fafc; padding: 15px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      h1 { font-size: 15pt; font-weight: 700; color: #0f172a; margin-bottom: 2pt; }
      .subtitle { font-size: 9.5pt; color: #475569; margin-bottom: 2pt; font-weight: 500; }
      .meta { font-size: 8pt; color: #64748b; margin-bottom: 12pt; border-bottom: 1px solid #e2e8f0; padding-bottom: 6px; }
      table { width: 100%; border-collapse: separate; border-spacing: 3px; table-layout: fixed; }
      th { background: #e2e8f0; color: #334155; border: none; border-radius: 4px; padding: 6pt 4pt; font-size: 8.5pt; font-weight: 600; text-align: center; }
      td { border: none; background: #ffffff; border-radius: 6px; padding: 4pt; vertical-align: top; box-shadow: 0 1px 2px rgba(0,0,0,0.02); }
      td.time { width: 44pt; font-size: 7.5pt; color: #64748b; background: transparent; text-align: right; font-family: monospace; white-space: nowrap; padding-right: 6px; font-weight: 600; box-shadow: none; }
      .ev { border-radius: 4pt; padding: 4pt 6pt; margin-bottom: 3pt; background: #f1f5f9; page-break-inside: avoid; }
      .ev b { font-size: 8pt; color: #0f172a; display: block; }
      .sub { font-size: 7.5pt; color: #475569; margin-top: 2px; }
    `;
  } else if (pdfTheme === 'warm-gold') {
    icon = '⚜️';
    styles = `
      body { font-family: Georgia, Garamond, serif; font-size: 9pt; color: #2d2221; background: #fdfbf7; padding: 15px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      h1 { font-size: 16pt; font-style: italic; font-weight: 700; color: #8a6409; margin-bottom: 3pt; border-bottom: 1.5px solid #f5ebd6; padding-bottom: 4px; }
      .subtitle { font-family: sans-serif; font-size: 9pt; text-transform: uppercase; letter-spacing: 1px; color: #b8860b; margin-bottom: 2pt; font-weight: 600; }
      .meta { font-family: sans-serif; font-size: 8pt; color: #b09e9c; margin-bottom: 12pt; }
      table { width: 100%; border-collapse: collapse; table-layout: fixed; }
      th { background: #faf7f2; border: 1.5px solid #f5ebd6; color: #8a6409; padding: 6pt 4pt; font-size: 8.5pt; font-weight: 700; text-align: center; }
      td { border: 1.5px solid #f5ebd6; background: #ffffff; padding: 4pt; vertical-align: top; }
      td.time { width: 44pt; font-family: sans-serif; font-size: 7.5pt; color: #b09e9c; background: #faf7f2; text-align: center; white-space: nowrap; font-weight: bold; }
      .ev { border-radius: 4pt; padding: 4pt 6pt; margin-bottom: 3pt; background: #faf8f5; border: 1px solid #f3e9d4; page-break-inside: avoid; }
      .ev b { font-family: Georgia, serif; font-size: 8pt; color: #2d2221; display: block; }
      .sub { font-family: sans-serif; font-size: 7pt; color: #5c4e4c; margin-top: 1px; }
    `;
  } else {
    // classic
    styles = `
      body { font-family: Arial, Helvetica, sans-serif; font-size: 9pt; color: #111; background: #fff; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      h1 { font-size: 13pt; margin-bottom: 2pt; color: #1e293b; }
      .subtitle { font-size: 9pt; color: #555; margin-bottom: 2pt; }
      .meta { font-size: 8pt; color: #666; margin-bottom: 8pt; }
      table { width: 100%; border-collapse: collapse; table-layout: fixed; }
      th { background: #f0f0f0; border: 1px solid #ccc; padding: 5pt 4pt; font-size: 8pt; font-weight: 700; text-align: center; }
      td { border: 1px solid #ddd; padding: 3pt 4pt; vertical-align: top; }
      td.time { width: 44pt; font-size: 7.5pt; color: #888; text-align: right; font-family: monospace; white-space: nowrap; }
      .ev { border-radius: 3pt; padding: 2pt 4pt; margin-bottom: 2pt; background: #f7f7ff; page-break-inside: avoid; }
      .ev b { font-size: 8pt; display: block; }
      .sub { font-size: 7pt; color: #555; }
    `;
  }

  return `<!DOCTYPE html>
<html lang="en"><head>
<meta charset="UTF-8">
<title>${title}</title>
<style>
  @page { size: A4 landscape; margin: 12mm; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  ${styles}
</style>
</head><body>
<h1>${icon} ${title}</h1>
${subtitle ? `<div class="subtitle">${subtitle}</div>` : ''}
<div class="meta">Generated ${dateStr} &bull; ${entries.length} session${entries.length !== 1 ? 's' : ''}</div>
<table>
  <thead><tr><th style="width:44pt">Time</th>${dayHeaders}</tr></thead>
  <tbody>${rows || '<tr><td colspan="99" style="text-align:center;color:#999;padding:20pt">No sessions scheduled</td></tr>'}</tbody>
</table>
</body></html>`;
}

// ── Convert HTML to PDF buffer using puppeteer ──────────────────────────────
async function htmlToPdfBuffer(html, landscape = true) {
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
      landscape: landscape,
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

// ── Email Wrapper Themes ──────────────────────────────────────────────────────
function getGlassyDarkHTML(title, teacherName, customMsg, statsHtml, footerText) {
  return `
    <div style="background: #0b1120; padding: 40px 20px; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; color: #f8fafc;">
      <div style="max-width: 600px; margin: 0 auto; background: rgba(22, 30, 49, 0.95); border: 1px solid rgba(59, 130, 246, 0.2); border-radius: 16px; overflow: hidden; box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5);">
        <div style="background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%); padding: 36px; text-align: center; border-bottom: 1px solid rgba(59, 130, 246, 0.2);">
          <div style="color: #60a5fa; font-size: 32px; margin-bottom: 8px;">🎓</div>
          <h1 style="color: #ffffff; font-size: 24px; margin: 0 0 4px; font-weight: 700; letter-spacing: -0.5px;">Elite Academia</h1>
          <p style="color: #94a3b8; font-size: 14px; margin: 0; font-weight: 500;">${title}</p>
        </div>
        <div style="padding: 36px;">
          <p style="font-size: 16px; color: #f1f5f9; margin: 0 0 16px;">Dear <strong>${teacherName}</strong>,</p>
          ${customMsg ? `<p style="font-size: 14px; color: #cbd5e1; line-height: 1.6; margin: 0 0 24px;">${customMsg}</p>` : ''}
          ${statsHtml}
        </div>
        <div style="background: rgba(15, 23, 42, 0.6); padding: 20px 36px; text-align: center; border-top: 1px solid rgba(59, 130, 246, 0.1);">
          <p style="font-size: 12px; color: #64748b; margin: 0;">${footerText}</p>
        </div>
      </div>
    </div>
  `;
}

function getMinimalistLightHTML(title, teacherName, customMsg, statsHtml, footerText) {
  return `
    <div style="background: #f8fafc; padding: 40px 20px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #334155;">
      <div style="max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05), 0 2px 4px -1px rgba(0,0,0,0.03);">
        <div style="background: #ffffff; padding: 36px 36px 20px 36px; border-bottom: 2px solid #f1f5f9;">
          <div style="color: #4f46e5; font-size: 28px; margin-bottom: 8px;">🎓</div>
          <h1 style="color: #0f172a; font-size: 22px; margin: 0 0 4px; font-weight: 700;">Elite Academia</h1>
          <p style="color: #64748b; font-size: 13px; margin: 0;">${title}</p>
        </div>
        <div style="padding: 36px;">
          <p style="font-size: 15px; color: #1e293b; margin: 0 0 16px;">Dear <strong>${teacherName}</strong>,</p>
          ${customMsg ? `<p style="font-size: 14px; color: #475569; line-height: 1.6; margin: 0 0 24px;">${customMsg}</p>` : ''}
          ${statsHtml}
        </div>
        <div style="background: #f8fafc; padding: 20px 36px; text-align: center; border-top: 1px solid #e2e8f0;">
          <p style="font-size: 11px; color: #94a3b8; margin: 0;">${footerText}</p>
        </div>
      </div>
    </div>
  `;
}

function getWarmGoldHTML(title, teacherName, customMsg, statsHtml, footerText) {
  return `
    <div style="background: #fdfbf7; padding: 40px 20px; font-family: Georgia, serif; color: #4a3e3d;">
      <div style="max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #f5ebd6; border-radius: 12px; overflow: hidden; box-shadow: 0 8px 24px rgba(184, 134, 11, 0.06);">
        <div style="background: linear-gradient(135deg, #b8860b 0%, #8a6409 100%); padding: 36px; text-align: center;">
          <div style="color: #ffffff; font-size: 32px; margin-bottom: 8px;">🎓</div>
          <h1 style="color: #ffffff; font-size: 24px; margin: 0 0 4px; font-family: Georgia, serif; font-style: italic;">Elite Academia</h1>
          <p style="color: #f7e7c4; font-size: 13px; margin: 0; font-family: sans-serif; text-transform: uppercase; letter-spacing: 1px;">${title}</p>
        </div>
        <div style="padding: 36px; font-family: sans-serif;">
          <p style="font-size: 15px; color: #2d2221; margin: 0 0 16px;">Dear <strong>${teacherName}</strong>,</p>
          ${customMsg ? `<p style="font-size: 14px; color: #5c4e4c; line-height: 1.6; margin: 0 0 24px;">${customMsg}</p>` : ''}
          ${statsHtml}
        </div>
        <div style="background: #faf7f2; padding: 20px 36px; text-align: center; border-top: 1px solid #f5ebd6;">
          <p style="font-size: 11px; color: #b09e9c; margin: 0;">${footerText}</p>
        </div>
      </div>
    </div>
  `;
}

// ── Teacher Work Report HTML Builder ──────────────────────────────────────────
function buildTeacherReportHTML(title, subtitle, teacher, entries, activities, groups, classrooms, pdfTheme = 'classic') {
  const sortedSessions = [...entries].sort((a, b) =>
    a.dayOfWeek - b.dayOfWeek || a.startTime.localeCompare(b.startTime)
  );

  const totalMinutes = entries.reduce((sum, s) => {
    if (!s.startTime || !s.endTime) return sum;
    const [sh, sm] = s.startTime.split(':').map(Number);
    const [eh, em] = s.endTime.split(':').map(Number);
    return sum + (eh * 60 + em) - (sh * 60 + sm);
  }, 0);

  const minutesToHM = (total) => {
    const h = Math.floor(total / 60);
    const m = total % 60;
    return h > 0 ? (m > 0 ? `${h}h ${m}m` : `${h}h`) : `${m}m`;
  };

  const sessionRows = sortedSessions.map(s => {
    const act  = activities.find(x => x.id === s.activityId) || (s.activityId.startsWith('main-') ? { name: 'Main Session', color: '#10b981' } : null);
    const grp  = groups.find(x => x.id === s.groupId);
    const room = classrooms.find(x => x.id === s.classroomId);
    return `<tr>
      <td>${ALL_DAYS[s.dayOfWeek] || ''}</td>
      <td>${s.startTime} – ${s.endTime}</td>
      <td>${act?.name || '—'}</td>
      <td>${grp?.name || '—'}</td>
      <td>${room?.name || '—'}</td>
    </tr>`;
  }).join('');

  const dateStr = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

  let styles = '';
  let reportIcon = '📋';
  if (pdfTheme === 'modern') {
    reportIcon = '📝';
    styles = `
      body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; font-size: 9.5pt; color: #1e293b; background: #f8fafc; padding: 10px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      .report-title { font-size: 18pt; font-weight: 700; color: #0f172a; margin-bottom: 4pt; }
      .report-meta { font-size: 8.5pt; color: #64748b; margin-bottom: 20pt; border-bottom: 1px solid #e2e8f0; padding-bottom: 10pt; }
      .teacher-block { margin-bottom: 18pt; page-break-inside: avoid; }
      .teacher-header { display: flex; justify-content: space-between; align-items: center; background: #ffffff; border: 1px solid #e2e8f0; border-left: 4px solid #3b82f6; padding: 10pt 12pt; border-radius: 8px; margin-bottom: 10px; box-shadow: 0 1px 3px rgba(0,0,0,0.02); }
      .teacher-name { font-size: 12pt; font-weight: 700; color: #0f172a; }
      .teacher-stats { font-size: 8.5pt; color: #64748b; float: right; font-weight: 500; }
      .clearfix { clear: both; }
      table { width: 100%; border-collapse: separate; border-spacing: 0 4px; margin-top: 10px; }
      th { background: #f1f5f9; color: #475569; padding: 6pt 10pt; font-size: 8pt; font-weight: 600; text-align: left; border: none; }
      th:first-child { border-top-left-radius: 6px; border-bottom-left-radius: 6px; }
      th:last-child { border-top-right-radius: 6px; border-bottom-right-radius: 6px; }
      td { background: #ffffff; border: none; padding: 8pt 10pt; font-size: 8.5pt; color: #334155; }
      td:first-child { border-top-left-radius: 6px; border-bottom-left-radius: 6px; }
      td:last-child { border-top-right-radius: 6px; border-bottom-right-radius: 6px; }
      tr { box-shadow: 0 1px 2px rgba(0,0,0,0.02); }
      .no-sessions { font-size: 8.5pt; color: #64748b; padding: 10pt; font-style: italic; text-align: center; background: #ffffff; border-radius: 8px; border: 1px dashed #cbd5e1; }
    `;
  } else if (pdfTheme === 'warm-gold') {
    reportIcon = '⚜️';
    styles = `
      body { font-family: Georgia, Garamond, serif; font-size: 9.5pt; color: #2d2221; background: #fdfbf7; padding: 10px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      .report-title { font-size: 18pt; font-weight: 700; color: #8a6409; margin-bottom: 4pt; font-style: italic; border-bottom: 2.5px solid #f5ebd6; padding-bottom: 6px; }
      .report-meta { font-family: sans-serif; font-size: 8pt; color: #b09e9c; margin-bottom: 20pt; text-transform: uppercase; letter-spacing: 0.5px; }
      .teacher-block { margin-bottom: 18pt; page-break-inside: avoid; }
      .teacher-header { display: flex; justify-content: space-between; align-items: center; background: #faf7f2; border: 1.5px solid #f5ebd6; border-left: 4px solid #b8860b; padding: 8pt 12pt; border-radius: 6px; margin-bottom: 8pt; }
      .teacher-name { font-size: 12pt; font-weight: 700; color: #8a6409; }
      .teacher-stats { font-family: sans-serif; font-size: 8.5pt; color: #b8860b; float: right; font-weight: 600; }
      .clearfix { clear: both; }
      table { width: 100%; border-collapse: collapse; margin-top: 10px; }
      th { background: #faf7f2; border: 1.5px solid #f5ebd6; color: #8a6409; padding: 6pt 10pt; font-size: 8.5pt; font-weight: 700; text-align: left; }
      td { border: 1px solid #f5ebd6; background: #ffffff; padding: 6pt 10pt; font-size: 8.5pt; color: #2d2221; }
      tr:nth-child(even) td { background: #faf8f5; }
      .no-sessions { font-family: sans-serif; font-size: 8.5pt; color: #b09e9c; padding: 8pt; font-style: italic; }
    `;
  } else {
    // classic
    styles = `
      body { font-family: Arial, Helvetica, sans-serif; font-size: 9pt; color: #111; background: #fff; }
      .report-title { font-size: 16pt; font-weight: 700; margin-bottom: 4pt; }
      .report-meta { font-size: 8pt; color: #666; margin-bottom: 18pt; border-bottom: 2px solid #ccc; padding-bottom: 8pt; }
      .teacher-block { margin-bottom: 18pt; page-break-inside: avoid; }
      .teacher-header { display: flex; justify-content: space-between; align-items: center; background: #f5f5f5; border-left: 4px solid #b8860b; padding: 6pt 10pt; border-radius: 3pt; margin-bottom: 5pt; }
      .teacher-name { font-size: 11pt; font-weight: 700; }
      .teacher-stats { font-size: 8pt; color: #555; float: right; }
      .clearfix { clear: both; }
      table { width: 100%; border-collapse: collapse; margin-top: 10px; }
      th { background: #eee; border: 1px solid #ccc; padding: 4pt 6pt; font-size: 8pt; font-weight: 700; text-align: left; }
      td { border: 1px solid #ddd; padding: 3.5pt 6pt; font-size: 8pt; }
      tr:nth-child(even) td { background: #fafafa; }
      .no-sessions { font-size: 8pt; color: #999; padding: 4pt 6pt; font-style: italic; }
    `;
  }

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>${title}</title>
<style>
  @page { size: A4 portrait; margin: 15mm; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  ${styles}
</style>
</head>
<body>
<div class="report-title">${reportIcon} ${title}</div>
<div class="report-meta">${subtitle} &bull; Generated: ${dateStr}</div>
<div class="teacher-block">
  <div class="teacher-header">
    <span class="teacher-name">${teacher.name}</span>
    <span class="teacher-stats">${entries.length} session${entries.length !== 1 ? 's' : ''} &bull; ${minutesToHM(totalMinutes)} total</span>
    <div class="clearfix"></div>
  </div>
  ${entries.length > 0 ? `
  <table>
    <thead><tr><th>Day</th><th>Time</th><th>Activity</th><th>Group</th><th>Room</th></tr></thead>
    <tbody>${sessionRows}</tbody>
  </table>` : '<p class="no-sessions">No sessions scheduled.</p>'}
</div>
</body>
</html>`;
}

// ── Combined Timetable HTML Builder ──────────────────────────────────────────
function buildCombinedTimetableHTML(mainTitle, pages, teachers, activities, groups, classrooms, pdfTheme = 'classic') {
  let styles = '';
  let icon = '📅';
  if (pdfTheme === 'modern') {
    icon = '🗓️';
    styles = `
      body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; font-size: 9pt; color: #1e293b; background: #f8fafc; padding: 15px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      h1 { font-size: 15pt; font-weight: 700; color: #0f172a; margin-bottom: 2pt; }
      .subtitle { font-size: 9.5pt; color: #475569; margin-bottom: 2pt; font-weight: 500; }
      .meta { font-size: 8pt; color: #64748b; margin-bottom: 12pt; border-bottom: 1px solid #e2e8f0; padding-bottom: 6px; }
      table { width: 100%; border-collapse: separate; border-spacing: 3px; table-layout: fixed; }
      th { background: #e2e8f0; color: #334155; border: none; border-radius: 4px; padding: 6pt 4pt; font-size: 8.5pt; font-weight: 600; text-align: center; }
      td { border: none; background: #ffffff; border-radius: 6px; padding: 4pt; vertical-align: top; box-shadow: 0 1px 2px rgba(0,0,0,0.02); }
      td.time { width: 44pt; font-size: 7.5pt; color: #64748b; background: transparent; text-align: right; font-family: monospace; white-space: nowrap; padding-right: 6px; font-weight: 600; box-shadow: none; }
      .ev { border-radius: 4pt; padding: 4pt 6pt; margin-bottom: 3pt; background: #f1f5f9; page-break-inside: avoid; }
      .ev b { font-size: 8pt; color: #0f172a; display: block; }
      .sub { font-size: 7.5pt; color: #475569; margin-top: 2px; }
    `;
  } else if (pdfTheme === 'warm-gold') {
    icon = '⚜️';
    styles = `
      body { font-family: Georgia, Garamond, serif; font-size: 9pt; color: #2d2221; background: #fdfbf7; padding: 15px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      h1 { font-size: 16pt; font-style: italic; font-weight: 700; color: #8a6409; margin-bottom: 3pt; border-bottom: 1.5px solid #f5ebd6; padding-bottom: 4px; }
      .subtitle { font-family: sans-serif; font-size: 9pt; text-transform: uppercase; letter-spacing: 1px; color: #b8860b; margin-bottom: 2pt; font-weight: 600; }
      .meta { font-family: sans-serif; font-size: 8pt; color: #b09e9c; margin-bottom: 12pt; }
      table { width: 100%; border-collapse: collapse; table-layout: fixed; }
      th { background: #faf7f2; border: 1.5px solid #f5ebd6; color: #8a6409; padding: 6pt 4pt; font-size: 8.5pt; font-weight: 700; text-align: center; }
      td { border: 1.5px solid #f5ebd6; background: #ffffff; padding: 4pt; vertical-align: top; }
      td.time { width: 44pt; font-family: sans-serif; font-size: 7.5pt; color: #b09e9c; background: #faf7f2; text-align: center; white-space: nowrap; font-weight: bold; }
      .ev { border-radius: 4pt; padding: 4pt 6pt; margin-bottom: 3pt; background: #faf8f5; border: 1px solid #f3e9d4; page-break-inside: avoid; }
      .ev b { font-family: Georgia, serif; font-size: 8pt; color: #2d2221; display: block; }
      .sub { font-family: sans-serif; font-size: 7pt; color: #5c4e4c; margin-top: 1px; }
    `;
  } else {
    // classic
    styles = `
      body { font-family: Arial, Helvetica, sans-serif; font-size: 9pt; color: #111; background: #fff; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      h1 { font-size: 13pt; margin-bottom: 2pt; color: #1e293b; }
      .subtitle { font-size: 9pt; color: #555; margin-bottom: 2pt; }
      .meta { font-size: 8pt; color: #666; margin-bottom: 8pt; }
      table { width: 100%; border-collapse: collapse; table-layout: fixed; }
      th { background: #f0f0f0; border: 1px solid #ccc; padding: 5pt 4pt; font-size: 8pt; font-weight: 700; text-align: center; }
      td { border: 1px solid #ddd; padding: 3pt 4pt; vertical-align: top; }
      td.time { width: 44pt; font-size: 7.5pt; color: #888; text-align: right; font-family: monospace; white-space: nowrap; }
      .ev { border-radius: 3pt; padding: 2pt 4pt; margin-bottom: 2pt; background: #f7f7ff; page-break-inside: avoid; }
      .ev b { font-size: 8pt; display: block; }
      .sub { font-size: 7pt; color: #555; }
    `;
  }

  const dateStr = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

  const pageBlocks = pages.map((page, index) => {
    const { pageTitle, pageSubtitle, entries } = page;
    const usedDays  = [...new Set(entries.map(e => e.dayOfWeek))].sort((a, b) => a - b);
    const days      = usedDays.length > 0 ? usedDays : [2, 3, 4, 5, 6];
    const usedTimes = [...new Set(entries.map(e => e.startTime))].sort();
    const times     = usedTimes.length > 0 ? usedTimes : [];

    const dayHeaders = days.map(d => `<th>${ALL_DAYS[d] || `Day ${d}`}</th>`).join('');
    const rows = times.map(t => {
      const cells = days.map(d => {
        const evs = entries.filter(e => e.dayOfWeek === d && e.startTime === t);
        const cards = evs.map(e => {
          const act  = activities.find(x => x.id === e.activityId) || (e.activityId?.startsWith('main-') ? { name: 'Main Session', color: '#10b981' } : null);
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

    const pageBreakStyle = index > 0 ? 'style="page-break-before: always; border-top: 1px dashed #e2e8f0; padding-top: 15px;"' : '';

    return `
      <div class="timetable-page-block" ${pageBreakStyle}>
        <h1>${icon} ${pageTitle}</h1>
        ${pageSubtitle ? `<div class="subtitle">${pageSubtitle}</div>` : ''}
        <div class="meta">Generated ${dateStr} &bull; ${entries.length} session${entries.length !== 1 ? 's' : ''}</div>
        <table>
          <thead><tr><th style="width:44pt">Time</th>${dayHeaders}</tr></thead>
          <tbody>${rows || '<tr><td colspan="99" style="text-align:center;color:#999;padding:20pt">No sessions scheduled</td></tr>'}</tbody>
        </table>
      </div>
    `;
  }).join('');

  return `<!DOCTYPE html>
<html lang="en"><head>
<meta charset="UTF-8">
<title>${mainTitle}</title>
<style>
  @page { size: A4 landscape; margin: 12mm; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  ${styles}
</style>
</head><body>
${pageBlocks}
</body></html>`;
}

// ── Combined Teacher Work Report HTML Builder ─────────────────────────────
function buildCombinedTeacherReportHTML(mainTitle, pages, activities, groups, classrooms, pdfTheme = 'classic') {
  let styles = '';
  let reportIcon = '📋';
  if (pdfTheme === 'modern') {
    reportIcon = '📝';
    styles = `
      body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; font-size: 9.5pt; color: #1e293b; background: #f8fafc; padding: 10px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      .report-title { font-size: 18pt; font-weight: 700; color: #0f172a; margin-bottom: 4pt; }
      .report-meta { font-size: 8.5pt; color: #64748b; margin-bottom: 20pt; border-bottom: 1px solid #e2e8f0; padding-bottom: 10pt; }
      .teacher-block { margin-bottom: 18pt; page-break-inside: avoid; }
      .teacher-header { display: flex; justify-content: space-between; align-items: center; background: #ffffff; border: 1px solid #e2e8f0; border-left: 4px solid #3b82f6; padding: 10pt 12pt; border-radius: 8px; margin-bottom: 10px; box-shadow: 0 1px 3px rgba(0,0,0,0.02); }
      .teacher-name { font-size: 12pt; font-weight: 700; color: #0f172a; }
      .teacher-stats { font-size: 8.5pt; color: #64748b; float: right; font-weight: 500; }
      .clearfix { clear: both; }
      table { width: 100%; border-collapse: separate; border-spacing: 0 4px; margin-top: 10px; }
      th { background: #f1f5f9; color: #475569; padding: 6pt 10pt; font-size: 8pt; font-weight: 600; text-align: left; border: none; }
      th:first-child { border-top-left-radius: 6px; border-bottom-left-radius: 6px; }
      th:last-child { border-top-right-radius: 6px; border-bottom-right-radius: 6px; }
      td { background: #ffffff; border: none; padding: 8pt 10pt; font-size: 8.5pt; color: #334155; }
      td:first-child { border-top-left-radius: 6px; border-bottom-left-radius: 6px; }
      td:last-child { border-top-right-radius: 6px; border-bottom-right-radius: 6px; }
      tr { box-shadow: 0 1px 2px rgba(0,0,0,0.02); }
      .no-sessions { font-size: 8.5pt; color: #64748b; padding: 10pt; font-style: italic; text-align: center; background: #ffffff; border-radius: 8px; border: 1px dashed #cbd5e1; }
    `;
  } else if (pdfTheme === 'warm-gold') {
    reportIcon = '⚜️';
    styles = `
      body { font-family: Georgia, Garamond, serif; font-size: 9.5pt; color: #2d2221; background: #fdfbf7; padding: 10px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      .report-title { font-size: 18pt; font-weight: 700; color: #8a6409; margin-bottom: 4pt; font-style: italic; border-bottom: 2.5px solid #f5ebd6; padding-bottom: 6px; }
      .report-meta { font-family: sans-serif; font-size: 8pt; color: #b09e9c; margin-bottom: 20pt; text-transform: uppercase; letter-spacing: 0.5px; }
      .teacher-block { margin-bottom: 18pt; page-break-inside: avoid; }
      .teacher-header { display: flex; justify-content: space-between; align-items: center; background: #faf7f2; border: 1.5px solid #f5ebd6; border-left: 4px solid #b8860b; padding: 8pt 12pt; border-radius: 6px; margin-bottom: 8pt; }
      .teacher-name { font-size: 12pt; font-weight: 700; color: #8a6409; }
      .teacher-stats { font-family: sans-serif; font-size: 8.5pt; color: #b8860b; float: right; font-weight: 600; }
      .clearfix { clear: both; }
      table { width: 100%; border-collapse: collapse; margin-top: 10px; }
      th { background: #faf7f2; border: 1.5px solid #f5ebd6; color: #8a6409; padding: 6pt 10pt; font-size: 8.5pt; font-weight: 700; text-align: left; }
      td { border: 1px solid #f5ebd6; background: #ffffff; padding: 6pt 10pt; font-size: 8.5pt; color: #2d2221; }
      tr:nth-child(even) td { background: #faf8f5; }
      .no-sessions { font-family: sans-serif; font-size: 8.5pt; color: #b09e9c; padding: 8pt; font-style: italic; }
    `;
  } else {
    // classic
    styles = `
      body { font-family: Arial, Helvetica, sans-serif; font-size: 9pt; color: #111; background: #fff; }
      .report-title { font-size: 16pt; font-weight: 700; margin-bottom: 4pt; }
      .report-meta { font-size: 8pt; color: #666; margin-bottom: 18pt; border-bottom: 2px solid #ccc; padding-bottom: 8pt; }
      .teacher-block { margin-bottom: 18pt; page-break-inside: avoid; }
      .teacher-header { display: flex; justify-content: space-between; align-items: center; background: #f5f5f5; border-left: 4px solid #b8860b; padding: 6pt 10pt; border-radius: 3pt; margin-bottom: 5pt; }
      .teacher-name { font-size: 11pt; font-weight: 700; }
      .teacher-stats { font-size: 8pt; color: #555; float: right; }
      .clearfix { clear: both; }
      table { width: 100%; border-collapse: collapse; margin-top: 10px; }
      th { background: #eee; border: 1px solid #ccc; padding: 4pt 6pt; font-size: 8pt; font-weight: 700; text-align: left; }
      td { border: 1px solid #ddd; padding: 3.5pt 6pt; font-size: 8pt; }
      tr:nth-child(even) td { background: #fafafa; }
      .no-sessions { font-size: 8pt; color: #999; padding: 4pt 6pt; font-style: italic; }
    `;
  }

  const dateStr = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

  const pageBlocks = pages.map((page, index) => {
    const { pageTitle, pageSubtitle, teacher, entries } = page;
    const sortedSessions = [...entries].sort((a, b) =>
      a.dayOfWeek - b.dayOfWeek || a.startTime.localeCompare(b.startTime)
    );

    const totalMinutes = entries.reduce((sum, s) => {
      if (!s.startTime || !s.endTime) return sum;
      const [sh, sm] = s.startTime.split(':').map(Number);
      const [eh, em] = s.endTime.split(':').map(Number);
      return sum + (eh * 60 + em) - (sh * 60 + sm);
    }, 0);

    const minutesToHM = (total) => {
      const h = Math.floor(total / 60);
      const m = total % 60;
      return h > 0 ? (m > 0 ? `${h}h ${m}m` : `${h}h`) : `${m}m`;
    };

    const sessionRows = sortedSessions.map(s => {
      const act  = activities.find(x => x.id === s.activityId) || (s.activityId?.startsWith('main-') ? { name: 'Main Session', color: '#10b981' } : null);
      const grp  = groups.find(x => x.id === s.groupId);
      const room = classrooms.find(x => x.id === s.classroomId);
      return `<tr>
        <td>${ALL_DAYS[s.dayOfWeek] || ''}</td>
        <td>${s.startTime} – ${s.endTime}</td>
        <td>${act?.name || '—'}</td>
        <td>${grp?.name || '—'}</td>
        <td>${room?.name || '—'}</td>
      </tr>`;
    }).join('');

    const pageBreakStyle = index > 0 ? 'style="page-break-before: always; border-top: 1px dashed #ccc; padding-top: 20px;"' : '';

    return `
      <div class="teacher-block-wrapper" ${pageBreakStyle}>
        <div class="report-title">${reportIcon} ${pageTitle}</div>
        <div class="report-meta">${pageSubtitle} &bull; Generated: ${dateStr}</div>
        <div class="teacher-block">
          <div class="teacher-header">
            <span class="teacher-name">${teacher.name}</span>
            <span class="teacher-stats">${entries.length} session${entries.length !== 1 ? 's' : ''} &bull; ${minutesToHM(totalMinutes)} total</span>
            <div class="clearfix"></div>
          </div>
          ${entries.length > 0 ? `
          <table>
            <thead><tr><th>Day</th><th>Time</th><th>Activity</th><th>Group</th><th>Room</th></tr></thead>
            <tbody>${sessionRows}</tbody>
          </table>` : '<p class="no-sessions">No sessions scheduled.</p>'}
        </div>
      </div>
    `;
  }).join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>${mainTitle}</title>
<style>
  @page { size: A4 portrait; margin: 15mm; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  ${styles}
</style>
</head>
<body>
${pageBlocks}
</body>
</html>`;
}

// ── Multi-Timetable Email Forwarding Service ──────────────────────────────────
export async function sendForwardingEmails({
  settings, timetables, teachers, activities, groups, classrooms,
  customMessage, headTeacherIds, emailType, emailTheme, pdfTheme = 'classic',
  recipientTeacherIds
}) {
  const { smtpHost, smtpPort, smtpUser, smtpPass, senderEmail, senderName } = settings;

  const transporter = nodemailer.createTransport({
    host: smtpHost,
    port: Number(smtpPort) || 587,
    secure: Number(smtpPort) === 465,
    auth: { user: smtpUser, pass: smtpPass },
  });

  // Pre-generate a SINGLE combined full timetables PDF containing all selected timetables
  let combinedFullSchoolPdfBuffer = null;
  if (timetables.length > 0) {
    const fullPages = timetables.map(tt => ({
      pageTitle: tt.name,
      pageSubtitle: 'Full School Timetable',
      entries: tt.entries || []
    }));
    const fullHtml = buildCombinedTimetableHTML(
      'Full School Timetables',
      fullPages,
      teachers, activities, groups, classrooms,
      pdfTheme
    );
    combinedFullSchoolPdfBuffer = await htmlToPdfBuffer(fullHtml, true);
  }

  const sent = [];
  const skipped = [];

  for (const teacher of teachers) {
    if (recipientTeacherIds && !recipientTeacherIds.includes(teacher.id)) {
      skipped.push({ name: teacher.name, reason: 'Excluded by administrator (Do not inform)' });
      continue;
    }

    if (!teacher.email || !teacher.email.includes('@')) {
      skipped.push({ name: teacher.name, reason: 'No email address on file' });
      continue;
    }

    const attachments = [];
    let totalSessionsAll = 0;
    let timetablesWithSessions = [];
    const personalPages = [];

    for (const tt of timetables) {
      const teacherEntries = (tt.entries || []).filter(e => e.teacherId === teacher.id);
      if (teacherEntries.length === 0) continue;

      totalSessionsAll += teacherEntries.length;
      timetablesWithSessions.push(tt.name);

      personalPages.push({
        ttId: tt.id,
        ttName: tt.name,
        entries: teacherEntries
      });
    }

    if (totalSessionsAll === 0) {
      skipped.push({ name: teacher.name, reason: 'No sessions scheduled in selected timetables' });
      continue;
    }

    // Generate exactly ONE combined PDF containing all schedules/reports
    if (emailType === 'schedule') {
      const pagesData = personalPages.map(p => ({
        pageTitle: `Schedule for ${teacher.name}`,
        pageSubtitle: `${p.ttName} — Personal Schedule`,
        entries: p.entries
      }));
      const personalCombinedHtml = buildCombinedTimetableHTML(
        `Personal Schedules — ${teacher.name}`,
        pagesData,
        teachers, activities, groups, classrooms,
        pdfTheme
      );
      const personalCombinedBuffer = await htmlToPdfBuffer(personalCombinedHtml, true);
      attachments.push({
        filename: 'My_Schedules.pdf',
        content: personalCombinedBuffer,
        contentType: 'application/pdf'
      });
    } else {
      const pagesData = personalPages.map(p => ({
        pageTitle: `Work Report — ${teacher.name}`,
        pageSubtitle: `${p.ttName} — Work Report Summary`,
        teacher,
        entries: p.entries
      }));
      const reportCombinedHtml = buildCombinedTeacherReportHTML(
        `Work Reports — ${teacher.name}`,
        pagesData,
        activities, groups, classrooms,
        pdfTheme
      );
      const reportCombinedBuffer = await htmlToPdfBuffer(reportCombinedHtml, false);
      attachments.push({
        filename: 'My_Work_Reports.pdf',
        content: reportCombinedBuffer,
        contentType: 'application/pdf'
      });
    }

    // If the teacher is a Head Teacher, attach the single combined full school timetables PDF
    const isHead = headTeacherIds.includes(teacher.id) || teacher.isHeadTeacher;
    if (isHead && combinedFullSchoolPdfBuffer) {
      attachments.push({
        filename: 'Full_School_Timetables.pdf',
        content: combinedFullSchoolPdfBuffer,
        contentType: 'application/pdf'
      });
    }

    // Customize body message replacing [Teacher Name]
    let bodyText = customMessage
      .replace(/\[Teacher Name\]/gi, teacher.name)
      .replace(/\[TeacherName\]/gi, teacher.name)
      .replace(/\[Name\]/gi, teacher.name);

    // Build stats block for the HTML email
    const statsHtml = `
      <div style="background: rgba(241, 245, 249, 0.1); border: 1px solid rgba(226, 232, 240, 0.2); border-radius: 10px; padding: 16px 20px; margin: 20px 0; color: inherit;">
        <div style="font-size: 13px; opacity: 0.7; margin-bottom: 4px;">Summary of Schedule:</div>
        <div style="font-size: 20px; font-weight: bold; margin-bottom: 6px;">${totalSessionsAll} session${totalSessionsAll !== 1 ? 's' : ''}</div>
        <div style="font-size: 12px; opacity: 0.8;">Timetables: ${timetablesWithSessions.join(', ')}</div>
      </div>
      <p style="font-size: 13px; opacity: 0.8; margin-top: 20px; line-height: 1.5;">
        <strong>Attachments included:</strong><br>
        ${emailType === 'schedule' ? '• Your personal schedule PDF' : '• Your personal teacher work report PDF'}
        ${isHead ? '<br>• The full school timetables PDF (Head Teacher access)' : ''}
      </p>
    `;

    let htmlBody = '';
    const footerText = 'Sent automatically from Elite Academia';
    const emailTitle = emailType === 'schedule' ? 'Schedule Notification' : 'Work Report Summary';

    if (emailTheme === 'glassy-dark') {
      htmlBody = getGlassyDarkHTML(emailTitle, teacher.name, bodyText.replace(/\n/g, '<br>'), statsHtml, footerText);
    } else if (emailTheme === 'minimalist-light') {
      htmlBody = getMinimalistLightHTML(emailTitle, teacher.name, bodyText.replace(/\n/g, '<br>'), statsHtml, footerText);
    } else {
      htmlBody = getWarmGoldHTML(emailTitle, teacher.name, bodyText.replace(/\n/g, '<br>'), statsHtml, footerText);
    }

    try {
      await transporter.sendMail({
        from: `"${senderName || 'Elite Academia'}" <${senderEmail}>`,
        to: teacher.email,
        subject: `${emailType === 'schedule' ? 'Your Schedule' : 'Your Work Report'} — Elite Academia`,
        html: htmlBody,
        attachments
      });
      sent.push({ name: teacher.name, email: teacher.email });
    } catch (err) {
      skipped.push({ name: teacher.name, reason: `Send failed: ${err.message}` });
    }
  }

  return { sent, skipped };
}
