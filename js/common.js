window.SuperPeso = (() => {
  const formatMXN = (value) =>
    new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
      maximumFractionDigits: 0,
    }).format(value);

  const formatMXN2 = (value) =>
    new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);

  const maskCurp = (curp) => {
    if (!curp || curp.length < 10) return 'CURP Verificada';
    return `${curp.slice(0, 4)}••••••${curp.slice(-4)}`;
  };

  const initUserHeader = (nameId, curpId, params) => {
    const nombre = params.get('nombre') || 'Cliente Verificado';
    const curp = params.get('curp') || '';
    const nameEl = document.getElementById(nameId);
    const curpEl = document.getElementById(curpId);
    if (nameEl) nameEl.textContent = nombre.toUpperCase();
    if (curpEl) curpEl.textContent = maskCurp(curp);
    return { nombre, curp };
  };

  return { formatMXN, formatMXN2, maskCurp, initUserHeader };
})();
