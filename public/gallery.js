(() => {
  const sections = {
    galeria: "Nxënësit në punë",
    ambienti: "Brenda akademisë",
    certifikimet: "Certifikimet e nxënësve",
  };
  const viewer = document.querySelector("#gallery-viewer");
  const viewerTitle = document.querySelector("#gallery-photo-title");
  const viewerImage = document.querySelector("#gallery-large-image");
  const viewerResult = document.querySelector("#gallery-photo-result");
  const viewerCount = document.querySelector("#gallery-count");
  const previous = document.querySelector("#gallery-previous");
  const next = document.querySelector("#gallery-next");
  const editor = document.querySelector("#gallery-editor");
  const form = document.querySelector("#gallery-upload-form");
  const filesInput = document.querySelector("#gallery-files");
  const captionInput = document.querySelector("#gallery-caption");
  const resultInput = document.querySelector("#gallery-result");
  const status = document.querySelector("#gallery-upload-status");
  const editTitle = document.querySelector("#gallery-editor-title");
  const resultField = document.querySelector("#gallery-result-field");
  const closeEditor = editor.querySelector(".close");
  const save = form.querySelector('button[type="submit"]');
  const maxPerUpload = 10;
  let activeSection;
  let currentPhoto = 0;
  let galleryPhotos = [];
  let pending = [];
  let saving = false;

  async function galleryRequest(path, options) {
    const response = await fetch(path, options);
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || "Provo përsëri.");
    return payload;
  }

  function showPhoto(index) {
    currentPhoto = index;
    const photo = galleryPhotos[index];
    viewerTitle.textContent = photo.caption;
    viewerImage.src = photo.src;
    viewerImage.alt = photo.alt;
    viewerResult.textContent = photo.result;
    viewerResult.hidden = !photo.result;
    viewerCount.textContent = `${index + 1} / ${galleryPhotos.length}`;
    previous.disabled = index === 0;
    next.disabled = index === galleryPhotos.length - 1;
  }

  function movePhoto(offset) {
    const index = currentPhoto + offset;
    if (index >= 0 && index < galleryPhotos.length) showPhoto(index);
  }

  function makeZoomable(image, caption, result = "") {
    const section = image.closest("section").id;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "gallery-zoom";
    button.setAttribute("aria-label", `Zmadho foton · ${caption}`);
    button.photo = { src: image.src, alt: image.alt, caption, result };
    image.before(button);
    button.append(image);
    button.addEventListener("click", () => {
      galleryPhotos = [...document.querySelectorAll(`#${section} .gallery-zoom`)].map(item => item.photo);
      showPhoto(galleryPhotos.indexOf(button.photo));
      viewer.showModal();
    });
  }

  for (const image of document.querySelectorAll("[data-gallery-grid] figure img, [data-gallery-photo]")) {
    const caption = image.closest("figure")?.querySelector("figcaption")?.textContent || sections.ambienti;
    makeZoomable(image, caption);
  }

  function appendPhoto(section, photo) {
    const grid = document.querySelector(`[data-gallery-grid="${section}"]`);
    if ([...grid.querySelectorAll(".gallery-zoom")].some(button => new URL(button.photo.src).pathname === photo.src)) return;
    const card = document.createElement("figure");
    card.className = "photo-card photo-purple gallery-added-photo";
    const image = new Image();
    image.src = photo.src;
    image.alt = photo.caption || `Fotografi nga seksioni ${sections[section]}`;
    image.loading = "lazy";
    const label = document.createElement("figcaption");
    const caption = document.createElement("strong");
    caption.textContent = photo.caption || sections[section];
    label.append(caption);
    if (photo.result) {
      const result = document.createElement("p");
      result.textContent = photo.result;
      label.append(result);
    }
    card.append(image, label);
    grid.append(card);
    makeZoomable(image, caption.textContent, photo.result);
  }

  async function loadPhotos(section) {
    const grid = document.querySelector(`[data-gallery-grid="${section}"]`);
    const more = document.createElement("button");
    more.type = "button";
    more.className = "button light gallery-more";
    more.hidden = true;
    grid.after(more);
    let cursor = "";
    async function loadPage() {
      more.disabled = true;
      try {
        const query = new URLSearchParams({ section, cursor });
        const page = await galleryRequest(`/api/galeria?${query}`);
        page.photos.forEach(photo => appendPhoto(section, photo));
        cursor = page.next || "";
        more.hidden = !cursor;
        more.textContent = "Shiko më shumë foto";
      } catch {
        more.hidden = false;
        more.textContent = "Provo t’i ngarkosh fotot përsëri";
      } finally {
        more.disabled = false;
      }
    }
    more.addEventListener("click", loadPage);
    await loadPage();
  }

  async function prepareImage(file) {
    const bitmap = await createImageBitmap(file);
    try {
      const scale = Math.min(1, 1440 / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      return await new Promise((resolve, reject) => {
        canvas.toBlob(blob => {
          if (blob?.type === "image/webp") resolve(blob);
          else reject(new Error("Fotografia nuk mund të përgatitet në këtë shfletues."));
        }, "image/webp", 0.82);
      });
    } finally {
      bitmap.close();
    }
  }

  previous.addEventListener("click", () => movePhoto(-1));
  next.addEventListener("click", () => movePhoto(1));
  viewer.addEventListener("keydown", event => {
    if (event.key === "ArrowLeft") movePhoto(-1);
    if (event.key === "ArrowRight") movePhoto(1);
  });

  closeEditor.addEventListener("click", () => editor.close());
  editor.addEventListener("cancel", event => { if (saving) event.preventDefault(); });

  document.querySelectorAll("[data-gallery-upload]").forEach(button => {
    button.addEventListener("click", () => {
      activeSection = button.dataset.galleryUpload;
      editTitle.textContent = `Shto foto · ${sections[activeSection]}`;
      resultField.hidden = activeSection === "ambienti";
      form.reset();
      pending = [];
      status.textContent = "";
      editor.showModal();
    });
  });

  filesInput.addEventListener("change", () => {
    pending = [...filesInput.files].map(file => ({ file, id: crypto.randomUUID(), done: false }));
    status.textContent = "";
  });

  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (saving) return;
    if (!pending.length || pending.length > maxPerUpload) {
      status.textContent = "Zgjidh nga një deri në 10 foto.";
      return;
    }
    const caption = captionInput.value.trim();
    const result = resultField.hidden ? "" : resultInput.value.trim();
    const controls = [filesInput, captionInput, resultInput, save, closeEditor];
    saving = true;
    controls.forEach(control => { control.disabled = true; });
    try {
      for (const item of pending) {
        if (item.done) continue;
        status.textContent = `Duke ruajtur ${pending.filter(photo => photo.done).length + 1} nga ${pending.length}…`;
        const image = await prepareImage(item.file);
        const query = new URLSearchParams({ section: activeSection, id: item.id, caption, result });
        const photo = await galleryRequest(`/api/galeria?${query}`, { method: "POST", body: image });
        item.done = true;
        appendPhoto(activeSection, photo);
      }
      status.textContent = pending.length === 1 ? "Fotografia u ruajt." : `U ruajtën ${pending.length} foto.`;
      form.reset();
      pending = [];
    } catch (error) {
      const completed = pending.filter(item => item.done).length;
      status.textContent = `U ruajtën ${completed} nga ${pending.length} foto. ${error.message} Shtyp «Ruaj fotot» për të vazhduar.`;
    } finally {
      saving = false;
      controls.forEach(control => { control.disabled = false; });
    }
  });

  Object.keys(sections).forEach(loadPhotos);
  galleryRequest("/api/galeria/akses").then(({ editable }) => {
    if (editable) document.querySelectorAll("[data-gallery-upload]").forEach(button => { button.hidden = false; });
  }).catch(() => {});
})();
