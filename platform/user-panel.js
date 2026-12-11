import { button, escapeHtml as h, options, parleyIcon, table } from './screens.js';
import { viewLink } from './routes.js';

export const accountTabs = new Map([
  ['retiros-recargas', ['Historial', 'history']], ['perfil', ['Perfil', 'user']],
  ['detalles-pago', ['Detalles de pago', 'bank']], ['mensajes', ['Mensajes', 'mail']],
  ['seguridad', ['Seguridad', 'lock']], ['documentos', ['Documentos', 'upload']],
]);

const money = value => 'Bs.S ' + Number(value).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function walletForm(direction, balance) {
  return `<form class="account-dialog-form" data-form="wallet-action" data-direction="${direction}">
    <label>Método de prueba<select name="method">${options(['Pago Móvil', 'Transferencia bancaria'])}</select></label>
    <label>Monto (Bs.S)<input name="amount" type="number" min="0.01" step="0.01" required placeholder="0,00"></label>
    <p>Saldo de prueba disponible <strong>${balance == null ? '—' : money(balance)}</strong></p>
    <div class="account-dialog-actions">${button('Cancelar', 'close')}<button class="button primary" type="submit">Confirmar</button></div>
    <span class="notice" role="status"></span>
  </form>`;
}

function accountHistory(state) {
  const { from, to, size, page } = state.walletFilter;
  const filtered = state.walletRows.filter(row => (!from || row.day >= from) && (!to || row.day <= to));
  const pages = Math.ceil(filtered.length / size);
  const current = Math.min(page, Math.max(pages, 1));
  const control = (label, icon, value, disabled) => button(icon, 'wallet-page',
    `data-value="${value}" aria-label="${label}" ${disabled ? 'disabled' : ''}`);
  return `<form class="form-grid account-date-filter" data-form="wallet-history">
    <label>Desde<input type="date" name="from" value="${h(from)}"></label>
    <label>Para<input type="date" name="to" value="${h(to)}"></label><button class="button primary">Buscar</button>
  </form>
  <div class="account-history-table">${table(['Fecha', 'Ticket', 'Apuesta Tipo', 'Resultado', 'ID de usuario', 'Saldo antes', 'Monto'],
    filtered.slice((current - 1) * size, current * size).map(row => [
      row.date, row.id, row.type, row.result, row.user, row.before == null ? '—' : money(row.before),
      (row.amount < 0 ? '−' : '+') + money(Math.abs(row.amount)),
    ]), 'No hay movimientos para mostrar')}</div>
  <nav class="account-pagination" aria-label="Paginación del historial">
    ${control('Primera página', '«', 1, current === 1)}${control('Página anterior', '‹', current - 1, current === 1)}
    <span>Página ${pages ? current : 0} de ${pages}</span>
    ${control('Página siguiente', '›', current + 1, current >= pages)}${control('Última página', '»', pages, current >= pages)}
    <label>Tamaño de página: <select data-wallet-size>${[10, 25, 50, 100].map(value =>
      `<option value="${value}" ${value === size ? 'selected' : ''}>${value}</option>`).join('')}</select></label>
  </nav>`;
}

function accountContent(id, state) {
  switch (id) {
    case 'retiros-recargas': return accountHistory(state);
    case 'perfil': return `<div class="account-fields">${[
      ['Usuario', state.playerName], ['Correo electrónico', state.playerEmail],
      ['Teléfono', null], ['Moneda principal', 'Bolívares (Bs.S)'],
    ].map(([label, value]) => `<label>${label}<input value="${h(value ?? '—')}" readonly></label>`).join('')}</div>`;
    case 'detalles-pago': return `<div class="account-empty">${parleyIcon('bank')}<p>Agrega un alias para un método de pago de prueba.</p>
      ${button('Agregar método de pago', 'add-account')}${state.accounts.length
        ? table(['Método', 'Moneda', 'Alias', 'Estado'], state.accounts) : ''}</div>`;
    case 'mensajes': return `<div class="account-empty">${parleyIcon('mail')}<p>No tienes notificaciones nuevas en tu bandeja.</p></div>`;
    case 'seguridad': return state.playerId ? `<form class="account-fields account-security" data-form="security">
      <label>Contraseña actual<input name="current" type="password" required autocomplete="current-password" maxlength="128"></label>
      <label>Nueva contraseña<input name="password" type="password" required autocomplete="new-password" minlength="8" maxlength="128"></label>
      <button class="button primary">Actualizar contraseña</button></form>`
      : '<p><a class="feed-link" href="/?acceso=1">Inicia sesión</a> para actualizar tu contraseña.</p>';
    case 'documentos': return `<div class="account-empty account-document">${parleyIcon('upload')}
      <p>La verificación de documentos requiere el servicio de identidad.</p><button class="button" disabled>Seleccionar archivo</button></div>`;
  }
}

export function accountView(id, state) {
  const [title, glyph] = accountTabs.get(id);
  return `<section class="account-layout">
    <aside class="account-sidebar"><div class="account-summary">
      <div class="account-identity"><span>${parleyIcon('user')}</span><strong>${h(state.playerName ?? 'Cuenta de prueba')}</strong></div>
      <div class="account-contact">${parleyIcon('mail')}<span>${h(state.playerEmail ?? 'Correo sin registrar')}</span>
        ${state.playerEmail ? button('Verificar', 'verify-account') : '<a href="/Registrarse">Registrarse</a>'}</div>
      <div class="account-contact account-phone">${parleyIcon('check')}<span>Teléfono sin registrar</span></div>
      <div class="account-balances">
        <div>${parleyIcon('cash')} <span>Saldo de prueba</span><strong>${state.balance == null ? '—' : money(state.balance)}</strong></div>
        <div>${parleyIcon('wallet')} <span>Saldo de bono</span><strong>${money(0)}</strong></div>
      </div>
      <div class="account-wallet-buttons">${button('Depositar', 'wallet-modal', 'data-value="deposit"')}
        ${button('Retirar', 'wallet-modal', 'data-value="withdraw"')}</div>
    </div><nav aria-label="Panel de usuario">${[...accountTabs].map(([key, [label, icon]]) =>
      `<a href="${viewLink(key)}" data-view="${key}" ${id === key ? 'aria-current="page"' : ''}>${parleyIcon(icon)} ${h(label)}</a>`).join('')}</nav></aside>
    <section class="account-main"><header class="account-pane-heading ${id === 'retiros-recargas' ? '' : 'account-subheading'}">
      <h1>${parleyIcon(glyph)}${title}</h1>${id === 'retiros-recargas' ? '' : `<a href="${viewLink('retiros-recargas')}" data-view="retiros-recargas">Volver a Historial</a>`}
    </header>${accountContent(id, state)}<p class="notice account-notice" role="status">${h(state.notice)}</p></section>
    <details class="parley-dock account-dock" open><summary aria-label="Herramientas rápidas">›</summary>
      <button type="button" data-action="chat" aria-label="Chat">${parleyIcon('chat')}</button>
      <button type="button" data-action="parley-support" aria-label="Soporte">${parleyIcon('headset')}</button>
      <button type="button" data-action="wallet-modal" data-value="deposit" aria-label="Cajero rápido">${parleyIcon('cash')}</button>
      <button type="button" data-action="profile-settings" aria-label="Configuración">${parleyIcon('settings')}</button>
    </details>
  </section>`;
}
