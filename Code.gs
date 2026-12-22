const SHEET_NAME = "Responses";
const HEADERS = [
  "วันที่ส่ง",
  "รหัสคำตอบ",
  "ประเภทสมาชิก",
  "ช่วงอายุ",
  "ระยะเวลาที่เป็นสมาชิก",
  "ช่องทางติดต่อบ่อยที่สุด",
  "ความสุภาพและการต้อนรับ",
  "ความรวดเร็วในการให้บริการ",
  "ความแม่นยำและถูกต้องของข้อมูล",
  "บริการเงินฝาก",
  "บริการสินเชื่อและเงินกู้",
  "สวัสดิการสำหรับสมาชิก",
  "ความชัดเจนของเงินปันผล",
  "ความสะดวกในการใช้งานแอปพลิเคชัน",
  "ความสะดวกในการใช้เว็บไซต์",
  "ความชัดเจนของการประชาสัมพันธ์",
  "ความสะดวกสบายของที่จอดรถ",
  "ความเพียงพอและสะดวกสบายของจุดให้บริการ",
  "ข้อเสนอแนะ",
];

function doGet() {
  return jsonResponse({
    ok: true,
    service: "Coop2570 Satisfaction Survey",
  });
}

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      throw new Error("ไม่มีข้อมูลที่ส่งมา");
    }

    const data = JSON.parse(e.postData.contents);
    validatePayload(data);

    const sheet = getOrCreateSheet();
    if (submissionExists(sheet, data.submissionId)) {
      return jsonResponse({
        ok: true,
        duplicate: true,
        message: "คำตอบนี้ได้รับการบันทึกแล้ว",
      });
    }

    const row = [
      data.submittedAt || new Date().toISOString(),
      data.submissionId,
      data.memberType,
      data.ageRange,
      data.memberDuration,
      data.contactChannel,
      getRating(data, "ด้านการให้บริการของเจ้าหน้าที่", "ความสุภาพและการต้อนรับ"),
      getRating(data, "ด้านการให้บริการของเจ้าหน้าที่", "ความรวดเร็วในการให้บริการ"),
      getRating(data, "ด้านการให้บริการของเจ้าหน้าที่", "ความแม่นยำและถูกต้องของข้อมูล"),
      getRating(data, "ด้านผลิตภัณฑ์ทางการเงิน", "บริการเงินฝาก"),
      getRating(data, "ด้านผลิตภัณฑ์ทางการเงิน", "บริการสินเชื่อและเงินกู้"),
      getRating(data, "ด้านผลิตภัณฑ์ทางการเงิน", "สวัสดิการสำหรับสมาชิก"),
      getRating(data, "ด้านผลิตภัณฑ์ทางการเงิน", "ความชัดเจนของเงินปันผล"),
      getRating(data, "ด้านช่องทางบริการและเทคโนโลยี", "ความสะดวกในการใช้งานแอปพลิเคชัน"),
      getRating(data, "ด้านช่องทางบริการและเทคโนโลยี", "ความสะดวกในการใช้เว็บไซต์"),
      getRating(data, "ด้านช่องทางบริการและเทคโนโลยี", "ความชัดเจนของการประชาสัมพันธ์"),
      getRating(data, "ด้านสถานที่และสิ่งอำนวยความสะดวก", "ความสะดวกสบายของที่จอดรถ"),
      getRating(data, "ด้านสถานที่และสิ่งอำนวยความสะดวก", "ความเพียงพอและสะดวกสบายของจุดให้บริการ"),
      (data.comments || "").toString().slice(0, 2000),
    ];

    sheet.appendRow(row);
    SpreadsheetApp.flush();

    return jsonResponse({
      ok: true,
      duplicate: false,
      message: "บันทึกคำตอบเรียบร้อย",
    });
  } catch (error) {
    return jsonResponse({
      ok: false,
      error: error && error.message ? error.message : "เกิดข้อผิดพลาด",
    });
  }
}

function getOrCreateSheet() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = spreadsheet.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = spreadsheet.insertSheet(SHEET_NAME);
  }

  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
  } else if (sheet.getRange(1, 1, 1, HEADERS.length).getValues()[0].join("") === "") {
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
  }

  const headerRange = sheet.getRange(1, 1, 1, HEADERS.length);
  headerRange.setFontWeight("bold");
  headerRange.setBackground("#166534");
  headerRange.setFontColor("#ffffff");
  sheet.setFrozenRows(1);
  sheet.autoResizeColumns(1, HEADERS.length);
  return sheet;
}

function submissionExists(sheet, submissionId) {
  if (!submissionId || sheet.getLastRow() < 2) return false;
  const ids = sheet.getRange(2, 2, sheet.getLastRow() - 1, 1).getValues();
  return ids.some((row) => row[0] === submissionId);
}

function validatePayload(data) {
  const requiredGeneral = ["submissionId", "submittedAt", "memberType", "ageRange", "memberDuration", "contactChannel"];
  requiredGeneral.forEach((key) => {
    if (!data[key]) throw new Error(`ข้อมูลไม่ครบถ้วน: ${key}`);
  });

  if (!data.ratings || typeof data.ratings !== "object") {
    throw new Error("ไม่พบข้อมูลการประเมิน");
  }

  let ratingCount = 0;
  Object.keys(data.ratings).forEach((category) => {
    Object.keys(data.ratings[category]).forEach((question) => {
      const score = Number(data.ratings[category][question]);
      if (!Number.isInteger(score) || score < 1 || score > 5) {
        throw new Error(`คะแนนไม่ถูกต้อง: ${question}`);
      }
      ratingCount++;
    });
  });

  if (ratingCount !== 12) {
    throw new Error("กรุณาประเมินทุกข้อ");
  }
}

function getRating(data, category, question) {
  return Number(data.ratings[category][question]);
}

function jsonResponse(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}
