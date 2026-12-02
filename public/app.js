const courses = [
  { id: "bazik", name: "Programim bazik", symbol: "C→F", color: "green", min: 7, max: 13, summary: "Tregime dhe lojëra me blloqe në Code.org.", project: "Një lojë e vogël me personazhe dhe rregulla.", topics: ["Komanda, sekuenca dhe përsëritje", "Kushte dhe ngjarje në lojë", "Krijimi i projektit në Code.org"], duration: "6 muaj" },
  { id: "frontend", name: "Frontend", symbol: "</>", color: "pink", min: 11, max: 17, summary: "Krijo një faqe me HTML, CSS dhe JavaScript.", project: "Një faqe personale e publikuar online.", topics: ["Struktura dhe dizajni i faqes", "Ndërveprime me JavaScript", "Publikimi me Netlify"], duration: "6 muaj" },
  { id: "microbit", name: "Micro:bit", symbol: "µ:bit", color: "blue", min: 7, max: 13, summary: "Programo butona, drita dhe veprime me sensorë.", project: "Një mini-lojë me butona dhe ekran LED.", topics: ["Programim vizual me blloqe", "Butonat A dhe B dhe ekrani LED", "Sensorët dhe eksperimentet praktike"] },
  { id: "arduino", name: "Arduino", symbol: "∞", color: "orange", min: 11, max: 17, summary: "Ndërto qarqe me drita LED, sensorë dhe kod.", project: "Një sinjalizues që reagon kur afrohet një objekt.", topics: ["Qarqe me LED dhe breadboard", "Matja e distancës me sensor", "Simulimi dhe testimi i qarkut"] },
  { id: "python", name: "Python", symbol: "Py", color: "purple", min: 11, max: 17, summary: "Nga komandat e para deri te lojërat e vogla.", project: "Loja “Gjeje numrin”.", topics: ["Variabla dhe të dhëna", "Kushte, cikle dhe funksione", "Zgjidhja e problemeve me kod"] },
  { id: "ai", name: "Inteligjencë artificiale", symbol: "AI", color: "yellow", min: 14, max: 17, summary: "Provo mjete AI për ide dhe projekte krijuese.", project: "Një projekt i vogël që fillon me një ide dhe zhvillohet me ndihmën e AI-së.", topics: ["Si të shkruash udhëzime të qarta", "Si të verifikosh përgjigjet", "Përdorimi i përgjegjshëm i mjeteve AI"] },
  { id: "wordpress", name: "WordPress", symbol: "W", color: "blue", min: 14, max: 17, summary: "Ndërto një faqe web dhe organizo përmbajtjen.", project: "Një website për temën që zgjedh vetë nxënësi.", topics: ["Krijimi i faqes në LocalWP", "Përdorimi i temës dhe redaktorit", "Faqet, menutë dhe përmbajtja"] },
];

const courseList = document.querySelector("#course-list");
const filterStatus = document.querySelector("#filter-status");
const filters = [...document.querySelectorAll("[data-age]")];
const courseDialog = document.querySelector("#course-dialog");
const courseDetail = document.querySelector("#course-detail");
const applyDialog = document.querySelector("#apply-dialog");
const form = document.querySelector("#apply-form");
const courseSelect = document.querySelector("#course");
const ageSelect = document.querySelector("#age");
const title = document.querySelector("#apply-title");
const steps = [...document.querySelectorAll("#steps li")];
const panels = [...document.querySelectorAll("[data-panel]")];
const back = document.querySelector("#back");
const next = document.querySelector("#next");
const selection = document.querySelector("#selection");
const stepTitles = ["Zgjidh kursin.", "Të dhënat e nxënësit.", "Kontakti i prindit."];
let currentStep = 0;

function findCourse(id) {
  return courses.find(course => course.id === id);
}

function renderCourses(age) {
  const matching = age === "all" ? courses : courses.filter(course => course.min <= Number(age) + (age === "7" ? 3 : age === "11" ? 2 : 3) && course.max >= Number(age));
  courseList.innerHTML = matching.map(course => `
    <article class="course" style="--tone:var(--${course.color})">
      <div class="card-art" aria-hidden="true"><span class="glyph">${course.symbol.replaceAll("<", "&lt;").replaceAll(">", "&gt;")}</span></div>
      <div class="card-copy">
        <p class="mono">${course.min}–${course.max} vjeç${course.duration ? " · " + course.duration : ""}</p>
        <h3>${course.name}</h3>
        <p>${course.summary}</p>
        <button type="button" class="button light" data-detail="${course.id}" aria-label="Shiko kursin ${course.name}">Shiko kursin</button>
      </div>
    </article>`).join("");
  filterStatus.textContent = `${matching.length} kurse të shfaqura.`;
}

