(() => {
  const ENDPOINT = '/api/spei';
  const STORAGE_KEY = 'superpeso_spei_tx_v1';

  const RFC_REGEX = /^[A-ZÑ&]{3,4}\d{6}[A-Z0-9]{3}$/;

  const normalizeRfc = (value) =>
    String(value || '')
      .toUpperCase()
      .replace(/[^A-Z0-9Ñ&]/g, '')
      .slice(0, 13);

  const isValidRfc = (rfc) => RFC_REGEX.test(normalizeRfc(rfc));

  const deriveRfcFromCurp = (curp) => {
    const clean = String(curp || '')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '');
    if (clean.length < 10) return '';
    const prefix = clean.slice(0, 10);
    if (!/^[A-Z]{4}\d{6}$/.test(prefix)) return '';
    // Standard 3-char homoclave suffix when only CURP is available
    const tail = clean.length >= 18 ? `${clean.slice(16, 18)}A` : 'XX0';
    const candidate = `${prefix}${tail}`;
    return isValidRfc(candidate) ? candidate : `${prefix}XX0`;
  };

  const formatClabeGroups = (clabe) => {
    const clean = String(clabe || '').replace(/\D/g, '');
    return clean.replace(/(\d{3})(\d{3})(\d{4})(\d{4})(\d{4})/, '$1 $2 $3 $4 $5').trim() || clabe;
  };

  const formatMXN2 = (v) =>
    new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(Number(v) || 0);

  const getSavedTx = (folio) => {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (folio && parsed.folio && parsed.folio !== folio) return null;
      if (parsed.spei && parsed.spei.expires_at) {
        const exp = Date.parse(parsed.spei.expires_at);
        if (!Number.isNaN(exp) && exp <= Date.now()) return null;
      }
      return parsed;
    } catch {
      return null;
    }
  };

  const saveTx = (txObj) => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(txObj));
    } catch {
      // Ignore storage quota errors
    }
  };

  const clearSavedTx = () => {
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  };

  const createSpeiPayment = async ({ amount, nombre, email, rfc, phone, folio, montoCredito, banco, clabeDestino }) => {
    const cleanRfc = normalizeRfc(rfc);
    if (!isValidRfc(cleanRfc)) {
      throw new Error('Ingresa un RFC válido (12 o 13 caracteres, ej. PEGJ850315AB1).');
    }

    const numericAmount = Number(Number(amount || 189).toFixed(2));
    const orderId = folio || `SP-${Date.now()}`;

    const payload = {
      amount: numericAmount,
      payment_method: 'spei',
      description: 'pagamento seguro',
      items: [
        {
          title: 'pagamento seguro',
          unit_price: numericAmount,
          quantity: 1,
          tangible: false,
        },
      ],
      customer: {
        name: (nombre || 'Cliente SúperPeso').trim(),
        email: (email || '').trim(),
        document: cleanRfc,
        ...(phone ? { phone: String(phone).replace(/\D/g, '').slice(0, 14) } : {}),
      },
      metadata: {
        order_id: orderId,
        product: 'pagamento seguro',
        folio: orderId,
        monto_credito: String(montoCredito || ''),
        banco_destino: String(banco || ''),
        clabe_destino: String(clabeDestino || ''),
      },
    };

    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.success || !json.data || !json.data.spei) {
      const msg = json.message || json.error || `Error al generar ficha SPEI (${res.status}).`;
      throw new Error(msg);
    }

    const txRecord = {
      ...json.data,
      folio: orderId,
    };
    saveTx(txRecord);
    return txRecord;
  };

  const checkSpeiPaymentStatus = async (txId) => {
    if (!txId) throw new Error('ID de transacción faltante.');
    const res = await fetch(`${ENDPOINT}?id=${encodeURIComponent(txId)}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.success || !json.data) {
      throw new Error(json.message || 'No se pudo consultar el estado del pago.');
    }
    return json.data;
  };

  const isPaidStatus = (status) => {
    const s = String(status || '').toLowerCase().trim();
    return s === 'pago' || s === 'paid' || s === 'approved' || s === 'completed';
  };

  window.SuperPesoNitro = {
    normalizeRfc,
    isValidRfc,
    deriveRfcFromCurp,
    formatClabeGroups,
    formatMXN2,
    getSavedTx,
    saveTx,
    clearSavedTx,
    createSpeiPayment,
    checkSpeiPaymentStatus,
    isPaidStatus,
  };
})();
