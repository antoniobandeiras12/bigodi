(() => {
  const MONTHLY_RATE = 0.0085; // 0.85% tasa mensual mínima

  let selectedAmount = 5000;
  let selectedMonths = 6;

  const amountRange = document.getElementById('amount-range');
  const amountDisplay = document.getElementById('amount-display');
  const termDisplay = document.getElementById('term-display');
  const monthlyPaymentEl = document.getElementById('monthly-payment');
  const totalPaymentEl = document.getElementById('total-payment');
  const termPills = document.querySelectorAll('.term-pill');

  const formatMXN = (value) =>
    new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
      maximumFractionDigits: 0,
    }).format(value);

  const calculateLoan = () => {
    const factor = Math.pow(1 + MONTHLY_RATE, selectedMonths);
    const monthly = (selectedAmount * MONTHLY_RATE * factor) / (factor - 1);
    const total = monthly * selectedMonths;

    if (amountDisplay) amountDisplay.textContent = `${formatMXN(selectedAmount)} MXN`;
    if (termDisplay) termDisplay.textContent = `${selectedMonths} meses`;
    if (monthlyPaymentEl) monthlyPaymentEl.textContent = `${formatMXN(Math.round(monthly))} MXN`;
    if (totalPaymentEl) totalPaymentEl.textContent = `${formatMXN(Math.round(total))} MXN`;
  };

  if (amountRange) {
    amountRange.addEventListener('input', (e) => {
      selectedAmount = Number(e.target.value);
      calculateLoan();
    });
  }

  termPills.forEach((pill) => {
    pill.addEventListener('click', () => {
      termPills.forEach((p) => p.classList.remove('active'));
      pill.classList.add('active');
      selectedMonths = Number(pill.dataset.months);
      calculateLoan();
    });
  });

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
      plazo: String(selectedMonths),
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

  calculateLoan();
})();
