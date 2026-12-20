(() => {
  let selectedAmount = 5000;
  const DEFAULT_MONTHS = 48;
  const MONTHLY_RATE = 0.0085;

  const amountRange = document.getElementById('amount-range');
  const amountDisplay = document.getElementById('amount-display');
  const monthlyPreview = document.getElementById('monthly-preview');

  const formatMXN = (value) =>
    new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
      maximumFractionDigits: 0,
    }).format(value);

  const updateAmount = () => {
    if (amountDisplay) amountDisplay.textContent = `${formatMXN(selectedAmount)} MXN`;
    if (monthlyPreview) {
      const factor = Math.pow(1 + MONTHLY_RATE, DEFAULT_MONTHS);
      const monthly = Math.round((selectedAmount * MONTHLY_RATE * factor) / (factor - 1));
      monthlyPreview.textContent = `${DEFAULT_MONTHS}x ${formatMXN(monthly)} MXN`;
    }
  };

  if (amountRange) {
    amountRange.addEventListener('input', (e) => {
      selectedAmount = Number(e.target.value);
      updateAmount();
    });
  }

  // Mobile Menu
  const mobileMenuBtn = document.getElementById('mobile-menu-btn');
  const mobileMenu = document.getElementById('mobile-menu');
  if (mobileMenuBtn && mobileMenu) {
    mobileMenuBtn.addEventListener('click', () => {
      const isExpanded = mobileMenuBtn.getAttribute('aria-expanded') === 'true';
      mobileMenuBtn.setAttribute('aria-expanded', String(!isExpanded));
      mobileMenu.hidden = isExpanded;
    });

    mobileMenu.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        mobileMenu.hidden = true;
        mobileMenuBtn.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // FAQ Accordion
  document.querySelectorAll('.faq-question').forEach((btn) => {
    btn.addEventListener('click', () => {
      const expanded = btn.getAttribute('aria-expanded') === 'true';
      const answer = btn.nextElementSibling;
      const icon = btn.querySelector('.faq-icon');
      btn.setAttribute('aria-expanded', String(!expanded));
      answer.hidden = expanded;
      if (icon) icon.textContent = expanded ? '+' : '−';
    });
  });

  // Redirect to CURP verification page (solicitud.html)
  const goToVerification = (modality) => {
    const query = new URLSearchParams({
      monto: String(selectedAmount),
      plazo: String(DEFAULT_MONTHS),
    });
    if (modality) query.set('modalidad', modality);
    window.location.href = `inicio/solicitud.html?${query.toString()}`;
  };

  document.querySelectorAll('.open-apply-modal').forEach((btn) => {
    btn.addEventListener('click', () => {
      goToVerification(btn.dataset.modality);
    });
  });

  document.getElementById('btn-login')?.addEventListener('click', () => {
    goToVerification();
  });

  updateAmount();
})();
