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
async function loadRepositories() {
  const container = document.querySelector('#repos-container');
  try {
    const response = await fetch('https://api.github.com/users/sanchitmhadgut/repos?sort=updated&per_page=30', { signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw new Error('Unavailable');
    const repos = (await response.json()).filter(repo => !repo.fork && repo.name !== 'sanchitmhadgut.github.io').slice(0, 6);
    if (!repos.length) throw new Error('No repositories');
    const grid = document.createElement('div'); grid.className = 'repos-grid';
    repos.forEach(repo => {
      const card = document.createElement('article'); card.className = 'repo-card';
      const title = document.createElement('h3');
      const link = document.createElement('a'); link.href = `https://github.com/sanchitmhadgut/${encodeURIComponent(repo.name)}`; link.textContent = repo.name.replaceAll('_', ' '); link.target = '_blank'; link.rel = 'noopener noreferrer';
      title.append(link);
      const description = document.createElement('p'); description.className = 'repo-description'; description.textContent = repo.description || 'Explore the source code and project details on GitHub.';
      const meta = document.createElement('div'); meta.className = 'repo-meta'; meta.textContent = `${repo.language || 'Source code'} · ${repo.stargazers_count} stars`;
      card.append(title, description, meta); grid.append(card);
    });
    container.replaceChildren(grid);
  } catch {
    container.replaceChildren();
    const link = document.createElement('a'); link.href = 'https://github.com/sanchitmhadgut?tab=repositories'; link.textContent = 'Explore my repositories on GitHub'; container.append(link);
  }
}
loadRepositories();
