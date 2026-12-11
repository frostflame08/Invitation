const modal = document.querySelector('#rsvpModal');
const form = document.querySelector('#rsvpForm');
const successMessage = document.querySelector('#successMessage');
const musicToggle = document.querySelector('#musicToggle');
const photoLightbox = document.querySelector('#photoLightbox');
const lightboxImage = document.querySelector('#lightboxImage');
const lightboxCaption = document.querySelector('#lightboxCaption');
const countdownElement = document.querySelector('#countdown');
const countdownMessage = document.querySelector('#countdownMessage');

function updateCountdown() {
  const targetTime = Date.parse(countdownElement.dataset.target);
  if (!Number.isFinite(targetTime)) {
    throw new Error('The wedding countdown has an invalid target date.');
  }

  const totalSeconds = Math.max(0, Math.floor((targetTime - Date.now()) / 1000));
  const values = {
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60
  };

  Object.entries(values).forEach(([unit, value]) => {
    const output = countdownElement.querySelector(`[data-countdown-${unit}]`);
    output.textContent = unit === 'days' ? String(value) : String(value).padStart(2, '0');
  });

  if (totalSeconds === 0) {
    countdownMessage.textContent = 'The day is here!';
  }
}

updateCountdown();
window.setInterval(updateCountdown, 1000);
let musicContext;
let musicBuffer;
let musicSource;
let musicGain;

function createWeddingMusicBuffer(context) {
  const beat = 60 / 58;
  const chords = [
    { bass: 45, notes: [52, 55, 59, 60] },
    { bass: 41, notes: [48, 52, 57, 60] },
    { bass: 48, notes: [52, 55, 59, 60] },
    { bass: 43, notes: [50, 55, 57, 60] },
    { bass: 45, notes: [52, 55, 59, 60] },
    { bass: 41, notes: [48, 52, 57, 60] },
    { bass: 48, notes: [52, 55, 59, 60] },
    { bass: 40, notes: [47, 52, 55, 59] }
  ];
  const melody = [
    [76, null, 72, null, 69, null, 72, null],
    [74, null, 72, null, 69, null, 67, null],
    [72, null, 76, null, 79, null, 76, null],
    [71, null, 74, null, 76, null, 74, null],
    [76, null, 72, null, 69, null, 72, null],
    [74, null, 72, null, 69, null, 72, null],
    [72, null, 76, null, 79, null, 76, null],
    [71, null, 69, null, 67, null, 64, null]
  ];
  const seconds = chords.length * 4 * beat;
  const buffer = context.createBuffer(1, context.sampleRate * seconds, context.sampleRate);
  const samples = buffer.getChannelData(0);
  const frequency = (note) => 440 * (2 ** ((note - 69) / 12));

  function addPianoNote(note, start, duration, volume) {
    const firstSample = Math.round(start * context.sampleRate);
    const sampleCount = Math.min(
      Math.round(duration * context.sampleRate),
      samples.length - firstSample
    );
    const pitch = frequency(note);

    for (let index = 0; index < sampleCount; index += 1) {
      const time = index / context.sampleRate;
      const attack = 1 - Math.exp(-time * 150);
      const fundamental = Math.sin(2 * Math.PI * pitch * time);
      const secondHarmonic = Math.sin(2 * Math.PI * pitch * 2 * time) * Math.exp(-time * 2.8);
      const thirdHarmonic = Math.sin(2 * Math.PI * pitch * 3 * time) * Math.exp(-time * 4.2);
      const envelope = attack * Math.exp(-time * 2.25);
      samples[firstSample + index] += volume * envelope * (
        fundamental + secondHarmonic * 0.32 + thirdHarmonic * 0.12
      );
    }
  }

  chords.forEach((chord, barIndex) => {
    const start = barIndex * 4 * beat;
    addPianoNote(chord.bass, start, beat * 2.8, 0.12);
    chord.notes.forEach((note, noteIndex) => {
      addPianoNote(note, start + noteIndex * beat * 0.72, beat * 1.75, 0.075);
    });
    melody[barIndex].forEach((note, noteIndex) => {
      if (note !== null) {
        addPianoNote(note, start + noteIndex * beat * 0.5, beat * 1.25, 0.105);
      }
    });
  });

  for (let index = 0; index < samples.length; index += 1) {
    samples[index] = Math.max(-1, Math.min(1, samples[index]));
  }

  return buffer;
}

