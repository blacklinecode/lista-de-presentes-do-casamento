export default function handler(req, res) {
  // Configuração CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método não permitido. Use POST.' });
  }

  try {
    const { valor } = req.body;

    if (!valor || valor < 100) {
      return res.status(400).json({ 
        error: 'Valor mínimo para PIX é R$ 100,00' 
      });
    }

    // ============================================
    // CONFIGURAÇÕES DO PIX (SUBSTITUA PELOS SEUS DADOS)
    // ============================================
    const chavePix = "+5581974010644"; // Sua chave PIX
    const nome = "RAKELL E EMERSON";
    const cidade = "JABOATAO";

    // Gera o código BR Code
    const brCode = gerarBRCode(chavePix, valor, nome, cidade);

    return res.status(200).json({
      success: true,
      brCode: brCode,
      valor: valor
    });

  } catch (error) {
    console.error('Erro ao gerar PIX:', error);
    return res.status(500).json({ 
      error: 'Erro interno ao gerar PIX.' 
    });
  }
}

function gerarBRCode(chave, valor, nome, cidade) {
  const limpar = (t) => t
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9 ]/g, "")
    .trim()
    .slice(0, 25);

  const formatar = (id, v) => {
    const tamanho = v.length.toString().padStart(2, '0');
    return id + tamanho + v;
  };

  const conta = 
    formatar('00', 'BR.GOV.BCB.PIX') +
    formatar('01', chave);

  const base = 
    formatar('00', '01') +
    formatar('26', conta) +
    formatar('52', '0000') +
    formatar('53', '986') +
    formatar('54', valor.toFixed(2)) +
    formatar('58', 'BR') +
    formatar('59', limpar(nome)) +
    formatar('60', limpar(cidade)) +
    formatar('62', formatar('05', '***')) +
    '6304';

  let crc = 0xFFFF;
  for (let i = 0; i < base.length; i++) {
    crc ^= (base.charCodeAt(i) << 8);
    for (let j = 0; j < 8; j++) {
      crc = (crc & 0x8000) ? (crc << 1) ^ 0x1021 : (crc << 1);
      crc &= 0xFFFF;
    }
  }

  return base + crc.toString(16).toUpperCase().padStart(4, '0');
}