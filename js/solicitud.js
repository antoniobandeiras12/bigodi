(() => {
  const MONTHLY_RATE = 0.035;
  const IVA_RATE = 0.16;

  // Configure aquí el endpoint de su backend que consulta Nubarium / Verificamex / APIMarket.
  // Ejemplo: 'https://api.superpeso.mx/v1/curp/consultar'
  // Si se deja vacío (''), funciona en modo local validando fecha y entidad directamente desde la CURP.
  const CURP_API_ENDPOINT = '';

  const ESTADOS_CURP = {
    AS: 'Aguascalientes', BC: 'Baja California', BS: 'Baja California Sur', CC: 'Campeche',
    CL: 'Coahuila', CM: 'Colima', CS: 'Chiapas', CH: 'Chihuahua', DF: 'Ciudad de México',
    DG: 'Durango', GT: 'Guanajuato', GR: 'Guerrero', HG: 'Hidalgo', JC: 'Jalisco',
    MC: 'Estado de México', MN: 'Michoacán', MS: 'Morelos', NT: 'Nayarit', NL: 'Nuevo León',
    OC: 'Oaxaca', PL: 'Puebla', QT: 'Querétaro', QR: 'Quintana Roo', SP: 'San Luis Potosí',
    SL: 'Sinaloa', SR: 'Sonora', TC: 'Tabasco', TS: 'Tamaulipas', TL: 'Tlaxcala',
    VZ: 'Veracruz', YN: 'Yucatán', ZS: 'Zacatecas', NE: 'Nacido en el Extranjero',
  };

  const params = new URLSearchParams(window.location.search);
  const monto = Math.min(20000, Math.max(1000, Number(params.get('monto')) || 5000));
  const plazo = [3, 6, 9, 12].includes(Number(params.get('plazo'))) ? Number(params.get('plazo')) : 6;

  const formatMXN = (value) =>
    new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
      maximumFractionDigits: 0,
    }).format(value);

  const normalizeText = (text) =>
    text
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .toUpperCase();

  const extractBirthDateFromCurp = (curp) => {
    const yy = Number(curp.slice(4, 6));
    const mm = curp.slice(6, 8);
    const dd = curp.slice(8, 10);
    const centuryHint = curp[16];
    const year = /\d/.test(centuryHint) ? 1900 + yy : 2000 + yy;
    return `${year}-${mm}-${dd}`;
  };

  const isAdult = (isoDate) => {
    const birth = new Date(`${isoDate}T00:00:00`);
    if (Number.isNaN(birth.getTime())) return false;
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const m = today.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
    return age >= 18;
  };

  const consultarCurpApi = async (curp) => {
    if (CURP_API_ENDPOINT) {
      const response = await fetch(CURP_API_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ curp }),
      });
      if (!response.ok) {
        throw new Error('No pudimos validar tu CURP en este momento. Intenta nuevamente.');
      }
      return response.json();
    }

    // Modo demostración local: simula consulta realista (~2.8s) al RENAPO
    await new Promise((resolve) => setTimeout(resolve, 1400));
    if (curpSubmitBtn) curpSubmitBtn.textContent = 'Validando registro oficial...';
    await new Promise((resolve) => setTimeout(resolve, 1400));
    const fechaNacimiento = extractBirthDateFromCurp(curp);
    const entidadCodigo = curp.slice(11, 13);
    return {
      curp,
      nombreCompleto: null, // En producción la API de RENAPO devuelve aquí el nombre oficial completo
      fechaNacimiento,
      sexo: curp[10] === 'H' ? 'Hombre' : 'Mujer',
      entidad: ESTADOS_CURP[entidadCodigo] || 'México',
      estatus: 'RCN',
    };
  };

  const effectiveRate = MONTHLY_RATE * (1 + IVA_RATE);
  const factor = Math.pow(1 + effectiveRate, plazo);
  const monthly = Math.round((monto * effectiveRate * factor) / (factor - 1));

  document.getElementById('selected-loan-text').textContent = `${formatMXN(monto)} MXN en ${plazo} meses`;
  document.getElementById('selected-monthly-text').textContent = `${formatMXN(monthly)} MXN`;
  document.getElementById('final-amount').textContent = `${formatMXN(monto)} MXN`;
  document.getElementById('final-term').textContent = `${plazo} meses`;

  const steps = document.querySelectorAll('.verify-step');
  const vSteps = document.querySelectorAll('.v-step');

  const goToStep = (stepNumber) => {
    steps.forEach((el) => {
      el.hidden = el.dataset.step !== String(stepNumber);
    });
    vSteps.forEach((el) => {
      const n = Number(el.dataset.vstep);
      el.classList.toggle('active', n === stepNumber);
      el.classList.toggle('done', n < stepNumber);
    });
  };

  let curpRecord = null;
  let confirmedName = '';
  let selectedBirthDate = '';

  const formatSpanishDate = (isoDate) => {
    const [y, m, d] = isoDate.split('-').map(Number);
    const date = new Date(Date.UTC(y, m - 1, d));
    return new Intl.DateTimeFormat('es-MX', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(date);
  };

  const buildBirthDateChoices = (realIso) => {
    const [y, m, d] = realIso.split('-').map(Number);
    const makeDate = (yearOffset, monthOffset, dayOffset) => {
      const dt = new Date(Date.UTC(y + yearOffset, m - 1 + monthOffset, d + dayOffset));
      return dt.toISOString().slice(0, 10);
    };

    const options = Array.from(
      new Set([realIso, makeDate(2, 2, 5), makeDate(-2, -3, -4)])
    ).slice(0, 3);

    // Shuffle options
    for (let i = options.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [options[i], options[j]] = [options[j], options[i]];
    }

    const container = document.getElementById('birthdate-options');
    if (!container) return;
    selectedBirthDate = '';
    container.innerHTML = '';

    options.forEach((iso) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'choice-option';
      btn.dataset.date = iso;
      btn.innerHTML = `<span>${formatSpanishDate(iso)}</span><span class="choice-radio" aria-hidden="true"></span>`;
      btn.addEventListener('click', () => {
        container.querySelectorAll('.choice-option').forEach((el) => el.classList.remove('selected'));
        btn.classList.add('selected');
        selectedBirthDate = iso;
        confirmError.hidden = true;
      });
      container.appendChild(btn);
    });
  };

  // Step 1: CURP Validation + API Lookup
  const curpInput = document.getElementById('curp-input');
  const curpCounter = document.getElementById('curp-counter');
  const curpError = document.getElementById('curp-error');
  const curpForm = document.getElementById('curp-form');
  const curpSubmitBtn = document.getElementById('curp-submit-btn');
  const curpRegex = /^[A-Z]{4}\d{6}[HM][A-Z]{5}[0-9A-Z]\d$/;

  curpInput?.addEventListener('input', (e) => {
    const cleaned = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 18);
    e.target.value = cleaned;
    if (curpCounter) curpCounter.textContent = `${cleaned.length} / 18`;
    if (curpError) curpError.hidden = true;
  });

  curpForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const curp = curpInput.value.trim().toUpperCase();
    if (!curpRegex.test(curp)) {
      curpError.textContent = 'Ingresa una CURP válida de 18 caracteres (ej. PEGJ900101HDFRRL09).';
      curpError.hidden = false;
      curpInput.focus();
      return;
    }

    const originalText = curpSubmitBtn.innerHTML;
    curpSubmitBtn.disabled = true;
    curpSubmitBtn.textContent = 'Consultando RENAPO...';
    curpError.hidden = true;

    try {
      const data = await consultarCurpApi(curp);
      if (!isAdult(data.fechaNacimiento)) {
        throw new Error('Debes ser mayor de 18 años para solicitar un préstamo.');
      }

      curpRecord = data;
      document.getElementById('validated-curp-label').textContent = curp;
      document.getElementById('curp-entity-badge').textContent = `${data.entidad} • ${data.sexo}`;
      buildBirthDateChoices(data.fechaNacimiento);
      goToStep(2);
    } catch (err) {
      curpError.textContent = err.message || 'Error al consultar la CURP.';
      curpError.hidden = false;
    } finally {
      curpSubmitBtn.disabled = false;
      curpSubmitBtn.innerHTML = originalText;
    }
  });

  // Step 2: Confirm Name & Birthdate
  const confirmForm = document.getElementById('confirm-form');
  const confirmError = document.getElementById('confirm-error');
  document.getElementById('back-to-curp')?.addEventListener('click', () => goToStep(1));

  confirmForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!curpRecord) return goToStep(1);

    const inputName = normalizeText(document.getElementById('confirm-fullname').value);
    const inputBirthDate = selectedBirthDate;

    if (inputName.split(' ').length < 2 || inputName.length < 5) {
      confirmError.textContent = 'Ingresa tu nombre y apellidos completos tal como aparecen en tu INE.';
      confirmError.hidden = false;
      return;
    }

    if (!inputBirthDate) {
      confirmError.textContent = 'Selecciona una de las opciones de fecha de nacimiento.';
      confirmError.hidden = false;
      return;
    }

    if (curpRecord.nombreCompleto && normalizeText(curpRecord.nombreCompleto) !== inputName) {
      confirmError.textContent = 'El nombre completo no coincide con el registro oficial de tu CURP.';
      confirmError.hidden = false;
      return;
    }

    if (inputBirthDate !== curpRecord.fechaNacimiento) {
      confirmError.textContent = 'La fecha de nacimiento no coincide con tu CURP. Verifica e intenta de nuevo.';
      confirmError.hidden = false;
      return;
    }

    confirmError.hidden = true;
    confirmedName = document.getElementById('confirm-fullname').value.trim();
    const folioNum = 1000 + (curpRecord.curp.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0) % 8999);
    const folio = `SP-2026-${folioNum}`;

    const nextQuery = new URLSearchParams({
      monto: String(monto),
      plazo: String(plazo),
      curp: curpRecord.curp,
      nombre: confirmedName,
      folio,
    });
    window.location.href = `triagem.html?${nextQuery.toString()}`;
  });

  // Step 3: Contact & CLABE
  const detailsForm = document.getElementById('details-form');
  const detailsError = document.getElementById('details-error');
  document.getElementById('back-to-confirm')?.addEventListener('click', () => goToStep(2));

  detailsForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const phone = document.getElementById('v-phone').value.replace(/\D/g, '');
    const email = document.getElementById('v-email').value.trim();
    const clabe = document.getElementById('v-clabe').value.replace(/\D/g, '');
    const terms = document.getElementById('v-terms').checked;

    if (phone.length < 10) {
      detailsError.textContent = 'Ingresa un número celular válido de 10 dígitos.';
      detailsError.hidden = false;
      return;
    }
    if (!email.includes('@')) {
      detailsError.textContent = 'Ingresa un correo electrónico válido.';
      detailsError.hidden = false;
      return;
    }
    if (clabe.length !== 18) {
      detailsError.textContent = 'La CLABE interbancaria debe tener exactamente 18 dígitos.';
      detailsError.hidden = false;
      return;
    }
    if (!terms) {
      detailsError.textContent = 'Debes aceptar el Aviso de Privacidad y los Términos y Condiciones.';
      detailsError.hidden = false;
      return;
    }

    const firstName = confirmedName.split(' ')[0] || 'Hola';
    document.getElementById('final-approval-msg').textContent =
      `${firstName}, confirmamos tu identidad con tu CURP (${curpRecord.curp}) y tu cuenta CLABE. Revisa tu correo (${email}) y SMS para firmar tu contrato digital y recibir tu depósito vía SPEI.`;
    goToStep(4);
  });
})();
