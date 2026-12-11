import { brandLogo, brandName } from './brand.js';

const main = document.querySelector('main');
const dialog = document.querySelector('#overlay');
const path = location.pathname;
const tabGroups = new Map([
  ['/Promociones', 'promociones'],
  ['/Reglas/General', 'reglas-general'],
  ['/Reglas/Deporte', 'reglas-deporte'],
  ['/Reglas/Casino', 'reglas-casino'],
  ['/Reglas/Apuestas-en-vivo', 'reglas-en-vivo'],
  ['/Reglas/Loteria', 'reglas-loteria'],
]);

function brandImage(className = '') {
  const image = new Image(300, 60);
  image.src = brandLogo;
  image.alt = brandName;
  image.className = className;
  return image;
}

function poster(title, caption, symbol) {
  const holder = document.createElement('div');
  holder.className = 'campaign-poster';
  const graphic = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  use.setAttribute('href', `/assets/playbook.svg#${symbol}`);
  graphic.setAttribute('aria-hidden', 'true');
  graphic.append(use);
  const heading = document.createElement('strong');
  heading.textContent = title;
  const small = document.createElement('span');
  small.textContent = caption;
  holder.append(graphic, heading, small);
  return holder;
}

function restoreCampaignSlots() {
  const logo = document.querySelector('header .logo a');
  if (logo?.querySelector('.placeholder-image')) logo.replaceChildren(brandImage('local-wordmark'));
  if (path === '/') {
    const hero = main.querySelector('home-page-principal-section .placeholder-image');
    if (hero) {
      const banners = document.createElement('div');
      banners.className = 'campaign-pair';
      banners.append(poster('Triples y terminales', 'Menú » Lotería', 'draw'),
        poster('Apuesta en vivo', 'Menú » Livebetting', 'field'));
      hero.replaceWith(banners);
    }
    main.querySelector('home-page-demo-section .placeholder-image')
      ?.replaceWith(poster('WhatsApp disponible', 'Atención al usuario', 'map'));
    main.querySelector('home-page-cripto-section .placeholder-image')
      ?.replaceWith(poster('Apuestas hípicas', 'Menú » Hipismo', 'racing'));
  }
  if (path === '/Registrarse') {
    main.querySelector('.side-image-container :is(img, img-not-found)')
      ?.replaceWith(poster('Bono de bienvenida', brandName, 'cards'));
    main.querySelector('.register-form .image-container :is(img, img-not-found)')?.replaceWith(brandImage('register-brand'));
    main.querySelector('.register-form .coin-container')?.remove();
  }
  const productMedia = {
    '/apuestas-deportivas': 'field',
    '/parley': 'field',
    '/loteria': 'draw',
    '/apuestas-hipicas': 'racing',
  }[path];
  if (productMedia) {
    main.querySelectorAll('.image-container .placeholder-image').forEach(slot => {
      const title = slot.closest('section')?.querySelector('h1,h2')?.textContent.trim().replace(/\s+/g, ' ');
      if (title) slot.replaceWith(poster(title, brandName, productMedia));
    });
  }
}

function configureAccordions(root) {
  root.querySelectorAll('app-collapsible > .collapsible').forEach(item => {
    const button = item.querySelector('button');
    const panel = item.querySelector('.content');
    if (!button || !panel) return;
    button.type = 'button';
    button.setAttribute('aria-expanded', 'false');
    panel.hidden = true;
    panel.removeAttribute('style');
  });
}

function setupForms(root) {
  root.querySelectorAll('form[data-local-form]').forEach(form => {
    form.querySelectorAll('input:not([type="checkbox"])').forEach(input => {
      if (input.placeholder) input.setAttribute('aria-label', input.placeholder);
      input.autocomplete = input.type === 'password' ? 'new-password' : 'off';
    });
    const submit = form.querySelector('button[type="submit"]');
    const check = () => { submit.disabled = form.dataset.busy === 'true' || !form.checkValidity(); };
    form.addEventListener('input', check);
    check();
  });
}

function configureRegistration() {
  const form = main.querySelector('.register-form');
  if (!form) return;
  for (const field of ['#document', '#phoneNumber', '#promoCode', 'select[aria-label="Moneda"]']) {
    form.querySelector(field)?.closest('.form-group')?.remove();
  }
  const password = form?.querySelector('input[type="password"]');
  if (password) {
    password.minLength = 8;
    password.maxLength = 128;
  }
  const icon = password?.parentElement.querySelector('.input_icon.ended');
  if (!password || !icon) return;
  const reveal = document.createElement('button');
  reveal.type = 'button';
  reveal.className = 'password-reveal';
  reveal.setAttribute('aria-label', 'Mostrar contraseña');
  reveal.setAttribute('aria-pressed', 'false');
  icon.replaceWith(reveal);
  reveal.append(icon);
  reveal.addEventListener('click', () => {
    const show = password.type === 'password';
    password.type = show ? 'text' : 'password';
    reveal.setAttribute('aria-pressed', String(show));
    reveal.setAttribute('aria-label', show ? 'Ocultar contraseña' : 'Mostrar contraseña');
  });
}