function setMusicButton(playing) {
  musicToggle.setAttribute('aria-pressed', String(playing));
  musicToggle.setAttribute('aria-label', playing ? 'Pause the wedding piano music' : 'Play the wedding piano music');
}

function stopWeddingMusic() {
  if (!musicSource) return;

  const source = musicSource;
  const now = musicContext.currentTime;
  musicGain.gain.cancelScheduledValues(now);
  musicGain.gain.setTargetAtTime(0, now, 0.08);
  musicSource = null;
  musicGain = null;
  window.setTimeout(() => source.stop(), 350);
  setMusicButton(false);
}

function startMusicSource() {
  if (musicSource || musicContext.state !== 'running') return;

  const source = musicContext.createBufferSource();
  const gain = musicContext.createGain();
  source.buffer = musicBuffer;
  source.loop = true;
  gain.gain.setValueAtTime(0, musicContext.currentTime);
  gain.gain.linearRampToValueAtTime(0.34, musicContext.currentTime + 1.5);
  source.connect(gain);
  gain.connect(musicContext.destination);
  source.start();
  musicSource = source;
  musicGain = gain;
  setMusicButton(true);
}

async function startWeddingMusic(autoplay = false) {
  try {
    musicToggle.disabled = true;
    musicToggle.setAttribute('aria-label', 'Starting the wedding piano music');
    musicContext = musicContext || new AudioContext();
    musicBuffer = musicBuffer || createWeddingMusicBuffer(musicContext);
    const resumePromise = musicContext.resume();

    if (autoplay && musicContext.state !== 'running') {
      setMusicButton(false);
      resumePromise.then(startMusicSource).catch((error) => {
        setMusicButton(false);
        console.error('Unable to autoplay the wedding piano music.', error);
      });
      return;
    }

    await resumePromise;
    if (musicContext.state !== 'running') {
      setMusicButton(false);
      return;
    }
    startMusicSource();
  } catch (error) {
    if (autoplay) {
      setMusicButton(false);
      console.error('Unable to autoplay the wedding piano music.', error);
      return;
    }

    musicToggle.setAttribute('aria-label', 'Wedding piano music unavailable');
    console.error('Unable to play the wedding piano music.', error);
  } finally {
    musicToggle.disabled = false;
  }
}

musicToggle.addEventListener('click', () => {
  if (musicSource) {
    stopWeddingMusic();
    return;
  }

  startWeddingMusic();
});
startWeddingMusic(true);

function openModal() {
  modal.classList.add('open');
  modal.setAttribute('aria-hidden', 'false');
  modal.querySelector('input').focus();
}

function closeModal() {
  modal.classList.remove('open');
  modal.setAttribute('aria-hidden', 'true');
}

document.querySelectorAll('[data-open-rsvp]').forEach((button) => button.addEventListener('click', openModal));
document.querySelector('[data-close-rsvp]').addEventListener('click', closeModal);
modal.addEventListener('click', (event) => {
  if (event.target === modal) closeModal();
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    if (photoLightbox.open) photoLightbox.close();
    if (modal.classList.contains('open')) closeModal();
  }
});

document.querySelectorAll('[data-lightbox]').forEach((button) => {
  button.addEventListener('click', () => {
    const image = button.querySelector('img');
    lightboxImage.src = image.currentSrc || image.src;
    lightboxImage.alt = image.alt;
    lightboxCaption.textContent = button.dataset.caption
      || button.closest('figure').querySelector('figcaption').textContent;
    photoLightbox.showModal();
  });
});

