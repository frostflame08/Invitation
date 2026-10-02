const modal = document.querySelector('#rsvpModal');
const form = document.querySelector('#rsvpForm');
const successMessage = document.querySelector('#successMessage');
const weddingMusic = document.querySelector('#weddingMusic');
const musicToggle = document.querySelector('#musicToggle');
const musicLabel = document.querySelector('#musicLabel');

musicToggle.addEventListener('click', async () => {
  if (weddingMusic.paused) {
    try {
      await weddingMusic.play();
    } catch {
      musicLabel.textContent = 'Music unavailable';
      musicToggle.setAttribute('aria-label', 'Wedding music could not be played');
    }
    return;
  }

  weddingMusic.pause();
});

weddingMusic.addEventListener('play', () => {
  musicLabel.textContent = 'Music on';
  musicToggle.setAttribute('aria-pressed', 'true');
  musicToggle.setAttribute('aria-label', 'Pause wedding music');
});

weddingMusic.addEventListener('pause', () => {
  musicLabel.textContent = 'Music off';
  musicToggle.setAttribute('aria-pressed', 'false');
  musicToggle.setAttribute('aria-label', 'Play wedding music');
});

const revealElements = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window) {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });
  revealElements.forEach((element) => revealObserver.observe(element));
} else {
  revealElements.forEach((element) => element.classList.add('is-visible'));
}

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
  if (event.key === 'Escape' && modal.classList.contains('open')) closeModal();
});

form.addEventListener('submit', (event) => {
  event.preventDefault();
  form.style.display = 'none';
  successMessage.classList.add('show');
});

document.querySelector('#calendarBtn').addEventListener('click', () => {
  const eventDetails = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'BEGIN:VEVENT',
    'DTSTART;VALUE=DATE:20240603',
    'DTEND;VALUE=DATE:20240604',
    'SUMMARY:Jethro & Juliette - Civil Wedding',
    'LOCATION:Brewing Point Neighborhood Cafe',
    'DESCRIPTION:Photo and video: Urban Dream Studios. Venue and catering: Brewing Point Neighborhood Cafe. Photobooth: Marlly Photobooth.',
    'END:VEVENT',
    'END:VCALENDAR'
  ].join('\n');
  const blob = new Blob([eventDetails], { type: 'text/calendar;charset=utf-8' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = 'jethro-and-juliette-civil-wedding.ics';
  link.click();
  URL.revokeObjectURL(link.href);
});
