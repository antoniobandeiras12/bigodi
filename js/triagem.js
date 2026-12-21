(() => {
  const params = new URLSearchParams(window.location.search);
  const monto = Number(params.get('monto')) || 5000;
  const plazo = Number(params.get('plazo')) || 6;
  const nombre = params.get('nombre') || 'Cliente Verificado';
  const curp = params.get('curp') || '';
  const folio = params.get('folio') || `SP-2026-${1000 + Math.floor(Math.random() * 8999)}`;

  const maskCurp = (value) => {
    if (!value || value.length < 10) return 'CURP Verificada';
    return `${value.slice(0, 4)}••••••${value.slice(-4)}`;
  };

  const formatMXN = (value) =>
    new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
      maximumFractionDigits: 0,
    }).format(value);

  document.getElementById('header-user-name').textContent = nombre.toUpperCase();
  document.getElementById('header-user-curp').textContent = maskCurp(curp);

  const loanChip = document.getElementById('triage-loan-chip');
  if (loanChip) {
    loanChip.textContent = `${formatMXN(monto)} MXN • ${plazo} meses`;
  }

  const answers = {
    purpose: '',
    occupation: '',
    income: '',
    payday: '',
    education: '',
    creditStatus: '',
  };

  const steps = Array.from(document.querySelectorAll('.triage-step'));
  const progressFill = document.getElementById('triage-progress-fill');
  const stepCounter = document.getElementById('triage-step-counter');
  const triageCard = document.getElementById('triage-card');
  const specialistCard = document.getElementById('specialist-card');

  let currentStep = 1;

  const showStep = (nextStep) => {
    if (nextStep === currentStep) return;
    const direction = nextStep > currentStep ? 'forward' : 'backward';
    const currentEl = steps.find((s) => Number(s.dataset.tstep) === currentStep);
    const nextEl = steps.find((s) => Number(s.dataset.tstep) === nextStep);
    if (!nextEl) return;

    if (currentEl) {
      currentEl.classList.remove('is-active', 'anim-forward', 'anim-backward');
      currentEl.hidden = true;
    }

    nextEl.hidden = false;
    nextEl.classList.remove('anim-forward', 'anim-backward');
    // Force reflow so CSS animation replays cleanly on every transition
    void nextEl.offsetWidth;
    nextEl.classList.add('is-active', direction === 'forward' ? 'anim-forward' : 'anim-backward');

    currentStep = nextStep;
    if (progressFill) progressFill.style.width = `${nextStep * 20}%`;
    if (stepCounter) stepCounter.textContent = `Paso ${nextStep} de 5`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Handle option card / row selection groups
  document.querySelectorAll('[data-group]').forEach((groupEl) => {
    const groupKey = groupEl.dataset.group;
    groupEl.querySelectorAll('button').forEach((btn) => {
      btn.addEventListener('click', () => {
        groupEl.querySelectorAll('button').forEach((b) => b.classList.remove('selected'));
        btn.classList.add('selected');
        answers[groupKey] = btn.dataset.value || '';
        const err = btn.closest('.triage-step')?.querySelector('.triage-error');
        if (err) err.hidden = true;
      });
    });
  });

  // Custom Branded SúperPeso Accordion Dropdowns
  document.querySelectorAll('.sp-dropdown').forEach((dd) => {
    const trigger = dd.querySelector('.sp-dropdown-trigger');
    const menu = dd.querySelector('.sp-dropdown-menu');
    const label = dd.querySelector('.sp-dd-label');
    const hiddenInput = dd.querySelector('input[type="hidden"]');

    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = menu.hidden;
      document.querySelectorAll('.sp-dropdown-menu').forEach((m) => {
        m.hidden = true;
        m.previousElementSibling?.setAttribute('aria-expanded', 'false');
        m.closest('.sp-dropdown')?.classList.remove('is-open');
      });
      menu.hidden = !willOpen;
      trigger.setAttribute('aria-expanded', String(willOpen));
      dd.classList.toggle('is-open', willOpen);
    });

    dd.querySelectorAll('.sp-dd-item').forEach((item) => {
      item.addEventListener('click', () => {
        dd.querySelectorAll('.sp-dd-item').forEach((i) => i.classList.remove('selected'));
        item.classList.add('selected');
        label.textContent = item.textContent;
        label.classList.remove('is-placeholder');
        hiddenInput.value = item.dataset.value || '';
        menu.hidden = true;
        trigger.setAttribute('aria-expanded', 'false');
        dd.classList.remove('is-open');
        const err = dd.closest('.triage-step')?.querySelector('.triage-error');
        if (err) err.hidden = true;
      });
    });
  });

  document.addEventListener('click', () => {
    document.querySelectorAll('.sp-dropdown-menu').forEach((m) => {
      m.hidden = true;
      m.previousElementSibling?.setAttribute('aria-expanded', 'false');
      m.closest('.sp-dropdown')?.classList.remove('is-open');
    });
  });

  // Back buttons
  document.querySelectorAll('[data-prev]').forEach((btn) => {
    btn.addEventListener('click', () => showStep(Number(btn.dataset.prev)));
  });

  // Next buttons with validation
  document.getElementById('next-1')?.addEventListener('click', () => {
    if (!answers.purpose) {
      document.getElementById('err-1').hidden = false;
      return;
    }
    showStep(2);
  });

  document.getElementById('next-2')?.addEventListener('click', () => {
    if (!answers.occupation) {
      document.getElementById('err-2').hidden = false;
      return;
    }
    showStep(3);
  });

  document.getElementById('next-3')?.addEventListener('click', () => {
    const income = document.getElementById('triage-income').value;
    const payday = Number(document.getElementById('triage-payday').value);
    if (!income || !payday || payday < 1 || payday > 31) {
      document.getElementById('err-3').hidden = false;
      return;
    }
    answers.income = income;
    answers.payday = String(payday);
    document.getElementById('err-3').hidden = true;
    showStep(4);
  });

  document.getElementById('next-4')?.addEventListener('click', () => {
    if (!answers.education) {
      document.getElementById('err-4').hidden = false;
      return;
    }
    showStep(5);
  });

  document.getElementById('next-5')?.addEventListener('click', () => {
    if (!answers.creditStatus) {
      document.getElementById('err-5').hidden = false;
      return;
    }

    triageCard.hidden = true;
    specialistCard.hidden = false;
    specialistCard.classList.add('anim-fade-up');
    const summaryEl = document.getElementById('specialist-offer-summary');
    if (summaryEl) {
      summaryEl.innerHTML = `Solicitud de <strong>${formatMXN(monto)} MXN</strong> a <strong>${plazo} meses</strong> • ${answers.purpose}`;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  document.getElementById('talk-specialist-btn')?.addEventListener('click', () => {
    const query = new URLSearchParams({
      monto: String(monto),
      plazo: String(plazo),
      nombre,
      curp,
      folio,
      finalidad: answers.purpose,
      ocupacion: answers.occupation,
      ingreso: answers.income,
      buro: answers.creditStatus,
    });
    window.location.href = `chat.html?${query.toString()}`;
  });
})();
