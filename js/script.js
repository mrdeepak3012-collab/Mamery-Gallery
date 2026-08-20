/* =========================================================
   Bloom Gallery — script.js
   Handles: gallery rendering, category filtering (no reload),
   image upload, a canvas-based photo filter editor, and a
   lightbox with Next / Previous / Close + keyboard nav.
   ========================================================= */

(function () {
  'use strict';

  /* ---------------------------------------------------------
     1. Starting image data
     Each entry maps to one file inside assets/images/.
     Uploaded photos are appended to this same array at runtime.
  --------------------------------------------------------- */
  const STARTER_IMAGES = [
    { src: 'assets/1.jpeg', category: 'nature', title: 'Morning Dew' },
    { src: 'assets/2.jpeg', category: 'nature', title: 'Forest Canopy' },
    { src: 'assets/3.jpeg', category: 'nature', title: 'Wild Meadow' },
    { src: 'assets/4.jpeg', category: 'travel', title: 'Coastal Road' },
    { src: 'assets/5.jpeg', category: 'travel', title: 'Mountain Pass' },
    { src: 'assets/6.jpeg', category: 'travel', title: 'City Lights' },
    { src: 'assets/7.jpeg', category: 'food', title: 'Citrus Bowl' },
    { src: 'assets/8.jpeg', category: 'food', title: 'Warm Bread' },
    { src: 'assets/9.jpeg', category: 'architecture', title: 'Glass Facade' },
    { src: 'assets/10.jpeg', category: 'architecture', title: 'Stone Arches' },
    { src: 'assets/11.jpeg', category: 'architecture', title: 'Rooftop Line' }
  ];

  let nextId = 0;
  const IMAGES = STARTER_IMAGES.map((item) => Object.assign({
    id: nextId++,
    originalSrc: item.src, // untouched source, used as the base for every edit
    uploaded: false,
    filters: null          // saved filter values once a photo has been edited
  }, item));

  /* ---------------------------------------------------------
     2. Filter (adjustment) engine — shared by the editor UI
        and the final "bake into pixels" save step.
  --------------------------------------------------------- */
  const DEFAULT_ADJUSTMENTS = {
    brightness: 100, contrast: 100, saturation: 100,
    grayscale: 0, sepia: 0, blur: 0, invert: 0
  };

  const SLIDER_CONFIG = [
    { key: 'brightness', label: 'Brightness', min: 0, max: 200, unit: '%' },
    { key: 'contrast', label: 'Contrast', min: 0, max: 200, unit: '%' },
    { key: 'saturation', label: 'Saturation', min: 0, max: 200, unit: '%' },
    { key: 'grayscale', label: 'Grayscale', min: 0, max: 100, unit: '%' },
    { key: 'sepia', label: 'Sepia', min: 0, max: 100, unit: '%' },
    { key: 'invert', label: 'Invert', min: 0, max: 100, unit: '%' },
    { key: 'blur', label: 'Blur', min: 0, max: 8, unit: 'px' }
  ];

  const PRESETS = [
    { name: 'Original', values: {} },
    { name: 'Noir', values: { grayscale: 100, contrast: 112, brightness: 104 } },
    { name: 'Sepia Tone', values: { sepia: 80, saturation: 118, brightness: 102 } },
    { name: 'Vivid', values: { saturation: 160, contrast: 114, brightness: 103 } },
    { name: 'Fade', values: { contrast: 88, saturation: 66, brightness: 108 } },
    { name: 'Soft Blur', values: { blur: 2, brightness: 103, contrast: 95 } }
  ];

  function buildFilterString(a) {
    return `brightness(${a.brightness}%) contrast(${a.contrast}%) saturate(${a.saturation}%) ` +
           `grayscale(${a.grayscale}%) sepia(${a.sepia}%) invert(${a.invert}%) blur(${a.blur}px)`;
  }

  /* ---------------------------------------------------------
     3. Cache DOM references
  --------------------------------------------------------- */
  const galleryGrid = document.getElementById('galleryGrid');
  const galleryEmpty = document.getElementById('galleryEmpty');
  const filterButtons = document.querySelectorAll('.filter-btn');

  const uploadTrigger = document.getElementById('uploadTrigger');
  const uploadInput = document.getElementById('uploadInput');

  const lightbox = document.getElementById('lightbox');
  const lightboxBackdrop = document.getElementById('lightboxBackdrop');
  const lightboxImage = document.getElementById('lightboxImage');
  const lightboxTitle = document.getElementById('lightboxTitle');
  const lightboxCount = document.getElementById('lightboxCount');
  const lightboxClose = document.getElementById('lightboxClose');
  const lightboxPrev = document.getElementById('lightboxPrev');
  const lightboxNext = document.getElementById('lightboxNext');

  const editor = document.getElementById('editor');
  const editorBackdrop = document.getElementById('editorBackdrop');
  const editorTitle = document.getElementById('editorTitle');
  const editorCanvas = document.getElementById('editorCanvas');
  const editorPresets = document.getElementById('editorPresets');
  const editorSliders = document.getElementById('editorSliders');
  const editorClose = document.getElementById('editorClose');
  const editorReset = document.getElementById('editorReset');
  const editorCancel = document.getElementById('editorCancel');
  const editorSave = document.getElementById('editorSave');

  /* ---------------------------------------------------------
     4. Gallery state
  --------------------------------------------------------- */
  let activeFilter = 'all';
  let visibleImages = IMAGES.slice();
  let currentIndex = -1;
  let lastFocusedElement = null;

  /* ---------------------------------------------------------
     5. Render the gallery grid for the active filter
  --------------------------------------------------------- */
  function renderGallery() {
    visibleImages = activeFilter === 'all'
      ? IMAGES.slice()
      : IMAGES.filter((img) => img.category === activeFilter);

    galleryGrid.innerHTML = '';
    const fragment = document.createDocumentFragment();

    // The upload tile always sits first, on "All" and "My Uploads" views.
    if (activeFilter === 'all' || activeFilter === 'uploads') {
      fragment.appendChild(buildDropzoneTile());
    }

    if (visibleImages.length === 0) {
      galleryEmpty.hidden = false;
      galleryEmpty.textContent = activeFilter === 'uploads'
        ? 'No uploads yet — add your own photos above.'
        : 'No photographs in this category yet.';
    } else {
      galleryEmpty.hidden = true;
    }

    visibleImages.forEach((img, index) => {
      fragment.appendChild(buildCard(img, index));
    });

    galleryGrid.appendChild(fragment);
  }

  function buildCard(img, index) {
    const card = document.createElement('div');
    card.className = 'card';
    card.dataset.category = img.category;
    card.style.animationDelay = `${index * 35}ms`;

    const open = document.createElement('button');
    open.type = 'button';
    open.className = 'card__open';
    open.setAttribute('aria-label', `Open ${img.title} (${img.category}) in image viewer`);
    open.innerHTML = `
      <img class="card__image" src="${img.src}" alt="${img.title}" loading="lazy">
      <span class="card__veil" aria-hidden="true"></span>
      <span class="card__info">
        <span class="card__title">${img.title}</span>
        <span class="card__category">${img.category}${img.filters ? ' · edited' : ''}</span>
      </span>
    `;
    open.addEventListener('click', () => openLightbox(index, open));

    const dot = document.createElement('span');
    dot.className = 'card__dot';
    dot.setAttribute('aria-hidden', 'true');

    const actions = document.createElement('div');
    actions.className = 'card__actions';

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'card__action card__action--edit';
    editBtn.setAttribute('aria-label', `Edit ${img.title}`);
    editBtn.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M4 20L4.6 16.7L15.6 5.7C16 5.3 16.6 5.3 17 5.7L18.3 7C18.7 7.4 18.7 8 18.3 8.4L7.3 19.4L4 20Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" fill="none"/><path d="M14 7.5L16.5 10" stroke="currentColor" stroke-width="1.6"/></svg>';
    editBtn.addEventListener('click', (event) => {
      event.stopPropagation();
      openEditor(img.id);
    });
    actions.appendChild(editBtn);

    if (img.uploaded) {
      const deleteBtn = document.createElement('button');
      deleteBtn.type = 'button';
      deleteBtn.className = 'card__action card__action--delete';
      deleteBtn.setAttribute('aria-label', `Delete ${img.title}`);
      deleteBtn.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M5 7H19M9 7V5C9 4.4 9.4 4 10 4H14C14.6 4 15 4.4 15 5V7M17 7L16.3 19C16.2 19.6 15.7 20 15.1 20H8.9C8.3 20 7.8 19.6 7.7 19L7 7" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>';
      deleteBtn.addEventListener('click', (event) => {
        event.stopPropagation();
        deleteUpload(img.id);
      });
      actions.appendChild(deleteBtn);
    }

    card.append(open, dot, actions);
    return card;
  }

  function buildDropzoneTile() {
    const zone = document.createElement('button');
    zone.type = 'button';
    zone.className = 'dropzone';
    zone.id = 'dropzoneTile';
    zone.setAttribute('aria-label', 'Upload photos to the gallery');
    zone.innerHTML = `
      <span class="dropzone__icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="20" height="20"><path d="M12 16V4M12 4L7 9M12 4L17 9" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M4 16V18C4 19.1 4.9 20 6 20H18C19.1 20 20 19.1 20 18V16" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/></svg>
      </span>
      <span class="dropzone__title">Add your own photo</span>
      <span class="dropzone__hint">Click or drag &amp; drop an image</span>
    `;
    zone.addEventListener('click', () => uploadInput.click());
    zone.addEventListener('dragover', (event) => {
      event.preventDefault();
      zone.classList.add('is-dragover');
    });
    zone.addEventListener('dragleave', () => zone.classList.remove('is-dragover'));
    zone.addEventListener('drop', (event) => {
      event.preventDefault();
      zone.classList.remove('is-dragover');
      handleFiles(event.dataTransfer.files);
    });
    return zone;
  }

  /* ---------------------------------------------------------
     6. Category filtering (no page reload)
  --------------------------------------------------------- */
  function setActiveFilter(filterValue) {
    activeFilter = filterValue;
    filterButtons.forEach((btn) => {
      const isActive = btn.dataset.filter === filterValue;
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-pressed', String(isActive));
    });
    renderGallery();
  }

  filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => setActiveFilter(btn.dataset.filter));
  });

  /* ---------------------------------------------------------
     7. Upload handling
  --------------------------------------------------------- */
  uploadTrigger.addEventListener('click', () => uploadInput.click());
  uploadInput.addEventListener('change', (event) => {
    handleFiles(event.target.files);
    uploadInput.value = ''; // allow re-selecting the same file later
  });

  function handleFiles(fileList) {
    const files = Array.from(fileList || []).filter((file) => file.type.startsWith('image/'));
    if (files.length === 0) return;

    let loaded = 0;
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const dataUrl = event.target.result;
        IMAGES.push({
          id: nextId++,
          src: dataUrl,
          originalSrc: dataUrl,
          category: 'uploads',
          title: cleanFileName(file.name),
          uploaded: true,
          filters: null
        });
        loaded += 1;
        if (loaded === files.length) {
          setActiveFilter('uploads'); // jump to Uploads so the new photos are visible
        }
      };
      reader.readAsDataURL(file);
    });
  }

  function cleanFileName(name) {
    const withoutExtension = name.replace(/\.[^/.]+$/, '');
    const spaced = withoutExtension.replace(/[-_]+/g, ' ').trim();
    return spaced.length > 0
      ? spaced.charAt(0).toUpperCase() + spaced.slice(1)
      : 'Untitled photo';
  }

  function deleteUpload(id) {
    const index = IMAGES.findIndex((img) => img.id === id);
    if (index === -1) return;
    IMAGES.splice(index, 1);
    renderGallery();
  }

  /* ---------------------------------------------------------
     8. Lightbox: open / close / navigate
  --------------------------------------------------------- */
  function openLightbox(index, triggerEl) {
    currentIndex = index;
    lastFocusedElement = triggerEl || document.activeElement;
    updateLightboxContent();

    lightbox.hidden = false;
    document.body.style.overflow = 'hidden';
    lightboxClose.focus();

    document.addEventListener('keydown', handleKeydown);
  }

  function closeLightbox() {
    lightbox.hidden = true;
    document.body.style.overflow = '';
    document.removeEventListener('keydown', handleKeydown);

    if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') {
      lastFocusedElement.focus();
    }
  }

  function showNext() {
    if (visibleImages.length === 0) return;
    currentIndex = (currentIndex + 1) % visibleImages.length;
    updateLightboxContent();
  }

  function showPrev() {
    if (visibleImages.length === 0) return;
    currentIndex = (currentIndex - 1 + visibleImages.length) % visibleImages.length;
    updateLightboxContent();
  }

  function updateLightboxContent() {
    const img = visibleImages[currentIndex];
    if (!img) return;
    lightboxImage.src = img.src;
    lightboxImage.alt = img.title;
    lightboxTitle.textContent = img.title;
    lightboxCount.textContent = `${currentIndex + 1} / ${visibleImages.length}`;
  }

  function handleKeydown(event) {
    if (!editor.hidden) {
      if (event.key === 'Escape') closeEditor();
      return;
    }
    switch (event.key) {
      case 'Escape': closeLightbox(); break;
      case 'ArrowRight': showNext(); break;
      case 'ArrowLeft': showPrev(); break;
      default: break;
    }
  }

  lightboxClose.addEventListener('click', closeLightbox);
  lightboxNext.addEventListener('click', showNext);
  lightboxPrev.addEventListener('click', showPrev);
  lightboxBackdrop.addEventListener('click', closeLightbox);

  /* ---------------------------------------------------------
     9. Photo editor — presets + sliders, rendered to a canvas
  --------------------------------------------------------- */
  let editingImage = null;
  let editorDraft = Object.assign({}, DEFAULT_ADJUSTMENTS);
  let editorSourceEl = null; // the loaded <img> used as the canvas draw source

  function openEditor(id) {
    editingImage = IMAGES.find((img) => img.id === id);
    if (!editingImage) return;

    editorDraft = Object.assign({}, DEFAULT_ADJUSTMENTS, editingImage.filters || {});
    editorTitle.textContent = `Edit "${editingImage.title}"`;

    buildEditorControls();

    const sourceImg = new Image();
    sourceImg.onload = () => {
      editorSourceEl = sourceImg;
      const maxWidth = 720;
      const scale = Math.min(1, maxWidth / sourceImg.naturalWidth);
      editorCanvas.width = Math.round(sourceImg.naturalWidth * scale);
      editorCanvas.height = Math.round(sourceImg.naturalHeight * scale);
      drawEditorCanvas();
    };
    sourceImg.src = editingImage.originalSrc;

    editor.hidden = false;
    document.body.style.overflow = 'hidden';
    editorClose.focus();
    document.addEventListener('keydown', handleKeydown);
  }

  function closeEditor() {
    editor.hidden = true;
    document.body.style.overflow = lightbox.hidden ? '' : 'hidden';
    editingImage = null;
    editorSourceEl = null;
  }

  function drawEditorCanvas() {
    if (!editorSourceEl) return;
    const ctx = editorCanvas.getContext('2d');
    ctx.clearRect(0, 0, editorCanvas.width, editorCanvas.height);
    ctx.filter = buildFilterString(editorDraft);
    ctx.drawImage(editorSourceEl, 0, 0, editorCanvas.width, editorCanvas.height);
    ctx.filter = 'none';
  }

  function buildEditorControls() {
    // Presets
    editorPresets.innerHTML = '';
    PRESETS.forEach((preset) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'preset-btn';
      btn.textContent = preset.name;
      btn.addEventListener('click', () => {
        editorDraft = Object.assign({}, DEFAULT_ADJUSTMENTS, preset.values);
        syncSlidersFromDraft();
        drawEditorCanvas();
        highlightActivePreset(btn);
      });
      editorPresets.appendChild(btn);
    });

    // Sliders
    editorSliders.innerHTML = '';
    SLIDER_CONFIG.forEach((cfg) => {
      const row = document.createElement('div');
      row.className = 'slider-row';

      const label = document.createElement('label');
      label.textContent = cfg.label;
      label.setAttribute('for', `slider-${cfg.key}`);

      const input = document.createElement('input');
      input.type = 'range';
      input.id = `slider-${cfg.key}`;
      input.min = cfg.min;
      input.max = cfg.max;
      input.value = editorDraft[cfg.key];
      input.dataset.key = cfg.key;

      const output = document.createElement('output');
      output.textContent = `${editorDraft[cfg.key]}${cfg.unit}`;

      input.addEventListener('input', () => {
        editorDraft[cfg.key] = Number(input.value);
        output.textContent = `${input.value}${cfg.unit}`;
        drawEditorCanvas();
        highlightActivePreset(null);
      });

      row.append(label, input, output);
      editorSliders.appendChild(row);
    });
  }

  function syncSlidersFromDraft() {
    SLIDER_CONFIG.forEach((cfg) => {
      const input = document.getElementById(`slider-${cfg.key}`);
      if (!input) return;
      input.value = editorDraft[cfg.key];
      input.nextElementSibling.textContent = `${editorDraft[cfg.key]}${cfg.unit}`;
    });
  }

  function highlightActivePreset(activeBtn) {
    editorPresets.querySelectorAll('.preset-btn').forEach((btn) => {
      btn.classList.toggle('is-active', btn === activeBtn);
    });
  }

  editorReset.addEventListener('click', () => {
    editorDraft = Object.assign({}, DEFAULT_ADJUSTMENTS);
    syncSlidersFromDraft();
    drawEditorCanvas();
    highlightActivePreset(editorPresets.querySelector('.preset-btn'));
  });

  editorCancel.addEventListener('click', closeEditor);
  editorClose.addEventListener('click', closeEditor);
  editorBackdrop.addEventListener('click', closeEditor);

  editorSave.addEventListener('click', () => {
    if (!editingImage) return;
    drawEditorCanvas(); // ensure the canvas reflects the latest draft
    const dataUrl = editorCanvas.toDataURL('image/png');
    editingImage.src = dataUrl;
    editingImage.filters = Object.assign({}, editorDraft);
    closeEditor();
    renderGallery();
    if (!lightbox.hidden) updateLightboxContent();
  });

  /* ---------------------------------------------------------
     10. Init
  --------------------------------------------------------- */
  setActiveFilter('all');
})();