function openLogin() {
  const view = document.querySelector('#acceso').content.cloneNode(true);
  const form = view.querySelector('form');
  form.querySelectorAll('input').forEach(input => { input.required = true; });
  const email = form.querySelector('input[type="text"]');
  email.type = 'email';
  email.placeholder = 'Correo electrónico';
  email.maxLength = 254;
  const title = view.querySelector('h2');
  title.id = 'dialog-title';
  view.querySelector('.modal-brand').append(brandImage());
  const captcha = view.querySelector('.modal-captcha-wrapper');
  if (captcha) captcha.innerHTML = '<p class="local-captcha">Usa el correo de tu cuenta local.</p><a class="inline-link" href="/Registrarse">Crear cuenta</a> · <a class="inline-link" href="/SportBooksApp/frame">Entrar a la demo</a>';
  dialog.className = 'login-dialog';
  dialog.setAttribute('aria-labelledby', title.id);
  dialog.replaceChildren(view);
  setupForms(dialog);
  email.autocomplete = 'username';
  form.querySelector('input[type="password"]').autocomplete = 'current-password';
  dialog.showModal();
}

function openInfo(title, content) {
  const section = document.createElement('section');
  section.className = 'local-panel';
  section.innerHTML = '<button type="button" class="local-close" aria-label="Cerrar">×</button><h2 id="dialog-title"></h2>';
  section.querySelector('h2').textContent = title;
  section.append(content);
  dialog.className = 'info-dialog';
  dialog.setAttribute('aria-labelledby', 'dialog-title');
  dialog.replaceChildren(section);
  dialog.showModal();
}

function openPromo() {
  const art = poster('Juega casino', brandName, 'cards');
  const details = document.createElement('a');
  details.href = '/Promociones';
  details.className = 'local-promo-link';
  details.setAttribute('aria-label', 'Ver bonos y condiciones');
  details.append(art);
  openInfo('Promoción', details);
  dialog.classList.add('promo-dialog');
}

function setupSupport() {
  const support = document.createElement('div');
  support.className = 'local-support';
  support.innerHTML = `<section id="local-help" class="local-help" hidden><p>¡Bienvenidos a ${brandName}!</p><a href="/Contactenos">Contáctanos</a></section><button type="button" aria-controls="local-help" aria-expanded="false">En línea</button>`;
  const button = support.querySelector('button');
  const panel = support.querySelector('.local-help');
  if (path === '/') {
    const promo = document.createElement('button');
    promo.type = 'button';
    promo.className = 'help-promo';
    promo.dataset.promo = '';
    promo.textContent = 'Ver promoción';
    panel.append(promo);
    const banner = main.querySelector('home-page-demo-section img');
    if (banner) {
      const link = document.createElement('a');
      link.href = '/Contactenos';
      banner.replaceWith(link);
      link.append(banner);
    }
  }
  button.addEventListener('click', () => {
    panel.hidden = !panel.hidden;
    button.setAttribute('aria-expanded', String(!panel.hidden));
  });
  document.body.append(support);
}

function setupSeasonalDecorations() {
  if (!document.querySelector('header img.login-icon')) return;
  const snow = document.createElement('div');
  snow.className = 'local-snow';
  snow.setAttribute('aria-hidden', 'true');
  for (let index = 0; index < 38; index++) {
    const flake = document.createElement('span');
    flake.textContent = ['❄', '❆', '❅'][index % 3];
    flake.style.setProperty('--x', (index * 37 % 101) + '%');
    flake.style.setProperty('--size', (8 + index * 13 % 12) + 'px');
    flake.style.setProperty('--delay', '-' + (index * 11 % 29) + 's');
    flake.style.setProperty('--duration', (16 + index * 3 % 15) + 's');
    snow.append(flake);
  }
  document.body.append(snow);
}

