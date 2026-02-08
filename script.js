const navLinks = document.querySelectorAll('.nav-links a');
const menuToggle = document.querySelector('.menu-toggle');
const navContainer = document.querySelector('.nav-links');

if (menuToggle && navContainer) {
  menuToggle.addEventListener('click', () => {
    const isOpen = navContainer.classList.toggle('open');
    menuToggle.setAttribute('aria-expanded', String(isOpen));
  });
}

navLinks.forEach((link) => {
  link.addEventListener('click', (event) => {
    event.preventDefault();
    const targetId = link.getAttribute('href');
    const target = document.querySelector(targetId);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    if (navContainer) {
      navContainer.classList.remove('open');
      menuToggle?.setAttribute('aria-expanded', 'false');
    }
  });
});

const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.2 }
);

document.querySelectorAll('.reveal').forEach((section) => observer.observe(section));

const players = document.querySelectorAll('.audio-player');

const formatTime = (time) => {
  if (!Number.isFinite(time)) {
    return '0:00';
  }
  const minutes = Math.floor(time / 60);
  const seconds = Math.floor(time % 60);
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
};

const stopOtherPlayers = (currentPlayer) => {
  players.forEach((player) => {
    if (player !== currentPlayer) {
      const audio = player.querySelector('audio');
      const button = player.querySelector('.play-btn');
      if (audio && !audio.paused) {
        audio.pause();
        audio.currentTime = 0;
      }
      button?.classList.remove('is-playing');
    }
  });
};

players.forEach((player) => {
  const audio = player.querySelector('audio');
  const button = player.querySelector('.play-btn');
  const range = player.querySelector('input[type="range"]');
  const current = player.querySelector('.current');
  const duration = player.querySelector('.duration');

  if (!audio || !button || !range || !current || !duration) {
    return;
  }

  audio.addEventListener('loadedmetadata', () => {
    duration.textContent = formatTime(audio.duration);
  });

  audio.addEventListener('timeupdate', () => {
    const progress = (audio.currentTime / audio.duration) * 100 || 0;
    range.value = String(progress);
    current.textContent = formatTime(audio.currentTime);
  });

  audio.addEventListener('ended', () => {
    button.classList.remove('is-playing');
    range.value = '0';
    current.textContent = '0:00';
  });

  button.addEventListener('click', () => {
    if (audio.paused) {
      stopOtherPlayers(player);
      audio.play();
      button.classList.add('is-playing');
    } else {
      audio.pause();
      button.classList.remove('is-playing');
    }
  });

  range.addEventListener('input', () => {
    const value = Number(range.value);
    audio.currentTime = (value / 100) * audio.duration;
  });
});

const newsletterForm = document.querySelector('.newsletter-form');

if (newsletterForm) {
  const emailInput = newsletterForm.querySelector('input[type="email"]');
  const error = newsletterForm.querySelector('.error');

  newsletterForm.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!emailInput || !error) {
      return;
    }
    const isValid = emailInput.validity.valid && emailInput.value.trim().length > 0;
    if (!isValid) {
      error.textContent = 'Please enter a valid email address.';
      emailInput.focus();
      return;
    }
    error.textContent = 'Thanks for subscribing! Check your inbox soon.';
    newsletterForm.reset();
  });
}