document.querySelector('.lightbox-close').addEventListener('click', () => photoLightbox.close());
photoLightbox.addEventListener('click', (event) => {
  if (event.target === photoLightbox) photoLightbox.close();
});

form.addEventListener('submit', (event) => {
  event.preventDefault();
  form.style.display = 'none';
  successMessage.classList.add('show');
});

document.querySelector('#calendarBtn').addEventListener('click', () => {
  const eventStart = new Date(countdownElement.dataset.target);
  const toCalendarDate = (date) => date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const escapeCalendarText = (text) => text
    .replace(/\\/g, '\\\\')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;')
    .replace(/\r?\n/g, '\\n');
  const eventDetails = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Jethro and Juliette//Wedding Invitation//EN',
    'BEGIN:VEVENT',
    `DTSTAMP:${toCalendarDate(new Date())}`,
    `DTSTART:${toCalendarDate(eventStart)}`,
    'SUMMARY:Jethro & Juliette - Wedding',
    `LOCATION:${escapeCalendarText('Brewing Point, Quezon City')}`,
    `DESCRIPTION:${escapeCalendarText('Wedding celebration at 3:00 PM Philippine Time.')}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'TRIGGER:-PT1H',
    `DESCRIPTION:${escapeCalendarText('Wedding ceremony starts at 3:00 PM Philippine Time.')}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR'
  ].join('\n');
  const blob = new Blob([eventDetails], { type: 'text/calendar;charset=utf-8' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = 'jethro-and-juliette-wedding.ics';
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
});

if ('IntersectionObserver' in window) {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.14, rootMargin: '0px 0px -24px 0px' });

  document.querySelectorAll(
    '.section-heading, .story-photo, .story-copy, .invitation-card, .event-card, .countdown-wrap, .countdown-unit, .gallery-photo, .closing > *'
  ).forEach((element, index) => {
    element.classList.add('reveal-on-scroll');
    element.style.setProperty('--reveal-delay', `${(index % 4) * 90}ms`);
    revealObserver.observe(element);
  });
}

const weddingCollage = document.querySelector('[data-wedding-collage]');
if (weddingCollage && 'IntersectionObserver' in window) {
  const collageObserver = new IntersectionObserver((entries) => {
    if (entries.some((entry) => entry.isIntersecting)) {
      collageObserver.disconnect();
      weddingCollage.classList.add('is-visible');
    }
  }, { threshold: 0.15 });

  collageObserver.observe(weddingCollage);
} else if (weddingCollage) {
  weddingCollage.classList.add('is-visible');
}

const scrollProgress = document.querySelector('#scrollProgress');
const galleryPhotos = document.querySelectorAll('.gallery-photo');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let scrollAnimationFrame = null;

function updateScrollMotion() {
  if (scrollAnimationFrame !== null) return;

  scrollAnimationFrame = window.requestAnimationFrame(() => {
    scrollAnimationFrame = null;
    const scrollableDistance = document.documentElement.scrollHeight - window.innerHeight;
    const progress = scrollableDistance > 0 ? window.scrollY / scrollableDistance : 0;
    scrollProgress.style.transform = `scaleX(${Math.max(0, Math.min(1, progress))})`;

    galleryPhotos.forEach((photo) => {
      if (reducedMotion.matches) {
        photo.style.setProperty('--scroll-shift', '0px');
        return;
      }

      const bounds = photo.getBoundingClientRect();
      const distanceFromCenter = (bounds.top + bounds.height / 2 - window.innerHeight / 2) / window.innerHeight;
      const shift = Math.max(-1, Math.min(1, distanceFromCenter)) * -10;
      photo.style.setProperty('--scroll-shift', `${shift.toFixed(2)}px`);
    });
  });
}

window.addEventListener('scroll', updateScrollMotion, { passive: true });
window.addEventListener('resize', updateScrollMotion);
window.addEventListener('load', updateScrollMotion, { once: true });
updateScrollMotion();
