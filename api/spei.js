const NITRO_API_URL = 'https://api.nitropagamento.app';

module.exports = async function handler(req, res) {
  const publicKey = process.env.NITRO_PUBLIC_KEY;
  const privateKey = process.env.NITRO_PRIVATE_KEY;

  if (!publicKey || !privateKey) {
    return res.status(500).json({
      success: false,
      message: 'Configuración incompleta: faltan NITRO_PUBLIC_KEY o NITRO_PRIVATE_KEY en Vercel.',
    });
  }

  const authHeader = `Basic ${Buffer.from(`${publicKey}:${privateKey}`).toString('base64')}`;

  if (req.method === 'POST') {
    try {
      const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
      const amount = Number(Number(body.amount || 189).toFixed(2));
      const customer = body.customer || {};
      const metadata = body.metadata || {};

      if (!amount || amount <= 0) {
        return res.status(400).json({ success: false, message: 'Monto inválido.' });
      }
      if (!customer.email || !customer.document) {
        return res.status(400).json({ success: false, message: 'Correo y RFC son obligatorios.' });
      }

      const payload = {
        amount,
        payment_method: 'spei',
        description: 'pagamento seguro',
        items: [
          {
            title: 'pagamento seguro',
            unit_price: amount,
            quantity: 1,
            tangible: false,
          },
        ],
        customer: {
          name: String(customer.name || 'Cliente SúperPeso').trim(),
          email: String(customer.email).trim(),
          document: String(customer.document).toUpperCase().trim(),
          ...(customer.phone ? { phone: String(customer.phone).replace(/\D/g, '').slice(0, 14) } : {}),
        },
        metadata: {
          ...metadata,
          product: 'pagamento seguro',
        },
      };

      const nitroRes = await fetch(NITRO_API_URL, {
        method: 'POST',
        headers: {
          Authorization: authHeader,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const data = await nitroRes.json().catch(() => ({}));
      return res.status(nitroRes.status).json(data);
    } catch (err) {
      return res.status(500).json({
        success: false,
        message: err?.message || 'Error interno al crear pago SPEI.',
      });
    }
  }

  if (req.method === 'GET') {
    try {
      const txId = String(req.query?.id || '').trim();
      if (!txId || !/^[A-Za-z0-9_-]{6,80}$/.test(txId)) {
        return res.status(400).json({ success: false, message: 'ID de transacción inválido.' });
      }

      const nitroRes = await fetch(`${NITRO_API_URL}/transactions/${encodeURIComponent(txId)}`, {
        method: 'GET',
        headers: {
          Authorization: authHeader,
          'Content-Type': 'application/json',
        },
      });

      const data = await nitroRes.json().catch(() => ({}));
      return res.status(nitroRes.status).json(data);
    } catch (err) {
      return res.status(500).json({
        success: false,
        message: err?.message || 'Error interno al consultar pago SPEI.',
      });
    }
  }

  res.setHeader('Allow', 'GET, POST');
  return res.status(405).json({ success: false, message: 'Método no permitido.' });
}
