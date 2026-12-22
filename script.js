const CONFIG = {
  // นำ URL จาก Web app deployment ของ Google Apps Script มาใส่ที่บรรทัดนี้
  // https://script.google.com/macros/s/AKfycbwGFAhusCNXFbWuBy2WllMx179674aMbI4azxqEbWWawdiSdP1CMqU4T7mpKreYJC4t/exec
  SHEET_API_URL: "https://script.google.com/macros/s/AKfycbwGFAhusCNXFbWuBy2WllMx179674aMbI4azxqEbWWawdiSdP1CMqU4T7mpKreYJC4t/exec",
};

const ratingCategories = [
  {
    title: "ด้านการให้บริการของเจ้าหน้าที่",
    questions: [
      "ความสุภาพและการต้อนรับ",
      "ความรวดเร็วในการให้บริการ",
      "ความแม่นยำและถูกต้องของข้อมูล",
    ],
  },
  {
    title: "ด้านผลิตภัณฑ์ทางการเงิน",
    questions: [
      "บริการเงินฝาก",
      "บริการสินเชื่อและเงินกู้",
      "สวัสดิการสำหรับสมาชิก",
      "ความชัดเจนของเงินปันผล",
    ],
  },
  {
    title: "ด้านช่องทางบริการและเทคโนโลยี",
    questions: [
      "ความสะดวกในการใช้งานแอปพลิเคชัน",
      "ความสะดวกในการใช้เว็บไซต์",
      "ความชัดเจนของการประชาสัมพันธ์",
    ],
  },
  {
    title: "ด้านสถานที่และสิ่งอำนวยความสะดวก",
    questions: [
      "ความสะดวกสบายของที่จอดรถ",
      "ความเพียงพอและสะดวกสบายของจุดให้บริการ",
    ],
  },
];

const form = document.getElementById("surveyForm");
const ratingSections = document.getElementById("ratingSections");
const submitButton = document.getElementById("submitButton");
const formAlert = document.getElementById("formAlert");
const comments = document.getElementById("comments");
const commentCount = document.getElementById("commentCount");
const successView = document.getElementById("successView");
const newResponseButton = document.getElementById("newResponseButton");

let isSubmitting = false;

function createRatingTable(categoryIndex, category) {
  const categoryElement = document.createElement("fieldset");
  categoryElement.className = "rating-category";

  const heading = document.createElement("h3");
  heading.textContent = category.title;
  categoryElement.appendChild(heading);

  const table = document.createElement("table");
  table.className = "rating-table";
  table.innerHTML = `
    <thead>
      <tr>
        <th scope="col">รายการประเมิน</th>
        ${[1, 2, 3, 4, 5].map((score) => `<th scope="col">${score}</th>`).join("")}
      </tr>
    </thead>
  `;

  const tbody = document.createElement("tbody");
  category.questions.forEach((question, questionIndex) => {
    const row = document.createElement("tr");
    const questionId = `rating-${categoryIndex}-${questionIndex}`;
    const questionCell = document.createElement("th");
    questionCell.scope = "row";
    questionCell.textContent = question;
    row.appendChild(questionCell);

    [1, 2, 3, 4, 5].forEach((score) => {
      const cell = document.createElement("td");
      const label = document.createElement("label");
      label.className = "score-label";
      label.setAttribute("aria-label", `${question}: คะแนน ${score}`);
      const input = document.createElement("input");
      input.type = "radio";
      input.name = questionId;
      input.value = String(score);
      input.dataset.category = category.title;
      input.dataset.question = question;
      input.required = true;
      label.appendChild(input);
      cell.appendChild(label);
      row.appendChild(cell);
    });

    tbody.appendChild(row);
  });

  table.appendChild(tbody);
  categoryElement.appendChild(table);
  return categoryElement;
}

ratingCategories.forEach((category, index) => {
  ratingSections.appendChild(createRatingTable(index, category));
});

comments.addEventListener("input", () => {
  commentCount.textContent = String(comments.value.length);
});

function showAlert(message) {
  formAlert.textContent = message;
  formAlert.classList.add("visible");
  formAlert.scrollIntoView({ behavior: "smooth", block: "center" });
}

function clearInvalidFields() {
  document.querySelectorAll(".invalid").forEach((element) => element.classList.remove("invalid"));
  formAlert.classList.remove("visible");
}

function validateForm() {
  clearInvalidFields();
  const missing = [];

  ["memberType", "ageRange", "memberDuration", "contactChannel"].forEach((name) => {
    if (!form.querySelector(`input[name="${name}"]:checked`)) {
      missing.push(name);
      form.querySelector(`input[name="${name}"]`)?.closest(".field-card")?.classList.add("invalid");
    }
  });

  const ratingInputs = [...form.querySelectorAll("#ratingSections input[type='radio']")];
  const ratingNames = [...new Set(ratingInputs.map((input) => input.name))];
  ratingNames.forEach((name) => {
    if (!form.querySelector(`input[name="${name}"]:checked`)) {
      missing.push(name);
      form.querySelector(`input[name="${name}"]`)?.closest(".rating-category")?.classList.add("invalid");
    }
  });

  if (missing.length) {
    showAlert("กรุณากรอกข้อมูลและประเมินคะแนนในหัวข้อที่มีเครื่องหมาย * ให้ครบถ้วน");
    return false;
  }
  return true;
}

function getPayload() {
  const general = {};
  ["memberType", "ageRange", "memberDuration", "contactChannel"].forEach((name) => {
    general[name] = form.querySelector(`input[name="${name}"]:checked`)?.value || "";
  });

  const ratings = {};
  ratingCategories.forEach((category, categoryIndex) => {
    ratings[category.title] = {};
    category.questions.forEach((question, questionIndex) => {
      const name = `rating-${categoryIndex}-${questionIndex}`;
      ratings[category.title][question] =
        Number(form.querySelector(`input[name="${name}"]:checked`)?.value || 0);
    });
  });

  return {
    submissionId: crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    submittedAt: new Date().toISOString(),
    ...general,
    ratings,
    comments: comments.value.trim(),
  };
}

async function submitPayload(payload) {
  if (!CONFIG.SHEET_API_URL) {
    await new Promise((resolve) => setTimeout(resolve, 700));
    console.info("Demo submission:", payload);
    return { ok: true, demo: true };
  }

  const response = await fetch(CONFIG.SHEET_API_URL, {
    method: "POST",
    mode: "cors",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify(payload),
  });

  const result = await response.json();
  if (!response.ok || result.ok === false) {
    throw new Error(result.error || "ไม่สามารถส่งข้อมูลได้");
  }
  return result;
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (isSubmitting) return;
  if (!validateForm()) return;

  isSubmitting = true;
  submitButton.disabled = true;
  submitButton.classList.add("loading");
  submitButton.querySelector(".submit-label").textContent = "กำลังส่งข้อมูล...";

  try {
    const payload = getPayload();
    await submitPayload(payload);
    form.hidden = true;
    successView.hidden = false;
    window.scrollTo({ top: 0, behavior: "smooth" });
  } catch (error) {
    showAlert(`ส่งข้อมูลไม่สำเร็จ: ${error.message}`);
  } finally {
    isSubmitting = false;
    submitButton.disabled = false;
    submitButton.classList.remove("loading");
    submitButton.querySelector(".submit-label").textContent = "ส่งแบบสำรวจ";
  }
});

newResponseButton.addEventListener("click", () => {
  form.reset();
  commentCount.textContent = "0";
  clearInvalidFields();
  successView.hidden = true;
  form.hidden = false;
  window.scrollTo({ top: 0, behavior: "smooth" });
});
