/**
 * Google Apps Script Web App แบบเรียบง่าย (ไม่ต้องใช้ Firebase)
 * ใช้ดึงรายการไฟล์ในโฟลเดอร์ Google Drive ของแต่ละโครงการมาแสดงเป็นการ์ดพร้อมปุ่ม "เปิดอ่าน" และ "ดาวน์โหลด"
 *
 * วิธีตั้งค่า (ทำครั้งเดียว ~1 นาที):
 * 1. เปิด https://script.google.com ด้วยบัญชี Google เจ้าของโฟลเดอร์ "ไฟล์โครงการ"
 * 2. กด "โปรเจกต์ใหม่" (New project) ลบโค้ดเดิมออก แล้ววางโค้ดนี้ทั้งหมด
 * 3. กด "ทำให้ใช้งานได้" (Deploy) > "การทำให้ใช้งานได้รายการใหม่" (New deployment)
 *    - เลือกประเภท: เว็บแอป (Web app)
 *    - ดำเนินการในฐานะ (Execute as): ฉัน (Me)
 *    - ผู้ที่มีสิทธิ์เข้าถึง (Who has access): ทุกคน (Anyone)
 * 4. กด Deploy (กดอนุญาตสิทธิ์เข้าถึง Google Drive 1 ครั้ง)
 * 5. คัดลอก "URL ของเว็บแอป" (ลงท้ายด้วย /exec) ไปวางในหน้าเว็บ หรือส่งให้ IT ใส่ในโค้ดกลาง
 */

const ROOT_FOLDER_ID = '161HIJHYOZr4KJS8H9h1Ul0379dPNknhw';
const PASS_HASH = 'ac3704c5e852cec884a7695a2da26aaed697dae6bdb1d6ae830698e4e3666309';

function norm(t) {
  return String(t || '').replace(/[\u0E47-\u0E4E\s]/g, '').toLowerCase();
}

function jsonOut(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (body.passHash !== PASS_HASH) {
      return jsonOut({ ok: false, error: 'unauthorized' });
    }

    let folderId = String(body.folderId || '').trim();
    const projectName = String(body.projectName || '').trim();

    if (!folderId && projectName) {
      const root = DriveApp.getFolderById(ROOT_FOLDER_ID);
      const subFolders = root.getFolders();
      const targetNorm = norm(projectName);
      while (subFolders.hasNext()) {
        const f = subFolders.next();
        if (norm(f.getName()) === targetNorm) {
          folderId = f.getId();
          break;
        }
      }
    }

    if (!folderId) {
      return jsonOut({ ok: true, found: false, files: [] });
    }

    const folder = DriveApp.getFolderById(folderId);
    const items = [];

    const childFolders = folder.getFolders();
    while (childFolders.hasNext()) {
      const cf = childFolders.next();
      items.push({
        id: cf.getId(),
        title: cf.getName(),
        mimeType: 'application/vnd.google-apps.folder',
        fileExtension: '',
        fileSize: 0,
        viewUrl: cf.getUrl(),
        downloadUrl: ''
      });
    }

    const childFiles = folder.getFiles();
    while (childFiles.hasNext()) {
      const file = childFiles.next();
      const name = file.getName();
      const dot = name.lastIndexOf('.');
      const ext = dot > -1 ? name.slice(dot + 1) : '';
      const id = file.getId();
      items.push({
        id: id,
        title: name,
        mimeType: file.getMimeType(),
        fileExtension: ext,
        fileSize: file.getSize(),
        viewUrl: file.getUrl(),
        downloadUrl: 'https://drive.google.com/uc?export=download&id=' + encodeURIComponent(id)
      });
    }

    return jsonOut({ ok: true, found: true, folderId: folderId, files: items });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}