function openDetails(id) {
  const course = findCourse(id);
  if (!course) return;
  courseDetail.innerHTML = `
    <h2 id="detail-title">${course.name}</h2>
    <p>${course.summary}</p>
    <p class="detail-meta mono">Moshë e rekomanduar ${course.min}–${course.max} · 30 € / muaj${course.duration ? " · " + course.duration : ""}</p>
    <p><strong>Projekti</strong><br>${course.project}</p>
    <ul>${course.topics.map(topic => `<li>${topic}</li>`).join("")}</ul>
    <button type="button" class="button dark" data-apply="${course.id}">Zgjidh këtë kurs</button>`;
  courseDialog.showModal();
}

function showStep(step) {
  currentStep = step;
  title.textContent = stepTitles[step];
  panels.forEach((panel, index) => { panel.hidden = index !== step; });
  steps.forEach((item, index) => {
    item.classList.toggle("done", index < step);
    if (index === step) item.setAttribute("aria-current", "step");
    else item.removeAttribute("aria-current");
  });
  back.hidden = step === 0;
  next.textContent = step === 2 ? "Hap WhatsApp-in" : "Vazhdo";
  const course = findCourse(courseSelect.value);
  selection.hidden = step === 0 || !course;
  selection.textContent = course ? `Kursi · ${course.name}` : "";
  title.focus();
}

function openForm(id) {
  if (courseDialog.open) courseDialog.close();
  if (id) courseSelect.value = id;
  applyDialog.showModal();
  showStep(id ? 1 : 0);
}

function validatePanel() {
  const fields = panels[currentStep].querySelectorAll("input, select");
  for (const field of fields) {
    const empty = !field.value.trim();
    const validPhone = field.name !== "phone" ||
      (/^[+\d\s().-]+$/.test(field.value) && field.value.replace(/\D/g, "").length >= 8 && field.value.replace(/\D/g, "").length <= 15);
    field.setCustomValidity(empty ? "Plotëso këtë fushë për të vazhduar." : !validPhone ? "Shkruaj një numër telefoni të vlefshëm." : "");
    if (!field.reportValidity()) return false;
  }
  return true;
}

courses.forEach(course => { courseSelect.add(new Option(course.name, course.id)); });
for (let age = 7; age <= 17; age += 1) ageSelect.add(new Option(`${age} vjeç`, age));

filters.forEach(button => button.addEventListener("click", () => {
  filters.forEach(filter => filter.setAttribute("aria-pressed", String(filter === button)));
  renderCourses(button.dataset.age);
}));
document.addEventListener("click", event => {
  const details = event.target.closest("[data-detail]");
  if (details) openDetails(details.dataset.detail);
  const apply = event.target.closest("[data-apply]");
  if (apply) openForm(apply.dataset.apply);
  const close = event.target.closest("[data-close]");
  if (close) close.closest("dialog").close();
});
back.addEventListener("click", () => showStep(currentStep - 1));
form.addEventListener("input", event => event.target.setCustomValidity?.(""));
form.addEventListener("submit", event => {
  event.preventDefault();
  if (!validatePanel()) return;
  if (currentStep < 2) {
    showStep(currentStep + 1);
    return;
  }
  const data = new FormData(form);
  const course = findCourse(data.get("course"));
  if (!course) {
    showStep(0);
    return;
  }
  const message = [
    "Përshëndetje Floresa Code Academy! Dua të dërgoj një kërkesë për regjistrim në Malishevë.",
    `Kursi: ${course.name}`,
    `Nxënësi: ${data.get("student").trim()}`,
    `Mosha: ${data.get("age")} vjeç`,
    `Prindi ose kujdestari: ${data.get("parent").trim()}`,
    `Telefoni: ${data.get("phone").trim()}`,
    "Ju lutem, më tregoni orarin dhe nëse ka vende të lira. Faleminderit!",
  ].join("\n");
  window.location.assign(`https://wa.me/38349920892?text=${encodeURIComponent(message)}`);
});

