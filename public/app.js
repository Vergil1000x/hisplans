const bgLayer = document.getElementById('bgLayer');
const revealBtn = document.getElementById('revealBtn');
const btnLabel = document.getElementById('btnLabel');
const errorText = document.getElementById('errorText');
const revealWrap = document.getElementById('revealWrap');
const birthdayBanner = document.getElementById('birthdayBanner');
const birthdayNote = document.getElementById('birthdayNote');
const devotionalMessage = document.getElementById('devotionalMessage');
const verseText = document.getElementById('verseText');
const verseRef = document.getElementById('verseRef');
const closeBtn = document.getElementById('closeBtn');
const cornerDate = document.getElementById('cornerDate');
const dayPill = document.getElementById('dayPill');
const spelledDate = document.getElementById('spelledDate');

const DEFAULT_BTN_TEXT = btnLabel.textContent.trim();
const BG_EXTENSIONS = ['webp', 'avif', 'jpg', 'jpeg', 'png', 'gif', 'svg', 'bmp'];
let cachedData = null;

// Automatically detect background_img.<ext> in public/ and fall back to white if none exists
function loadOptionalBackground() {
  let index = 0;

  function tryNext() {
    if (index >= BG_EXTENSIONS.length) return;
    const ext = BG_EXTENSIONS[index++];
    const url = `./background_img.${ext}`;
    const img = new Image();

    img.onload = () => {
      bgLayer.style.backgroundImage = `url('${url}')`;
      bgLayer.classList.add('has-image');
    };
    img.onerror = tryNext;
    img.src = url;
  }

  tryNext();
}

function hydrateJakartaIndices() {
  const now = new Date();
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Jakarta',
      month: '2-digit',
      day: '2-digit',
      year: 'numeric',
    })
      .formatToParts(now)
      .map((p) => [p.type, p.value])
  );

  cornerDate.textContent = `${parts.month} · ${parts.day}`;
  dayPill.textContent = parts.day;
  spelledDate.textContent = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Jakarta',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })
    .format(now)
    .toLowerCase();
}

function renderNote(data) {
  devotionalMessage.textContent = data.message || '';
  verseText.textContent = data.verseText ? `“${data.verseText}”` : '';
  verseRef.textContent = data.verseReference || '';

  if (data.isBirthday) {
    birthdayBanner.hidden = false;
    birthdayNote.textContent =
      data.birthdayNote ||
      'May this new year bring you quiet joy, deep peace, and abundant grace.';
  } else {
    birthdayBanner.hidden = true;
  }

  revealWrap.setAttribute('aria-hidden', 'false');
  document.body.classList.add('revealed');
}

revealBtn.addEventListener('click', async () => {
  errorText.hidden = true;

  if (cachedData) {
    renderNote(cachedData);
    return;
  }

  revealBtn.disabled = true;
  btnLabel.textContent = 'Preparing today’s note...';

  try {
    const res = await fetch('/api/daily', {
      headers: { Accept: 'application/json' },
    });
    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      throw new Error(data.error || 'Could not load today’s note right now.');
    }

    cachedData = data;
    renderNote(data);
  } catch (err) {
    errorText.textContent = err.message || 'Could not load today’s note. Please try again.';
    errorText.hidden = false;
  } finally {
    revealBtn.disabled = false;
    btnLabel.textContent = DEFAULT_BTN_TEXT;
  }
});

closeBtn.addEventListener('click', () => {
  document.body.classList.remove('revealed');
  revealWrap.setAttribute('aria-hidden', 'true');
});

hydrateJakartaIndices();
loadOptionalBackground();
