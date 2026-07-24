const viewport = document.querySelector('.document-viewport');
const pages = [...document.querySelectorAll('.paper')];
const thumbnails = [...document.querySelectorAll('.thumbnail')];
const outlineLinks = [...document.querySelectorAll('.outline button')];
const pageInput = document.querySelector('#pageInput');
const zoomValue = document.querySelector('#zoomValue');
const sidebar = document.querySelector('#sidebar');
const menuButton = document.querySelector('#menuButton');
const searchPanel = document.querySelector('#searchPanel');
const searchInput = document.querySelector('#searchInput');
const searchResults = document.querySelector('#searchResults');
const searchCount = document.querySelector('#searchCount');
const toast = document.querySelector('#toast');
let currentPage = 1;
let zoom = 1;
let toastTimer;

function goToPage(pageNumber, smooth = true) {
  const page = pages[pageNumber - 1];
  if (!page) return;
  page.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
  setCurrentPage(pageNumber);
  closeSidebar();
}

function setCurrentPage(pageNumber) {
  currentPage = pageNumber;
  pageInput.value = pageNumber;
  thumbnails.forEach((item) => item.classList.toggle('is-active', Number(item.dataset.page) === pageNumber));
}

function closeSidebar() {
  sidebar.classList.remove('is-open');
  menuButton.setAttribute('aria-expanded', 'false');
}

function showToast(message) {
  clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.add('is-visible');
  toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 4200);
}

function updateZoom(nextZoom) {
  zoom = Math.min(1.3, Math.max(0.7, nextZoom));
  document.documentElement.style.setProperty('--zoom', zoom);
  zoomValue.value = `${Math.round(zoom * 100)}%`;
  zoomValue.textContent = `${Math.round(zoom * 100)}%`;
}

thumbnails.concat(outlineLinks).forEach((button) => {
  button.addEventListener('click', () => goToPage(Number(button.dataset.page)));
});

document.querySelector('#prevPage').addEventListener('click', () => goToPage(Math.max(1, currentPage - 1)));
document.querySelector('#nextPage').addEventListener('click', () => goToPage(Math.min(pages.length, currentPage + 1)));
pageInput.addEventListener('change', () => goToPage(Math.min(pages.length, Math.max(1, Number(pageInput.value) || 1))));
document.querySelector('#zoomOut').addEventListener('click', () => updateZoom(zoom - 0.1));
document.querySelector('#zoomIn').addEventListener('click', () => updateZoom(zoom + 0.1));
document.querySelector('#printButton').addEventListener('click', () => window.print());

menuButton.addEventListener('click', () => {
  const willOpen = !sidebar.classList.contains('is-open');
  sidebar.classList.toggle('is-open', willOpen);
  menuButton.setAttribute('aria-expanded', String(willOpen));
});
document.querySelector('#sidebarScrim').addEventListener('click', closeSidebar);

document.querySelectorAll('.tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    const showPages = tab.id === 'pagesTab';
    document.querySelector('#pagesPanel').hidden = !showPages;
    document.querySelector('#indexPanel').hidden = showPages;
    document.querySelectorAll('.tab').forEach((item) => {
      const active = item === tab;
      item.classList.toggle('is-active', active);
      item.setAttribute('aria-selected', String(active));
    });
  });
});

document.querySelector('#fullscreenButton').addEventListener('click', async () => {
  try {
    if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
    else await document.exitFullscreen();
  } catch {
    showToast('El navegador no permitió activar la pantalla completa.');
  }
});

document.querySelector('#searchButton').addEventListener('click', () => {
  const willOpen = searchPanel.hidden;
  searchPanel.hidden = !willOpen;
  document.querySelector('#searchButton').setAttribute('aria-expanded', String(willOpen));
  if (willOpen) searchInput.focus();
});

searchInput.addEventListener('input', () => {
  const query = searchInput.value.trim().toLocaleLowerCase('es');
  searchResults.replaceChildren();
  if (query.length < 2) {
    searchCount.textContent = '';
    return;
  }

  const matches = pages.filter((page) => page.innerText.toLocaleLowerCase('es').includes(query));
  searchCount.textContent = `${matches.length} pág.`;
  matches.forEach((page) => {
    const normalizedText = page.innerText.replace(/\s+/g, ' ');
    const matchIndex = normalizedText.toLocaleLowerCase('es').indexOf(query);
    const excerptStart = Math.max(0, matchIndex - 45);
    const result = document.createElement('button');
    result.type = 'button';
    result.className = 'search-result';
    result.innerHTML = `<strong>Página ${page.dataset.page} · ${page.dataset.title}</strong><span>…${normalizedText.slice(excerptStart, matchIndex + query.length + 65)}…</span>`;
    result.addEventListener('click', () => {
      searchPanel.hidden = true;
      goToPage(Number(page.dataset.page));
    });
    searchResults.append(result);
  });

  if (!matches.length) {
    const empty = document.createElement('p');
    empty.textContent = 'No se encontraron coincidencias.';
    empty.style.cssText = 'padding:8px 4px;margin:0;color:#5e6d69;font-size:11px';
    searchResults.append(empty);
  }
});

const observer = new IntersectionObserver((entries) => {
  const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
  if (visible) setCurrentPage(Number(visible.target.dataset.page));
}, { root: viewport, threshold: [0.15, 0.4, 0.7] });
pages.forEach((page) => observer.observe(page));

document.querySelectorAll('.reveal-button').forEach((button) => {
  button.addEventListener('click', () => {
    button.textContent = button.dataset.answer;
    button.classList.add('is-answer');
    button.disabled = true;
  });
});

document.querySelectorAll('.term').forEach((term) => {
  term.addEventListener('click', () => showToast(term.dataset.definition));
});

document.querySelectorAll('.glossary-chips button').forEach((button) => {
  button.addEventListener('click', () => {
    document.querySelectorAll('.glossary-chips button').forEach((item) => item.classList.toggle('is-active', item === button));
    document.querySelector('#definitionBox p').innerHTML = `<strong>${button.textContent}.</strong> ${button.dataset.definition}`;
  });
});

const detailDialog = document.querySelector('#detailDialog');
document.querySelectorAll('.relation-card').forEach((card) => {
  card.addEventListener('click', () => {
    document.querySelector('#dialogTitle').textContent = card.querySelector('strong').textContent;
    document.querySelector('#dialogBody').textContent = card.dataset.detail;
    detailDialog.showModal();
  });
});
document.querySelector('.dialog-close').addEventListener('click', () => detailDialog.close());
detailDialog.addEventListener('click', (event) => {
  if (event.target === detailDialog) detailDialog.close();
});

document.querySelector('#caseQuiz').addEventListener('submit', (event) => {
  event.preventDefault();
  const selection = new FormData(event.currentTarget).get('quiz');
  const feedback = document.querySelector('#quizFeedback');
  if (!selection) {
    feedback.textContent = 'Seleccione una opción.';
    return;
  }
  feedback.textContent = selection === 'b'
    ? 'Correcto. Superar el óptimo aumenta el estrés y puede alcanzar el límite de tolerancia.'
    : 'Revise la ley de Shelford: cada especie tiene un rango de tolerancia para la temperatura.';
});

document.addEventListener('keydown', (event) => {
  if (event.target.matches('input, button') || detailDialog.open) return;
  if (event.key === 'ArrowRight' || event.key === 'PageDown') goToPage(Math.min(pages.length, currentPage + 1));
  if (event.key === 'ArrowLeft' || event.key === 'PageUp') goToPage(Math.max(1, currentPage - 1));
  if (event.key === 'Escape') {
    searchPanel.hidden = true;
    closeSidebar();
  }
});
