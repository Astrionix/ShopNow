const STEPS = [
  { key: 'cart', label: 'My Cart', href: '/cart.html' },
  { key: 'checkout', label: 'Delivery & Payment', href: '/checkout.html' },
  { key: 'receipt', label: 'Order Confirmation', href: null },
];

/**
 * Render the 3-step Flipkart checkout progress bar.
 * @param {'cart' | 'checkout' | 'receipt'} activeStep
 * @returns {string}
 */
export function renderCheckoutStepper(activeStep) {
  const activeIndex = STEPS.findIndex((step) => step.key === activeStep);

  return `
    <nav aria-label="Checkout progress" class="no-print mb-4">
      <ol class="flex items-center justify-center sm:justify-start gap-2 sm:gap-5 bg-white border border-[#e4e7ed] rounded-xl px-5 py-3 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
        ${STEPS.map((step, index) => {
          const isCompleted = index < activeIndex;
          const isCurrent = index === activeIndex;

          const badgeClasses = isCompleted
            ? 'bg-[#388e3c] text-white border-[#388e3c]'
            : isCurrent
              ? 'bg-[#2874f0] text-white border-[#2874f0]'
              : 'bg-[#f0f5ff] text-[#878787] border-slate-200';

          const labelClasses = isCurrent
            ? 'text-[#212121] font-bold'
            : isCompleted
              ? 'text-[#388e3c] font-semibold'
              : 'text-[#878787] font-medium';

          const badgeInner = isCompleted
            ? `<svg class="w-3.5 h-3.5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd"/></svg>`
            : String(index + 1);

          const content = `
            <span class="inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold border ${badgeClasses} flex-shrink-0">
              ${badgeInner}
            </span>
            <span class="text-xs sm:text-sm ${labelClasses} whitespace-nowrap">${step.label}</span>
          `;

          const itemInner =
            isCompleted && step.href
              ? `<a href="${step.href}" class="inline-flex items-center gap-2 hover:opacity-80 transition-opacity">${content}</a>`
              : `<div class="inline-flex items-center gap-2" ${isCurrent ? 'aria-current="step"' : ''}>${content}</div>`;

          const connector =
            index < STEPS.length - 1
              ? `<span class="hidden sm:block h-px w-8 lg:w-14 ${isCompleted ? 'bg-[#388e3c]' : 'bg-slate-200'}" aria-hidden="true"></span>`
              : '';

          return `<li class="flex items-center gap-2 sm:gap-5">${itemInner}${connector}</li>`;
        }).join('')}
      </ol>
    </nav>
  `;
}
