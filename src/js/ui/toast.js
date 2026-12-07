import { escapeHtml } from './format.js';

const TOAST_CONTAINER_ID = 'shopnow-toast-container';

function getToastContainer() {
  let container = document.getElementById(TOAST_CONTAINER_ID);
  if (!container) {
    container = document.createElement('div');
    container.id = TOAST_CONTAINER_ID;
    container.className = 'no-print fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm w-full px-4 sm:px-0 pointer-events-none';
    container.setAttribute('aria-live', 'polite');
    document.body.appendChild(container);
  }
  return container;
}

const VARIANT_CLASSES = {
  success: 'bg-[#212121] text-white border border-slate-700',
  error: 'bg-[#ff6161] text-white border border-rose-600',
  info: 'bg-[#2874f0] text-white border border-blue-700',
};

/**
 * Display a temporary non-blocking toast notification.
 * @param {string} message
 * @param {'success' | 'error' | 'info'} [type='success']
 * @param {number} [durationMs=3000]
 */
export function showToast(message, type = 'success', durationMs = 3000) {
  const container = getToastContainer();
  const variant = VARIANT_CLASSES[type] || VARIANT_CLASSES.info;

  const toast = document.createElement('div');
  toast.role = 'status';
  toast.className = `pointer-events-auto flex items-center justify-between gap-3 rounded-xl px-4 py-3 text-sm font-medium shadow-lg transition-all duration-200 ${variant}`;
  toast.innerHTML = `
    <span class="truncate">${escapeHtml(message)}</span>
    <button type="button" class="rounded-lg p-1 opacity-75 hover:opacity-100 focus:outline-none cursor-pointer flex-shrink-0" aria-label="Dismiss notification">
      <svg class="w-4 h-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
        <path fill-rule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clip-rule="evenodd"/>
      </svg>
    </button>
  `;

  const dismiss = () => {
    toast.classList.add('opacity-0', 'translate-y-1');
    window.setTimeout(() => toast.remove(), 180);
  };

  toast.querySelector('button')?.addEventListener('click', dismiss);
  container.appendChild(toast);
  window.setTimeout(dismiss, durationMs);
}
