# แบบสำรวจความพึงพอใจสมาชิกสหกรณ์ฯ

เว็บแบบสำรวจ Mobile-First สำหรับสหกรณ์ออมทรัพย์โรงพยาบาลมหาราชนครราชสีมา จำกัด รองรับการกรอกข้อมูลทั่วไป ประเมินความพึงพอใจ Likert Scale 1-5 และส่งข้อเสนอแนะ โดยไม่บันทึกชื่อ-สกุลหรือเลขทะเบียนสมาชิก

## โครงสร้างไฟล์

```text
Coop2570/
├── index.html
├── style.css
├── script.js
├── Code.gs
└── README.md
```

## ตัวอย่างหน้าเว็บ

- เปิด `index.html` ในเบราว์เซอร์แบบตรง ๆ ได้ แต่ควรทดลองผ่าน Local Server
- เลือกข้อมูลและคะแนนให้ครบก่อนกดส่ง
- หากยังไม่ได้ตั้งค่า Google Apps Script ระบบจะใช้โหมดจำลองและแสดงข้อมูลใน Console เท่านั้น

### ทดสอบบนเครื่อง

```bash
python3 -m http.server 8080
```

จากนั้นเปิด <http://localhost:8080>

## เชื่อมต่อ Google Sheets ด้วย Google Apps Script

1. สร้าง Google Sheets เปล่า 1 ไฟล์
2. เลือกเมนู `Extensions > Apps Script`
3. ลบโค้ดเริ่มต้นและคัดลอกเนื้อหาในไฟล์ `Code.gs` ทั้งหมดไปวางใน Apps Script Editor
4. บันทึกโปรเจกต์ ตั้งชื่อ เช่น `Coop2570 Survey API`
5. เลือก `Deploy > New deployment`
6. คลิกฟันเฟืองด้านข้าง `Select type` แล้วเลือก `Web app`
7. ตั้งค่า:
   - Description: `Coop2570 satisfaction survey`
   - Execute as: `Me`
   - Who has access: `Anyone`
8. กด `Deploy` และอนุญาตสิทธิ์ที่ Google ขอ
9. คัดลอก URL ที่ลงท้ายด้วย `/exec`

## นำ URL ไปใส่ในหน้าเว็บ

แก้ค่าที่ไฟล์ `script.js` บรรทัดด้านบน:

```js
const CONFIG = {
  SHEET_API_URL: "https://script.google.com/macros/s/XXXX/exec",
};
```

หากปล่อย `SHEET_API_URL` เป็น `""` หน้าเว็บจะทำงานในโหมดทดสอบและไม่บันทึกข้อมูลจริง

## โครงสร้างข้อมูลใน Google Sheets

Apps Script จะสร้างชีตชื่อ `Responses` โดยอัตโนมัติ พร้อมคอลัมน์:

- วันที่ส่งและรหัสคำตอบ
- ประเภทสมาชิก ช่วงอายุ ระยะเวลาที่เป็นสมาชิก และช่องทางติดต่อ
- คะแนนประเมินทุกข้อในรูปแบบ 1-5
- ข้อเสนอแนะ

ข้อมูลเป็นแถวละหนึ่งคำตอบ สามารถใช้ Google Sheets สร้างกราฟ ฟิลเตอร์ หรือดาวน์โหลดเป็น `.xlsx` หรือ `.csv` สำหรับนำไปวิเคราะห์ใน SPSS ได้

## ป้องกันการส่งซ้ำ

- หน้าเว็บล็อกปุ่มขณะกำลังส่งและเปลี่ยนเป็นหน้าขอบคุณหลังส่งสำเร็จ
- Apps Script ตรวจสอบรหัส `submissionId` ซ้ำในชีตก่อนเพิ่มแถวใหม่
- คำตอบซ้ำจะได้รับการตอบกลับว่าได้รับบันทึกแล้วโดยไม่เพิ่มข้อมูลซ้ำ

## Deploy บน GitHub Pages

1. Commit และ Push โค้ดขึ้น GitHub Repository
2. ไปที่ `Settings > Pages`
3. เลือก `Deploy from a branch`
4. เลือก Branch `main` และ Folder `/ (root)`
5. กด `Save`
6. รอระบบเผยแพร่และเปิด URL ที่ GitHub Pages แสดง
