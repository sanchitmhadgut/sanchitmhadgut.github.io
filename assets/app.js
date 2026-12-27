const menu = document.querySelector('.menu-toggle');
const navigation = document.querySelector('.nav-links');
menu.addEventListener('click', () => {
  const open = menu.getAttribute('aria-expanded') !== 'true';
  menu.setAttribute('aria-expanded', String(open));
  navigation.classList.toggle('open', open);
});
navigation.addEventListener('click', event => {
  if (event.target.closest('a')) {
    navigation.classList.remove('open');
    menu.setAttribute('aria-expanded', 'false');
  }
});
document.querySelector('#year').textContent = new Date().getFullYear();
document.querySelectorAll('.social-links a').forEach(link => {
  link.setAttribute('aria-label', new URL(link.href).hostname || 'Email Sanchit');
});
const form = document.querySelector('#contactForm');
form.addEventListener('submit', async event => {
  event.preventDefault();
  if (!form.reportValidity()) return;
  const status = document.querySelector('#form-status');
  const button = form.querySelector('button');
  button.disabled = true;
  status.textContent = 'Sending your message…';
  try {
    const response = await fetch(window.CONTACT_ENDPOINT || '/api/contact', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.fromEntries(new FormData(form))),
      signal: AbortSignal.timeout(20000)
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || !result.ok) throw new Error(result.error || 'Message could not be sent. Please email me directly.');
    status.textContent = 'Thanks! Your message has been submitted. I’ll get back to you by email.';
    form.reset();
  } catch (error) {
    status.textContent = error.name === 'TimeoutError' ? 'Sending timed out. Please try again later or email me directly.' : error.message;
  } finally { button.disabled = false; }
});
