import { getCurrentUser, loginUser, logoutUser, sanitizeRedirect } from '../state/auth.js';
import { mergeGuestCartToUser } from '../state/cart.js';
import { initLayout } from '../ui/navbar.js';
import { escapeHtml } from '../ui/format.js';
import { showToast } from '../ui/toast.js';

initLayout({ activePage: 'login' });

const container = document.getElementById('login-card-body');
const params = new URLSearchParams(window.location.search);
const redirectTarget = sanitizeRedirect(params.get('redirect'), '/index.html');

function renderLogin() {
  if (!container) return;
  const currentUser = getCurrentUser();

  if (currentUser) {
    container.innerHTML = `
      <div class="text-center space-y-4 py-4">
        <p class="text-sm text-[#212121]">You are signed in as <strong>${escapeHtml(currentUser.fullName)}</strong> (${escapeHtml(currentUser.email)}).</p>
        <div class="flex flex-col sm:flex-row gap-3 justify-center">
          <a href="${escapeHtml(redirectTarget)}" class="px-6 py-2.5 rounded-lg text-sm font-bold text-white bg-[#2874f0] hover:bg-blue-700 transition-colors">
            Continue Shopping
          </a>
          <button type="button" id="login-logout-btn" class="px-6 py-2.5 rounded-lg text-sm font-bold text-[#ff6161] bg-rose-50 hover:bg-rose-100 transition-colors cursor-pointer">
            Logout
          </button>
        </div>
      </div>
    `;

    document.getElementById('login-logout-btn')?.addEventListener('click', () => {
      logoutUser();
      renderLogin();
    });
    return;
  }

  const registerLink =
    redirectTarget !== '/index.html'
      ? `/register.html?redirect=${encodeURIComponent(redirectTarget)}`
      : '/register.html';

  container.innerHTML = `
    <form id="login-form" novalidate class="space-y-4">
      <div id="login-error" class="hidden rounded-lg border border-[#ff6161] bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700"></div>

      <div>
        <label for="login-email" class="block text-xs font-semibold text-[#878787] mb-1">Enter Email</label>
        <input
          id="login-email"
          name="email"
          type="email"
          required
          autocomplete="email"
          placeholder="you@example.com"
          class="w-full rounded-lg border border-slate-300 focus:border-[#2874f0] px-3.5 py-2.5 text-sm text-[#212121] placeholder-[#878787] focus:outline-none transition-colors"
        />
      </div>

      <div>
        <label for="login-password" class="block text-xs font-semibold text-[#878787] mb-1">Enter Password</label>
        <div class="relative">
          <input
            id="login-password"
            name="password"
            type="password"
            required
            autocomplete="current-password"
            placeholder="Your password"
            class="w-full rounded-lg border border-slate-300 focus:border-[#2874f0] pl-3.5 pr-16 py-2.5 text-sm text-[#212121] placeholder-[#878787] focus:outline-none transition-colors"
          />
          <button type="button" id="toggle-login-pw" class="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-[#2874f0] hover:underline cursor-pointer">
            SHOW
          </button>
        </div>
      </div>

      <p class="text-[11px] text-[#878787]">
        By continuing, you agree to ShopNow's Terms of Use and Privacy Policy.
      </p>

      <button type="submit" class="w-full py-3 rounded-lg text-sm font-bold text-white bg-[#fb641b] hover:bg-[#e85a16] shadow-xs transition-colors cursor-pointer uppercase tracking-wide">
        Login
      </button>
    </form>

    <div class="mt-7 pt-3 text-center">
      <a href="${registerLink}" class="text-sm font-bold text-[#2874f0] hover:underline">
        New to ShopNow? Create an account
      </a>
    </div>
  `;

  const form = document.getElementById('login-form');
  const errorBox = document.getElementById('login-error');
  const pwInput = document.getElementById('login-password');
  const toggleBtn = document.getElementById('toggle-login-pw');

  toggleBtn?.addEventListener('click', () => {
    const isPassword = pwInput.type === 'password';
    pwInput.type = isPassword ? 'text' : 'password';
    toggleBtn.textContent = isPassword ? 'HIDE' : 'SHOW';
  });

  form?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const formData = new FormData(form);
    const email = String(formData.get('email') || '');
    const password = String(formData.get('password') || '');

    const result = await loginUser({ email, password });
    if (!result.ok) {
      if (errorBox) {
        errorBox.textContent = result.error || 'Unable to sign in.';
        errorBox.classList.remove('hidden');
      }
      return;
    }

    mergeGuestCartToUser(result.user.userId);
    showToast(`Welcome back, ${result.user.fullName.split(' ')[0]}!`);
    window.location.href = redirectTarget;
  });
}

renderLogin();