renderCourses("all");

const showcaseTopics = {
  microbit: {
    title: "micro:bit", tone: "purple", image: "microbit", alt: "Pllakë micro:bit me ekran LED në formë zemre",
    description: "Një kompjuter i vogël me butona dhe ekran LED. E programojmë të shfaqë një zemër kur shtypim butonin A.",
  },
  led: {
    title: "LED dhe qarqet", tone: "green", image: "led", alt: "Qark në breadboard me drita LED dhe tela",
    description: "LED-i është një dritë e vogël elektronike. Lidhim dritat në qark dhe përdorim Arduino për të programuar një semafor.",
  },
  tinkerbot: {
    title: "TinkerBot", tone: "blue", image: "tinkerbot", alt: "Robot edukativ pranë një vije të zezë",
    description: "Një robot me rrota dhe sensorë. E programojmë të ndjekë një vijë të zezë ose të shmangë pengesat.",
  },
  arm: {
    title: "Krahu robotik", tone: "pink", image: "robotic-arm", alt: "Krah robotik edukativ që kap një kub të verdhë",
    description: "Një mekanizëm me nyje që lëvizin me motorë të vegjël. Me programim mund ta udhëzojmë të kapë një objekt dhe ta vendosë diku tjetër.",
  },
  python: {
    title: "Python", tone: "purple", design: "python",
    description: "Një gjuhë programimi që lexohet lehtë. Me të shkruajmë programe, për shembull një lojë ku duhet ta gjesh numrin e fshehur.",
  },
  scratch: {
    title: "Scratch", tone: "orange", design: "scratch",
    description: "Një mjedis programimi me blloqe që lidhen me njëri-tjetrin. Bashkojmë lëvizjen, tingullin dhe veprimet për të krijuar një animacion ose lojë.",
  },
  codeorg: {
    title: "Code.org", tone: "green", design: "codeorg",
    description: "Një platformë me ushtrime të udhëzuara për të mësuar programimin. Për shembull, vendosim komandat në radhë për ta nxjerrë personazhin nga labirinti.",
  },
  web: {
    title: "Zhvillimi i faqeve web", tone: "blue", design: "web",
    description: "Krijojmë një faqe me HTML për strukturën, CSS për pamjen dhe JavaScript për butonat e ndërveprimet.",
  },
};

const digitalShowcase = {
  python: `<pre class="code-art" aria-hidden="true"><span>loja.py</span><code><b>if</b> numri == sekreti:
    print(<i>"E gjete!"</i>)</code></pre>`,
  scratch: `<div class="block-art" aria-hidden="true"><span>kur nis loja</span><span>lëviz 10 hapa</span><span>thuaj “Përshëndetje!”</span></div>`,
  codeorg: `<div class="maze-art" aria-hidden="true"><span>●</span><span>→</span><span>↓</span><span class="wall"></span><span class="wall"></span><span>↓</span><span class="wall"></span><span>◎</span><span>←</span></div>`,
  web: `<div class="web-art" aria-hidden="true"><div>● ● ●</div><strong>Faqja ime</strong><p><span>HTML</span><span>CSS</span><span>JS</span></p></div>`,
};

const showcase = document.querySelector(".showcase");
const showcaseButtons = [...showcase.querySelectorAll("[data-showcase]")];
const showcaseVisual = document.querySelector("#showcase-visual");
const showcaseTitle = document.querySelector("#showcase-title");
const showcaseDescription = document.querySelector("#showcase-description");

function showTopic(button) {
  const topic = showcaseTopics[button.dataset.showcase];
  showcaseButtons.forEach(item => item.setAttribute("aria-pressed", String(item === button)));
  showcaseVisual.parentElement.dataset.tone = topic.tone;

  if (topic.image) {
    const image = new Image(750, 750);
    image.src = `assets/${topic.image}.webp`;
    image.alt = topic.alt;
    showcaseVisual.replaceChildren(image);
  } else {
    showcaseVisual.innerHTML = digitalShowcase[topic.design];
  }

  showcaseTitle.textContent = topic.title;
  showcaseDescription.textContent = topic.description;
}

showcaseButtons.forEach(button => button.addEventListener("click", () => showTopic(button)));