function initializeTabs() {
  const key = tabGroups.get(path);
  if (!key) return;
  const isPromo = path === '/Promociones';
  const lists = main.querySelectorAll('.tab-list');
  const list = lists[isPromo ? 0 : 1];
  let panel = [...main.querySelectorAll('.tab-content')].at(isPromo ? 0 : 1);
  if (!list || !panel) return;
  list.setAttribute('role', 'tablist');
  list.setAttribute('aria-label', isPromo ? 'Promociones' : 'Temas');
  const tabs = [...list.children].map((item, index) => {
    item.setAttribute('role', 'presentation');
    const control = item.querySelector('a') || item.appendChild(document.createElement('a'));
    if (!control.textContent.trim()) {
      const content = item.textContent.trim();
      item.replaceChildren(control);
      control.textContent = content;
    }
    control.id = 'topic-' + index;
    control.setAttribute('role', 'tab');
    control.setAttribute('aria-controls', 'topic-panel');
    control.setAttribute('aria-selected', String(index === 0));
    control.tabIndex = index === 0 ? 0 : -1;
    return control;
  });
  const labelPanel = index => {
    panel.id = 'topic-panel';
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tabs[index].id);
    panel.tabIndex = 0;
    configureAccordions(panel);
    configureEmbeds(panel);
  };
  labelPanel(0);

  let request;
  async function select(index) {
    request?.abort();
    const pending = new AbortController();
    request = pending;
    panel.setAttribute('aria-busy', 'true');
    try {
      const response = await fetch(`/tabs/${key}/${index}`, { signal: pending.signal });
      if (!response.ok) throw new Error('No se pudo cargar el tema.');
      const html = await response.text();
      if (pending.signal.aborted) return;
      const template = document.createElement('template');
      template.innerHTML = html;
      const next = template.content.firstElementChild;
      panel.replaceWith(next);
      panel = next;
      tabs.forEach((control, i) => {
        control.tabIndex = i === index ? 0 : -1;
        control.setAttribute('aria-selected', String(i === index));
        control.classList.toggle('active', i === index && isPromo);
        control.parentElement.classList.toggle('active', i === index && !isPromo);
      });
      labelPanel(index);
    } catch (error) {
      if (pending.signal.aborted) return;
      panel.removeAttribute('aria-busy');
      const message = document.createElement('p');
      message.setAttribute('role', 'status');
      message.textContent = error.message;
      panel.prepend(message);
    }
  }
  tabs.forEach((control, index) => {
    control.addEventListener('click', event => {
      event.preventDefault();
      control.focus();
      select(index);
    });
    control.addEventListener('keydown', event => {
      if (['Enter', ' '].includes(event.key)) {
        event.preventDefault();
        select(index);
        return;
      }
      const next = {
        ArrowLeft: (index + tabs.length - 1) % tabs.length,
        ArrowRight: (index + 1) % tabs.length,
        Home: 0,
        End: tabs.length - 1,
      }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      tabs[next].focus();
      select(next);
    });
  });
}

function configureEmbeds(root) {
  root.querySelectorAll('iframe:not([srcdoc])').forEach(frame => {
    const type = path === '/VideoTutorial' ? 'Video tutorial' : 'Mapa de ubicación';
    frame.title = type;
    frame.srcdoc = `<!doctype html><html lang="es"><meta name="viewport" content="width=device-width"><body style="margin:0;display:grid;place-items:center;min-height:100vh;background:#222;color:#e9d79c;font:14px sans-serif">${type} · marcador local</body></html>`;
  });
}

function configureSelects() {
  const defaults = [['V', 'E', 'P'], ['0412', '0414', '0416', '0424', '0426']];
  main.querySelectorAll('.select').forEach(wrapper => {
    const label = wrapper.querySelector('.select_label');
    if (!label) return;
    const initial = label.textContent.trim();
    const options = [...wrapper.querySelectorAll('.select_container li p')].slice(1)
      .map(option => option.textContent.trim());
    const choices = options.length ? options : defaults.find(group => group.includes(initial));
    if (!choices) return;
    const select = document.createElement('select');
    select.className = 'local-select';
    select.setAttribute('aria-label', options.length ? 'Moneda' : initial === 'V' ? 'Tipo de documento' : 'Prefijo telefónico');
    for (const choice of choices) {
      const value = choice.split(' - ')[0];
      select.add(new Option(choice, value, false, initial.endsWith(value)));
    }
    label.replaceChildren(select);
    wrapper.querySelector('.select_container')?.remove();
  });
}

function decimalOdds(value) {
  const cleaned = value.trim().replace(',', '.');
  if (/^[+-]\d+$/.test(cleaned)) {
    const american = Number(cleaned);
    if (Math.abs(american) < 100 || !Number.isFinite(american)) return NaN;
    return 1 + (american > 0 ? american / 100 : 100 / -american);
  }
  if (!/^\d+(\.\d+)?$/.test(cleaned)) return NaN;
  const decimal = Number(cleaned);
  return decimal >= 1 ? decimal : NaN;
}

