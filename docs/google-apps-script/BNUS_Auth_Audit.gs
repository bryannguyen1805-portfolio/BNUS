/**
 * ============================================================================
 * BNUS — Auth & Login Audit Sync (Google Apps Script Web App)
 * Architecture: Next.js Server (/api/audit/auth-sync) -> Apps Script -> Google Sheet
 *
 * SECURITY RULES:
 * 1. NEVER store passwords, JWTs, or private couple memories/GPS coordinates here.
 * 2. Store BNUS_SHEET_WEBHOOK_SECRET in:
 *    Apps Script -> Project Settings -> Script Properties
 *    Key: BNUS_SHEET_WEBHOOK_SECRET
 *    Value: (same secret as BNUS_SHEET_WEBHOOK_SECRET in apps/web/.env.local)
 * 3. Deploy -> New deployment -> Web app:
 *    - Execute as: Me
 *    - Who has access: Anyone (protected by shared secret verification below)
 * ============================================================================
 */

var USERS_SHEET_NAME = 'Users';
var LOGS_SHEET_NAME = 'Login_Logs';
var TZ = 'Asia/Ho_Chi_Minh';

function getConfiguredSecret_() {
  return PropertiesService.getScriptProperties().getProperty('BNUS_SHEET_WEBHOOK_SECRET') || '';
}

function formatVnTime_(isoOrDate) {
  var d = isoOrDate ? new Date(isoOrDate) : new Date();
  if (isNaN(d.getTime())) d = new Date();
  return Utilities.formatDate(d, TZ, 'yyyy-MM-dd HH:mm:ss');
}

function ensureSheets_(ss) {
  var usersSheet = ss.getSheetByName(USERS_SHEET_NAME);
  if (!usersSheet) {
    usersSheet = ss.insertSheet(USERS_SHEET_NAME);
    usersSheet.appendRow([
      'user_id',
      'email',
      'username',
      'display_name',
      'paired_status',
      'plan_tier',
      'created_at_vn',
      'last_login_at_vn',
      'login_count',
    ]);
    formatHeader_(usersSheet, 9);
  }

  var logsSheet = ss.getSheetByName(LOGS_SHEET_NAME);
  if (!logsSheet) {
    logsSheet = ss.insertSheet(LOGS_SHEET_NAME);
    logsSheet.appendRow([
      'timestamp_vn',
      'event',
      'user_id',
      'email',
      'username',
      'display_name',
      'paired_status',
      'device_summary',
      'mode',
    ]);
    formatHeader_(logsSheet, 9);
  }

  return { usersSheet: usersSheet, logsSheet: logsSheet };
}

function formatHeader_(sheet, colCount) {
  var range = sheet.getRange(1, 1, 1, colCount);
  range.setBackground('#152C49');
  range.setFontColor('#FFFFFF');
  range.setFontWeight('bold');
  sheet.setFrozenRows(1);
}

function jsonResponse_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function doGet() {
  return jsonResponse_({
    ok: true,
    service: 'BNUS Auth Audit Webhook',
    configured: Boolean(getConfiguredSecret_()),
  });
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    var payload = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    var expectedSecret = getConfiguredSecret_();

    if (!expectedSecret || payload.secret !== expectedSecret) {
      return jsonResponse_({ ok: false, error: 'unauthorized' });
    }

    var event = String(payload.event || '').trim();
    if (['register', 'login', 'logout', 'paired'].indexOf(event) === -1) {
      return jsonResponse_({ ok: false, error: 'invalid_event' });
    }

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheets = ensureSheets_(ss);
    var nowVn = formatVnTime_(payload.timestamp);

    var userId = String(payload.userId || '').trim();
    var email = String(payload.email || '').trim().toLowerCase();
    var username = String(payload.username || '').trim();
    var displayName = String(payload.displayName || '').trim();
    var pairedStatus = String(payload.pairedStatus || 'unpaired').trim();
    var planTier = String(payload.planTier || 'free').trim();
    var deviceSummary = String(payload.deviceSummary || 'Unknown').trim();
    var mode = String(payload.mode || 'live').trim();

    // 1. Append to Login_Logs (immutable audit trail)
    sheets.logsSheet.appendRow([
      nowVn,
      event,
      userId,
      email,
      username,
      displayName,
      pairedStatus,
      deviceSummary,
      mode,
    ]);

    // 2. Upsert into Users (by user_id or email)
    if (userId || email) {
      var data = sheets.usersSheet.getDataRange().getValues();
      var foundRowIndex = -1;

      for (var i = 1; i < data.length; i++) {
        var rowUserId = String(data[i][0] || '').trim();
        var rowEmail = String(data[i][1] || '').trim().toLowerCase();
        if ((userId && rowUserId === userId) || (!userId && email && rowEmail === email)) {
          foundRowIndex = i + 1; // 1-based sheet row
          break;
        }
      }

      if (foundRowIndex === -1) {
        sheets.usersSheet.appendRow([
          userId,
          email,
          username,
          displayName,
          pairedStatus,
          planTier,
          nowVn,
          event === 'login' || event === 'register' ? nowVn : '',
          event === 'login' ? 1 : 0,
        ]);
      } else {
        var existingRow = data[foundRowIndex - 1];
        var currentLoginCount = Number(existingRow[8] || 0);
        var nextLoginCount = event === 'login' ? currentLoginCount + 1 : currentLoginCount;
        var nextLastLogin =
          event === 'login' || event === 'register' ? nowVn : existingRow[7] || '';

        sheets.usersSheet.getRange(foundRowIndex, 1, 1, 9).setValues([
          [
            userId || existingRow[0],
            email || existingRow[1],
            username || existingRow[2],
            displayName || existingRow[3],
            pairedStatus || existingRow[4],
            planTier || existingRow[5],
            existingRow[6] || nowVn,
            nextLastLogin,
            nextLoginCount,
          ],
        ]);
      }
    }

    return jsonResponse_({ ok: true, event: event, syncedAt: nowVn });
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err && err.message ? err.message : err) });
  } finally {
    try {
      lock.releaseLock();
    } catch (_) {}
  }
}
