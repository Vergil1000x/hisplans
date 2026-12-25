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
let cachedData = null;

// Read build-time detected background image config (zero 404 console errors)
async function loadOptionalBackground() {
  try {
    const res = await fetch('./bg-config.json', { cache: 'no-cache' });
    if (!res.ok) return;
    const { url } = await res.json();
    if (!url) return;

    const img = new Image();
    img.onload = () => {
      bgLayer.style.backgroundImage = `url('${url}')`;
      bgLayer.classList.add('has-image');
    };
    img.src = url;
  } catch {
    // Keep clean white fallback
  }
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

  revealWrap.inert = false;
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
  revealWrap.inert = true;
});

hydrateJakartaIndices();
loadOptionalBackground();
