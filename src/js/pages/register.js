import { getCurrentUser, logoutUser, registerUser, sanitizeRedirect } from '../state/auth.js';
import { mergeGuestCartToUser } from '../state/cart.js';
import { initLayout } from '../ui/navbar.js';
import { escapeHtml } from '../ui/format.js';
import { showToast } from '../ui/toast.js';

initLayout({ activePage: 'register' });

const container = document.getElementById('register-card-body');
const params = new URLSearchParams(window.location.search);
const redirectTarget = sanitizeRedirect(params.get('redirect'), '/index.html');

function renderRegister() {
  if (!container) return;
  const currentUser = getCurrentUser();

  if (currentUser) {
    container.innerHTML = `
      <div class="text-center space-y-4 py-4">
        <p class="text-sm text-[#212121]">You are already signed in as <strong>${escapeHtml(currentUser.fullName)}</strong>.</p>
        <div class="flex flex-col sm:flex-row gap-3 justify-center">
          <a href="${escapeHtml(redirectTarget)}" class="px-6 py-2.5 rounded-lg text-sm font-bold text-white bg-[#2874f0] hover:bg-blue-700 transition-colors">
            Continue
          </a>
          <button type="button" id="reg-logout-btn" class="px-6 py-2.5 rounded-lg text-sm font-bold text-[#ff6161] bg-rose-50 hover:bg-rose-100 transition-colors cursor-pointer">
            Logout
          </button>
        </div>
      </div>
    `;

    document.getElementById('reg-logout-btn')?.addEventListener('click', () => {
      logoutUser();
      renderRegister();
    });
    return;
  }

  const loginLink =
    redirectTarget !== '/index.html'
      ? `/login.html?redirect=${encodeURIComponent(redirectTarget)}`
      : '/login.html';

  container.innerHTML = `
    <form id="register-form" novalidate class="space-y-4">
      <div id="register-error" class="hidden rounded-lg border border-[#ff6161] bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700"></div>

      <div>
        <label for="register-name" class="block text-xs font-semibold text-[#878787] mb-1">Full Name</label>
        <input
          id="register-name"
          name="fullName"
          type="text"
          required
          autocomplete="name"
          placeholder="Jane Doe"
          class="w-full rounded-lg border border-slate-300 focus:border-[#2874f0] px-3.5 py-2.5 text-sm text-[#212121] placeholder-[#878787] focus:outline-none transition-colors"
        />
      </div>

      <div>
        <label for="register-email" class="block text-xs font-semibold text-[#878787] mb-1">Email Address</label>
        <input
          id="register-email"
          name="email"
          type="email"
          required
          autocomplete="email"
          placeholder="jane@example.com"
          class="w-full rounded-lg border border-slate-300 focus:border-[#2874f0] px-3.5 py-2.5 text-sm text-[#212121] placeholder-[#878787] focus:outline-none transition-colors"
        />
      </div>

      <div>
        <label for="register-password" class="block text-xs font-semibold text-[#878787] mb-1">Password</label>
        <input
          id="register-password"
          name="password"
          type="password"
          required
          minlength="6"
          autocomplete="new-password"
          placeholder="Minimum 6 characters"
          class="w-full rounded-lg border border-slate-300 focus:border-[#2874f0] px-3.5 py-2.5 text-sm text-[#212121] placeholder-[#878787] focus:outline-none transition-colors"
        />
      </div>

      <div>
        <label for="register-confirm" class="block text-xs font-semibold text-[#878787] mb-1">Confirm Password</label>
        <input
          id="register-confirm"
          name="confirmPassword"
          type="password"
          required
          autocomplete="new-password"
          placeholder="Re-enter your password"
          class="w-full rounded-lg border border-slate-300 focus:border-[#2874f0] px-3.5 py-2.5 text-sm text-[#212121] placeholder-[#878787] focus:outline-none transition-colors"
        />
      </div>

      <button type="submit" class="w-full py-3 rounded-lg text-sm font-bold text-white bg-[#fb641b] hover:bg-[#e85a16] shadow-xs transition-colors cursor-pointer uppercase tracking-wide mt-2">
        Continue
      </button>
    </form>

    <div class="mt-6 pt-3 text-center">
      <a href="${loginLink}" class="text-sm font-bold text-[#2874f0] hover:underline">
        Existing User? Log in
      </a>
    </div>
  `;

  const form = document.getElementById('register-form');
  const errorBox = document.getElementById('register-error');

  form?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const formData = new FormData(form);
    const fullName = String(formData.get('fullName') || '');
    const email = String(formData.get('email') || '');
    const password = String(formData.get('password') || '');
    const confirmPassword = String(formData.get('confirmPassword') || '');

    if (password !== confirmPassword) {
      if (errorBox) {
        errorBox.textContent = 'Passwords do not match.';
        errorBox.classList.remove('hidden');
      }
      return;
    }

    const result = await registerUser({ fullName, email, password });
    if (!result.ok) {
      if (errorBox) {
        errorBox.textContent = result.error || 'Could not create account.';
        errorBox.classList.remove('hidden');
      }
      return;
    }

    mergeGuestCartToUser(result.user.userId);
    showToast(`Account created! Welcome, ${result.user.fullName.split(' ')[0]}.`);
    window.location.href = redirectTarget;
  });
}

renderRegister();