function setupCalculator() {
  const form = main.querySelector('.parley-calculator');
  if (!form) return;
  const fields = [...form.querySelectorAll('.logo-price-fields input')];
  const amount = form.querySelector('#bet-amount');
  const profit = form.querySelector('#calculated-profit');
  const total = form.querySelector('#calculated-total');
  const clean = form.querySelector('.btn-clean');
  const format = new Intl.NumberFormat('es-VE', { maximumFractionDigits: 2 });
  clean.setAttribute('aria-label', 'Limpiar');
  profit.parentElement.parentElement.setAttribute('aria-live', 'polite');
  function update() {
    const odds = fields.filter(input => input.value.trim()).map(input => decimalOdds(input.value));
    const stake = amount.valueAsNumber;
    const result = odds.reduce((number, odd) => number * odd, stake);
    const available = odds.length && stake >= 0 && Number.isFinite(result);
    profit.textContent = available ? format.format(result - stake) : '0';
    total.textContent = available ? format.format(result) : '0';
  }
  form.addEventListener('input', update);
  clean.addEventListener('click', () => {
    [...fields, amount].forEach(input => { input.value = ''; });
    update();
  });
}

const menu = document.querySelector('#menu-toggle');
const menuLabel = document.querySelector('label[for="menu-toggle"]');
if (menu && menuLabel) {
  menuLabel.setAttribute('role', 'button');
  menuLabel.setAttribute('aria-controls', 'menu');
  menuLabel.setAttribute('aria-expanded', 'false');
  menuLabel.tabIndex = 0;
  menu.addEventListener('change', () => menuLabel.setAttribute('aria-expanded', String(menu.checked)));
  menuLabel.addEventListener('keydown', event => {
    if (!['Enter', ' '].includes(event.key)) return;
    event.preventDefault();
    menu.click();
  });
}

document.addEventListener('click', event => {
  if (event.target.closest('[data-login]')) {
    event.preventDefault();
    openLogin();
  }
  if (event.target.closest('.modal-close,.local-close')) dialog.close();
  const toggle = event.target.closest('app-collapsible .collapsible > button');
  if (toggle) {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', String(open));
    toggle.nextElementSibling.hidden = !open;
  }
  if (event.target.closest('[data-promo]')) openPromo();
});

dialog.addEventListener('click', event => {
  if (event.target === dialog || event.target.matches('.modal-overlay')) dialog.close();
});

document.addEventListener('submit', async event => {
  const form = event.target;
  if (!form.matches('[data-local-form]')) return;
  event.preventDefault();
  if (form.dataset.busy === 'true' || !form.reportValidity()) return;
  if (form.closest('.modal-overlay') || form.matches('.register-form')) {
    const register = form.matches('.register-form');
    const body = {
      action: register ? 'register' : 'login',
      email: form.querySelector('input[type="email"]').value,
      password: form.querySelector('input[autocomplete="new-password"],input[autocomplete="current-password"]').value,
    };
    if (register) Object.assign(body, {
      name: form.querySelector('#firstName').value + ' ' + form.querySelector('#lastName').value,
      adult: form.querySelector('#ageCheck').checked,
      accepted: form.querySelector('#termsCheck').checked,
    });
    const submit = form.querySelector('button[type="submit"]');
    form.dataset.busy = 'true';
    submit.disabled = true;
    form.querySelector('.local-status')?.remove();
    const status = document.createElement('p');
    status.className = 'local-status';
    status.setAttribute('role', 'status');
    status.textContent = 'Procesando…';
    form.append(status);
    try {
      const response = await fetch('/api/player-session', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
        signal: AbortSignal.timeout(15_000),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      form.reset();
      sessionStorage.removeItem('cordialito-demo');
      const simulator = new URLSearchParams(location.search).has('simulador');
      location.assign('/SportBooksApp/frame' + (simulator ? '?simulador=1#ticket-parlay' : ''));
    } catch (error) {
      status.textContent = error.message || 'No se pudo conectar a la cuenta.';
      delete form.dataset.busy;
      submit.disabled = !form.checkValidity();
    }
    return;
  }
  form.reset();
  form.querySelector('button[type="submit"]').disabled = true;
  form.querySelector('.local-status')?.remove();
  const status = document.createElement('p');
  status.className = 'local-status';
  status.setAttribute('role', 'status');
  status.textContent = 'Formulario validado en modo local.';
  form.append(status);
});

restoreCampaignSlots();
configureAccordions(main);
configureEmbeds(main);
configureSelects();
configureRegistration();
setupForms(main);
initializeTabs();
setupCalculator();
setupSupport();
setupSeasonalDecorations();

if (path === '/') {
  if (new URLSearchParams(location.search).get('acceso') === '1') {
    openLogin();
  } else if (!sessionStorage.getItem('cordialito-promo')) {
    sessionStorage.setItem('cordialito-promo', '1');
    openPromo();
  }
}
