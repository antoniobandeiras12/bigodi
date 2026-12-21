(() => {
  const params = new URLSearchParams(window.location.search);
  const montoInicial = Number(params.get('monto')) || 5000;
  const nombre = params.get('nombre') || 'Cliente Verificado';
  const primerNombre = nombre.split(' ')[0] || '';
  const curp = params.get('curp') || '';
  const folio = params.get('folio') || `SP-2026-${1000 + Math.floor(Math.random() * 8999)}`;
  const finalidadParam = params.get('finalidad') || '';
  const ocupacionParam = params.get('ocupacion') || '';
  const ingresoParam = params.get('ingreso') || '';
  const buroParam = params.get('buro') || '';

  const stage = document.getElementById('chat-stage');
  const progBar = document.getElementById('chat-prog-bar');
  const statusEl = document.getElementById('chat-status');
  const statusText = document.getElementById('chat-status-text');

  const formatMXN = (v) =>
    new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 }).format(v);

  const formatMXN2 = (v) =>
    new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(v);

  const mapFinalidad = (txt) => {
    const t = txt.toLowerCase();
    if (t.includes('deuda')) return 'dividas';
    if (t.includes('médica') || t.includes('medica')) return 'medica';
    if (t.includes('remodel')) return 'reforma';
    if (t.includes('negocio')) return 'negocio';
    return t ? 'outro' : '';
  };

  const answers = {
    finalidade: mapFinalidad(finalidadParam),
    ocupacao: ocupacionParam,
    renda: ingresoParam,
    buro: buroParam,
    clabe: '',
    banco: '',
  };

  let progress = 8;
  const advanceProg = (step = 8) => {
    progress = Math.min(98, progress + step);
    if (progBar) progBar.style.width = `${progress}%`;
  };

  const setTyping = (isTyping) => {
    if (!statusEl || !statusText) return;
    statusEl.classList.toggle('typing', isTyping);
    statusText.textContent = isTyping ? 'escribiendo...' : 'en línea';
  };

  const formatRichText = (str) =>
    str.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');

  const swapPage = (newPage) => {
    const oldPage = stage.querySelector('.qpage');
    newPage.className = 'qpage enter';
    stage.appendChild(newPage);
    if (oldPage) {
      oldPage.classList.remove('enter');
      oldPage.classList.add('leave');
      setTimeout(() => oldPage.remove(), 250);
    }
  };

  const appendBubble = (page, html, showAvatar = true) => {
    const qtop = page.querySelector('.qtop');
    const row = document.createElement('div');
    row.className = 'qrow';
    row.innerHTML = `<div class="mav ${showAvatar ? '' : 'ghost'}"><img src="../assets/specialist-sofia.jpg" alt="" /></div><div class="bubble">${html}</div>`;
    qtop.appendChild(row);
    page.scrollTop = page.scrollHeight;
    return row;
  };

  const typeMessages = (page, messages, done) => {
    let i = 0;
    const next = () => {
      if (i >= messages.length) {
        setTyping(false);
        return done && done();
      }
      setTyping(true);
      const typingRow = appendBubble(
        page,
        '<span class="typing-dots"><span></span><span></span><span></span></span>',
        i === 0
      );
      const typingMs = Math.min(2200, Math.max(1050, messages[i].length * 18));
      setTimeout(() => {
        typingRow.remove();
        appendBubble(page, formatRichText(messages[i]), i === 0);
        i++;
        setTimeout(next, 420);
      }, typingMs);
    };
    next();
  };

  const askQuestion = (qObj, cb) => {
    const page = document.createElement('div');
    page.innerHTML = '<div class="qtop"></div><div class="opts"></div>';
    swapPage(page);
    const optsBox = page.querySelector('.opts');

    typeMessages(page, qObj.agent, () => {
      qObj.options.forEach((opt) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'opt';
        btn.innerHTML = `<span class="lbl">${opt.label}</span><span class="ar"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M9 18l6-6-6-6"/></svg></span>`;
        btn.onclick = () => {
          optsBox.querySelectorAll('button').forEach((b) => (b.disabled = true));
          answers[qObj.save] = opt.val;
          advanceProg(7);
          if (opt.reply) {
            typeMessages(page, [opt.reply], () => setTimeout(cb, 350));
          } else {
            cb();
          }
        };
        optsBox.appendChild(btn);
      });
      optsBox.classList.add('show');
      page.scrollTop = page.scrollHeight;
    });
  };

  const askSequence = (list, done) => {
    let idx = 0;
    const step = () => {
      if (idx >= list.length) return done();
      askQuestion(list[idx++], step);
    };
    step();
  };

  // Purpose-specific branches adapted for Mexico
  const BRANCH = {
    dividas: [
      {
        save: 'valordivida',
        agent: [
          'Decidir liquidar tus deudas es un paso enorme 👏',
          'Cuéntame con confianza: **¿cuánto debes aproximadamente** en total hoy?',
        ],
        options: [
          { label: 'Hasta $10,000 MXN', val: 'ate10k' },
          { label: 'De $10,000 a $25,000 MXN', val: '10a25k' },
          { label: 'De $25,000 a $50,000 MXN', val: '25a50k' },
          { label: 'Más de $50,000 MXN', val: '+50k' },
        ],
      },
      {
        save: 'credor',
        agent: ['Anotado. ¿Esa deuda es principalmente con **tarjeta o banco**, **otro préstamo** o **gastos del hogar**?'],
        options: [
          { label: 'Tarjeta de crédito o banco', val: 'tarjeta' },
          { label: 'Otro préstamo', val: 'prestamo' },
          { label: 'Gastos o servicios del hogar', val: 'gastos' },
        ],
      },
      {
        save: 'pagaminimo',
        agent: ['Y hoy, siendo sinceros: ¿todavía alcanzas a cubrir al menos **el pago mínimo**?'],
        options: [
          { label: 'Sí, todavía puedo', val: 'sim' },
          { label: 'Está complicado ahorita', val: 'nao', reply: 'Tranquilo(a), **exactamente para eso** estoy aquí. Vamos a ayudarte a respirar mejor.' },
        ],
      },
    ],
    medica: [
      {
        save: 'urgencia',
        agent: ['Lamento mucho el momento. Voy a agilizar tu caso al máximo. ¿Es una urgencia **para hoy**?'],
        options: [
          { label: 'Sí, es para hoy mismo', val: 'agora' },
          { label: 'Para los próximos días', val: 'dias' },
        ],
      },
      {
        save: 'quem',
        agent: ['Entendido. ¿Este apoyo médico es para **ti** o para **un familiar**?'],
        options: [
          { label: 'Para mí', val: 'eu' },
          { label: 'Para un familiar', val: 'familiar', reply: 'Cuidar a la familia es prioridad. Vamos a avanzar rápido con tu solicitud.' },
        ],
      },
    ],
    reforma: [
      {
        save: 'reformasize',
        agent: ['¡Qué excelente proyecto! ¿Es una **remodelación grande** o **arreglos puntuales** en casa?'],
        options: [
          { label: 'Remodelación grande', val: 'grande' },
          { label: 'Arreglos puntuales', val: 'peq' },
        ],
      },
      {
        save: 'imovel',
        agent: ['¿La vivienda es **propia** o **rentada**?'],
        options: [
          { label: 'Propia', val: 'proprio' },
          { label: 'Rentada', val: 'alugado' },
        ],
      },
    ],
    negocio: [
      {
        save: 'negstatus',
        agent: ['¡Qué orgullo emprender! Invertir en tu negocio es una gran decisión. ¿Tu negocio **ya está operando** o **va empezando**?'],
        options: [
          { label: 'Ya está operando', val: 'sim' },
          { label: 'Voy empezando', val: 'novo' },
        ],
      },
      {
        save: 'usocredito',
        agent: ['¿El dinero lo usarías más para **capital de trabajo** (mercancía/caja) o para **equipo/herramienta**?'],
        options: [
          { label: 'Capital de trabajo / mercancía', val: 'giro' },
          { label: 'Equipo o herramienta', val: 'equip' },
        ],
      },
    ],
    outro: [
      {
        save: 'tipoobjetivo',
        agent: ['Me da gusto que estés planeando tus metas. ¿Es para una **compra**, un **viaje** u **otro objetivo**?'],
        options: [
          { label: 'Una compra importante', val: 'compra' },
          { label: 'Un viaje', val: 'viagem' },
          { label: 'Otro objetivo personal', val: 'outro' },
        ],
      },
      {
        save: 'planejado',
        agent: ['¿Es algo que vienes **planeando** o una necesidad **para ahora**?'],
        options: [
          { label: 'Es planeado', val: 'plan' },
          { label: 'Es para ahora', val: 'agora' },
        ],
      },
    ],
  };

  const Q_finalidade = {
    save: 'finalidade',
    agent: ['Antes de ver los montos, cuéntame con confianza: **¿para qué necesitas** este préstamo?'],
    options: [
      { label: 'Pagar deudas', val: 'dividas' },
      { label: 'Emergencia médica', val: 'medica' },
      { label: 'Remodelar casa', val: 'reforma' },
      { label: 'Mi negocio', val: 'negocio' },
      { label: 'Otro motivo', val: 'outro' },
    ],
  };

  const Q_parcela = {
    save: 'parcela_cabe',
    agent: ['Para cuidar tu bolsillo sin presionarte: **¿qué mensualidad te queda cómoda** pagar al mes?'],
    options: [
      { label: 'Hasta $800 MXN al mes', val: 800 },
      { label: 'Entre $800 y $1,500 MXN', val: 1500 },
      { label: 'Entre $1,500 y $3,000 MXN', val: 3000 },
      { label: 'Más de $3,000 MXN', val: 4500 },
    ],
  };

  // Step 1: Greeting + Identity Card
  const confirmarIdentidade = (done) => {
    const page = document.createElement('div');
    page.innerHTML = `<div class="qtop"></div><div class="opts"><button type="button" class="opt" id="idBtn"><span class="lbl">Sí, soy yo — continuar</span><span class="ar"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M9 18l6-6-6-6"/></svg></span></button></div>`;
    swapPage(page);

    const greet = [
      `${primerNombre ? `¡Hola, ${primerNombre}!` : '¡Hola!'} Soy **Sofía Ramírez**, especialista en crédito de SúperPeso.`,
      'Ya validé tu **CURP** de forma segura para agilizar tu trámite. Confirma que tus datos están correctos:',
    ];

    typeMessages(page, greet, () => {
      const card = document.createElement('div');
      card.className = 'chat-card';
      card.innerHTML = `
        <span class="id-badge">Validación oficial completada • ${folio}</span>
        <div class="id-row"><span class="id-k">Folio</span><span class="id-v">${folio}</span></div>
        <div class="id-row"><span class="id-k">Nombre</span><span class="id-v">${nombre}</span></div>
        <div class="id-row"><span class="id-k">CURP</span><span class="id-v">${curp || 'Verificada'}</span></div>
        <div class="id-row"><span class="id-k">Solicitud inicial</span><span class="id-v">${formatMXN(montoInicial)} MXN</span></div>
        <div class="id-foot">Protección conforme a la LFPDPPP de México</div>
      `;
      page.querySelector('.qtop').appendChild(card);
      page.querySelector('.opts').classList.add('show');
      page.scrollTop = page.scrollHeight;
    });

    page.querySelector('#idBtn').onclick = () => {
      advanceProg(10);
      done();
    };
  };

  // Step 2: CLABE / Bank SPEI details inside chat
  const pedirClabeSpei = (done) => {
    const page = document.createElement('div');
    page.innerHTML = '<div class="qtop"></div>';
    swapPage(page);

    typeMessages(
      page,
      ['¡Perfecto! Ahora indícame a qué **cuenta bancaria (CLABE)** enviaremos tu depósito inmediato vía **SPEI**:'],
      () => {
        const card = document.createElement('div');
        card.className = 'chat-card';
        card.innerHTML = `
          <div class="chat-field">
            <label for="chat-bank">Banco en México</label>
            <select id="chat-bank" class="chat-select">
              <option value="">Selecciona tu banco</option>
              <option value="BBVA">BBVA México</option>
              <option value="Santander">Santander</option>
              <option value="Banorte">Banorte</option>
              <option value="Citibanamex">Citibanamex</option>
              <option value="Nu México">Nu México</option>
              <option value="Mercado Pago">Mercado Pago</option>
              <option value="Otro banco">Otro banco</option>
            </select>
          </div>
          <div class="chat-field">
            <label for="chat-clabe">CLABE interbancaria (18 dígitos)</label>
            <input id="chat-clabe" class="chat-input" type="tel" maxlength="18" placeholder="012180001234567890" />
          </div>
          <div id="chat-clabe-err" class="chat-err" hidden></div>
          <button type="button" class="cta-btn" id="chat-clabe-btn">Continuar con mi oferta</button>
        `;
        page.appendChild(card);
        page.scrollTop = page.scrollHeight;

        card.querySelector('#chat-clabe-btn').onclick = () => {
          const banco = card.querySelector('#chat-bank').value;
          const clabe = card.querySelector('#chat-clabe').value.replace(/\D/g, '');
          const err = card.querySelector('#chat-clabe-err');
          if (!banco || clabe.length !== 18) {
            err.textContent = 'Selecciona tu banco e ingresa una CLABE válida de 18 dígitos.';
            err.hidden = false;
            return;
          }
          answers.banco = banco;
          answers.clabe = clabe;
          advanceProg(12);
          done();
        };
      }
    );
  };

  // Step 3: Personalized recap + high-limit amount slider
  const showOfferSlider = () => {
    const page = document.createElement('div');
    page.innerHTML = '<div class="qtop"></div>';
    swapPage(page);

    const fimMap = {
      dividas: 'liquidar tus deudas',
      medica: 'atender tu emergencia médica',
      reforma: 'remodelar tu casa',
      negocio: 'impulsar tu negocio',
      outro: 'cumplir tu objetivo',
    };

    const maxSimulador = 40000;
    const defVal = Math.min(maxSimulador, Math.max(8000, montoInicial));
    const buroTxt = answers.buro === 'Con atrasos'
      ? 'incluso con tus pendientes actuales en Buró de Crédito'
      : 'aprovechando tu buen historial en Buró de Crédito';

    const msgs = [
      `¡Listo${primerNombre ? `, ${primerNombre}` : ''}! Respira un segundo conmigo... 💚`,
      `Leí **cada respuesta** que me diste con mucha atención: buscas **${fimMap[answers.finalidade] || 'tu objetivo'}**${answers.ocupacao ? ` como **${answers.ocupacao}**` : ''}${answers.renda ? ` con ingreso de **${answers.renda}**` : ''}, y cuidando que tu mensualidad quede cómoda.`,
      `Por tu perfil estás **PRE-APROBADO(A)** ${buroTxt}. Puedes simular desde **$2,000 hasta $40,000 MXN** para que evaluemos cuánto te podemos liberar hoy 👇`,
    ];

    typeMessages(page, msgs, () => {
      const card = document.createElement('div');
      card.className = 'chat-card';
      card.innerHTML = `
        <div class="vc-amount" id="chat-amt-val">${formatMXN(defVal)} MXN</div>
        <input type="range" class="vc-range" id="chat-amt-range" min="2000" max="${maxSimulador}" step="500" value="${defVal}" />
        <div class="vc-limits"><span>$2,000 MXN</span><span>$40,000 MXN</span></div>
        <button type="button" class="cta-btn" id="chat-analyze-btn">Solicitar y analizar este monto →</button>
      `;
      page.appendChild(card);
      page.scrollTop = page.scrollHeight;

      const range = card.querySelector('#chat-amt-range');
      const valEl = card.querySelector('#chat-amt-val');
      range.oninput = () => {
        valEl.textContent = `${formatMXN(Number(range.value))} MXN`;
      };
      card.querySelector('#chat-analyze-btn').onclick = () => {
        advanceProg(12);
        runBuroAnalysis(Number(range.value));
      };
    });
  };

  // Calculo realista del monto liberado segun respuestas, ingresos y Buro (escala mas alto con mejor perfil)
  const calcLiberado = (pedido) => {
    let teto = 22800;
    if (answers.renda && answers.renda.includes('Más')) teto = 28500;
    else if (answers.renda && answers.renda.includes('12,001')) teto = 24800;
    else if (answers.renda && answers.renda.includes('Hasta')) teto = 14500;

    const base = Math.min(pedido, teto);
    let conf = 0.72;
    if (answers.buro === 'Con atrasos') conf -= 0.18;
    else conf += 0.12;
    if (answers.finalidade === 'negocio' && answers.negstatus === 'sim') conf += 0.06;
    if (answers.finalidade === 'reforma' && answers.imovel === 'proprio') conf += 0.05;
    if (answers.finalidade === 'dividas' && answers.pagaminimo === 'nao') conf -= 0.08;
    if (answers.ocupacao && (answers.ocupacao.includes('IMSS') || answers.ocupacao.includes('público'))) conf += 0.05;
    if (answers.renda && answers.renda.includes('Más')) conf += 0.08;
    if (answers.renda && answers.renda.includes('Hasta')) conf -= 0.10;
    conf = Math.max(0.45, Math.min(0.90, conf));

    const tail = 150 + ((Math.floor(pedido / 500) * 137) % 690);
    let lib = Math.floor((base * conf) / 1000) * 1000 + tail;
    lib = Math.min(lib, pedido - 400 > 2500 ? pedido - 400 : pedido, teto);
    return Math.max(2500, lib);
  };

  // Step 4: Analyzing screen -> Installments
  const runBuroAnalysis = (pedido) => {
    const page = document.createElement('div');
    page.innerHTML = '<div class="analyzing"><div class="spin"></div><div class="at">Analizando tu límite...</div><div class="as" id="anSub">Consultando tu perfil en Buró de Crédito</div></div>';
    swapPage(page);

    const subs = [
      'Consultando tu perfil en Buró de Crédito',
      'Simulación segura — no afecta tu score',
      'Verificando cuenta CLABE para SPEI',
      'Calculando el monto seguro para ti',
    ];
    let idx = 0;
    const iv = setInterval(() => {
      idx++;
      const sub = page.querySelector('#anSub');
      if (sub && subs[idx]) sub.textContent = subs[idx];
    }, 1600);

    setTimeout(() => {
      clearInterval(iv);
      const aprovado = calcLiberado(pedido);
      advanceProg(12);
      showInstallments(pedido, aprovado);
    }, 6400);
  };

  const showInstallments = (pedido, aprovado) => {
    const page = document.createElement('div');
    page.innerHTML = '<div class="qtop"></div>';
    swapPage(page);

    const esParcial = aprovado < pedido * 0.95;
    const buroMotivo = answers.buro === 'Con atrasos'
      ? 'por tus pendientes actuales en Buró de Crédito y tus respuestas'
      : 'de acuerdo con tus respuestas de ingresos y capacidad de pago';

    const msgs = esParcial
      ? [
          `¡Listo${primerNombre ? `, ${primerNombre}` : ''}! Ya consulté tu **Buró de Crédito** y revisé tus respuestas con el banco.`,
          `Me habías pedido **${formatMXN(pedido)} MXN**, pero no podemos liberar el monto máximo: ${buroMotivo}, lo que sí logré aprobarte **con seguridad hoy** es **${formatMXN(aprovado)} MXN** vía **SPEI** ✅`,
          `No te preocupes 💚 En cuanto liquides puntual este primer préstamo, tu límite sube automáticamente para montos más altos.`,
          'Elige en **cuántos meses** te queda más cómodo pagar (tasa mínima del **0.85% mensual** 👇):',
        ]
      : [
          `¡Excelente noticia${primerNombre ? `, ${primerNombre}` : ''}! Validé tu **Buró de Crédito** y logré aprobarte **${formatMXN(aprovado)} MXN** para depositar hoy vía **SPEI** en **${answers.banco}** ✅`,
          'Elige en **cuántos meses** te queda más cómodo pagar (tasa mínima del **0.85% mensual** 👇):',
        ];

    typeMessages(page, msgs, () => {
      const grid = document.createElement('div');
      grid.className = 'pgrid';
      const rate = 0.0085; // 0.85% tasa mensual mínima
      [6, 12, 18, 24, 36, 48].forEach((n) => {
        const f = Math.pow(1 + rate, n);
        const monthly = (aprovado * rate * f) / (f - 1);
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `pcard ${n === 24 ? 'pop' : ''}`;
        b.innerHTML = `
          ${n === 24 ? '<span class="pc-badge">Más elegido</span>' : ''}
          <div class="pc-n">${n} meses</div>
          <div class="pc-val">${formatMXN2(monthly)} <span>/mes</span></div>
          <div class="pc-total">Total: ${formatMXN(Math.round(monthly * n))}</div>
        `;
        b.onclick = () => {
          advanceProg(12);
          showSignaturePad(aprovado, n, monthly);
        };
        grid.appendChild(b);
      });
      page.appendChild(grid);
      page.scrollTop = page.scrollHeight;
    });
  };

  // Step 5: Digital Signature + Contract
  const showSignaturePad = (valor, meses, monthly) => {
    const page = document.createElement('div');
    page.innerHTML = '<div class="qtop"></div>';
    swapPage(page);

    typeMessages(
      page,
      ['¡Último paso! Firma tu **contrato digital** en el recuadro de abajo para programar tu transferencia **SPEI**:'],
      () => {
        const card = document.createElement('div');
        card.className = 'chat-card';
        card.innerHTML = `
          <div style="font-weight:800;color:#0b1f3a;font-size:14px;">Firma digital del titular</div>
          <div class="sign-pad">
            <canvas id="sig-canvas"></canvas>
            <button type="button" class="sign-clear" id="sig-clear">Limpar</button>
          </div>
          <div id="sig-err" class="chat-err" hidden>Dibuja tu firma dentro del recuadro para continuar.</div>
          <button type="button" class="cta-btn" id="sig-btn">Firmar y generar contrato</button>
        `;
        page.appendChild(card);
        page.scrollTop = page.scrollHeight;

        const canvas = card.querySelector('#sig-canvas');
        const ctx = canvas.getContext('2d');
        let drawing = false;
        let hasInk = false;
        let last = null;

        const fit = () => {
          const r = canvas.getBoundingClientRect();
          canvas.width = r.width;
          canvas.height = r.height;
          ctx.lineWidth = 2.5;
          ctx.lineCap = 'round';
          ctx.strokeStyle = '#0b1f3a';
        };
        setTimeout(fit, 50);

        const pos = (e) => {
          const r = canvas.getBoundingClientRect();
          return { x: e.clientX - r.left, y: e.clientY - r.top };
        };

        canvas.addEventListener('pointerdown', (e) => {
          drawing = true;
          last = pos(e);
          canvas.setPointerCapture(e.pointerId);
        });
        canvas.addEventListener('pointermove', (e) => {
          if (!drawing) return;
          const p = pos(e);
          ctx.beginPath();
          ctx.moveTo(last.x, last.y);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
          last = p;
          hasInk = true;
          card.querySelector('#sig-err').hidden = true;
        });
        canvas.addEventListener('pointerup', () => (drawing = false));

        card.querySelector('#sig-clear').onclick = () => {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          hasInk = false;
        };

        card.querySelector('#sig-btn').onclick = () => {
          if (!hasInk) {
            card.querySelector('#sig-err').hidden = false;
            return;
          }
          if (progBar) progBar.style.width = '100%';
          showContract(valor, meses, monthly, canvas.toDataURL('image/png'));
        };
      }
    );
  };

  const showContract = (valor, meses, monthly, sigUrl) => {
    const page = document.createElement('div');
    page.innerHTML = '<div class="qtop"></div>';
    swapPage(page);

    typeMessages(
      page,
      [
        `¡Listo${primerNombre ? `, ${primerNombre}` : ''}! Tu contrato está generado y listo para liberar tu **SPEI** de **${formatMXN(valor)} MXN**.`,
      ],
      () => {
        const card = document.createElement('div');
        card.className = 'chat-card contract-doc';
        card.innerHTML = `
          <h3>CONTRATO DE PRÉSTAMO DIGITAL</h3>
          <div class="id-row"><span class="id-k">Folio de solicitud</span><span class="id-v">${folio}</span></div>
          <div class="id-row"><span class="id-k">Titular</span><span class="id-v">${nombre}</span></div>
          <div class="id-row"><span class="id-k">CURP</span><span class="id-v">${curp || 'Verificada'}</span></div>
          <div class="id-row"><span class="id-k">Monto aprobado</span><span class="id-v">${formatMXN(valor)} MXN</span></div>
          <div class="id-row"><span class="id-k">Plan</span><span class="id-v">${meses} meses de ${formatMXN2(monthly)}</span></div>
          <div class="id-row"><span class="id-k">Depósito SPEI</span><span class="id-v">${answers.banco} • ••••${answers.clabe.slice(-4)}</span></div>
          <div class="contract-terms">
            SúperPeso México S.A.P.I. de C.V. realizará la transferencia vía SPEI a la CLABE indicada. Sin penalización por pagos anticipados.
          </div>
          <div class="sig-preview"><img src="${sigUrl}" alt="Firma digital" /></div>
          <div class="stamp"><span>FIRMADO DIGITALMENTE</span></div>
          <button type="button" class="cta-btn" id="final-confirm-btn">Confirmar y finalizar solicitud</button>
        `;
        page.appendChild(card);
        page.scrollTop = page.scrollHeight;

        card.querySelector('#final-confirm-btn').onclick = () => {
          const btn = card.querySelector('#final-confirm-btn');
          btn.disabled = true;
          btn.innerHTML = '<span class="btn-mini-spin"></span> Confirmando contrato digital...';

          const procPage = document.createElement('div');
          procPage.innerHTML = '<div class="analyzing"><div class="spin"></div><div class="at">Registrando tu contrato...</div><div class="as">Validando firma digital y preparando liberación SPEI</div></div>';
          setTimeout(() => swapPage(procPage), 280);

          const nextParams = new URLSearchParams({
            monto: String(valor),
            meses: String(meses),
            mensualidad: String(monthly.toFixed(2)),
            nombre,
            curp,
            folio,
            banco: answers.banco,
            clabe: answers.clabe,
          });
          setTimeout(() => {
            window.location.href = `verificacion.html?${nextParams.toString()}`;
          }, 2300);
        };
      }
    );
  };

  // Start flow
  setTimeout(() => {
    confirmarIdentidade(() => {
      const runAfterBranch = () => {
        askSequence([Q_parcela], () => {
          pedirClabeSpei(showOfferSlider);
        });
      };

      if (answers.finalidade) {
        const fimLabels = {
          dividas: 'liquidar tus deudas',
          medica: 'atender una emergencia médica',
          reforma: 'remodelar tu casa',
          negocio: 'invertir en tu negocio',
          outro: 'tu objetivo personal',
        };
        const page = document.createElement('div');
        page.innerHTML = `<div class="qtop"></div><div class="opts"><button type="button" class="opt" id="start-branch-btn"><span class="lbl">Sí, empecemos</span><span class="ar"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M9 18l6-6-6-6"/></svg></span></button></div>`;
        swapPage(page);
        typeMessages(
          page,
          [
            `Vi que necesitas el préstamo para **${fimLabels[answers.finalidade]}**.`,
            'Te haré 2 o 3 preguntas rápidas para conseguirte la **mejor tasa y plazo**.',
          ],
          () => {
            page.querySelector('.opts').classList.add('show');
          }
        );
        page.querySelector('#start-branch-btn').onclick = () => {
          askSequence(BRANCH[answers.finalidade] || BRANCH.outro, runAfterBranch);
        };
      } else {
        askQuestion(Q_finalidade, () => {
          askSequence(BRANCH[answers.finalidade] || BRANCH.outro, runAfterBranch);
        });
      }
    });
  }, 300);
})();
