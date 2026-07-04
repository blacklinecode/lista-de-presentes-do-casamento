import { initializeApp } from "https://www.gstatic.com/firebasejs/12.15.0/firebase-app.js";
import { getDatabase, ref, onValue, update, get } from "https://www.gstatic.com/firebasejs/12.15.0/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyAw-knQu1Qzr9AmgO__AEElMY7JDR0U9tM",
  authDomain: "lista-de-presente-bf7ee.firebaseapp.com",
  databaseURL: "https://lista-de-presente-bf7ee-default-rtdb.firebaseio.com",
  projectId: "lista-de-presente-bf7ee",
  storageBucket: "lista-de-presente-bf7ee.firebasestorage.app",
  messagingSenderId: "127805999593",
  appId: "1:127805999593:web:49f1044cd9ec088707a378"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

let dadosPresentes = {};
let itemParaReservar = null;
let itensPorPagina = 8;
let paginaAtual = 1;
let listaCompleta = [];

document.addEventListener("DOMContentLoaded", () => {
  const listaContainer = document.getElementById("lista-presentes");
  const modal = document.getElementById("modal-reserva");
  const modalPix = document.getElementById("modal-pix");
  const inputNome = document.getElementById("input-nome-convidado");
  const btnConfirmar = document.getElementById("id-confirmar-reserva");
  const btnCancelar = document.getElementById("btn-cancelar");
  const selectOrdenar = document.getElementById("ordenar");

  const btnAbrirPix = document.getElementById("btn-abrir-pix");
  const btnFecharPix = document.getElementById("btn-fechar-pix");
  const btnGerarPix = document.getElementById("btn-gerar-pix");
  const inputValorPix = document.getElementById("valor-pix");
  const areaQr = document.getElementById("area-qrcode");
  const avisoPix = document.getElementById("aviso-valor");

  // ============================================
  // ORDEM PERSONALIZADA DOS PRESENTES
  // ============================================
  const ordemPersonalizada = [
    "Kit 3 Tigelas de Inox com Tampa",
    "Kit 4 Potes de Vidro Herméticos",
    "Forno Elétrico Philco 66L",
    "Cafeteira 3 Corações Passione",
    "Kit 8 Peças Jogo Americano Bordado",
    "Cortina Blackout Branca 3x2,5m",
    "Aparador 1 Porta Cantinho do Café",
    "Kit 12 Peças Jogo Americano Bordado",
    "Jogo 6 Panelas Tramontina Solar Inox",
    "Faqueiro Tramontina Laguna 42 Peças Inox",
    "Tábua de Charcutaria Bambu com Kit Facas",
    "tábua de passar roupa multifuncional",
    "Forma de Bolo",
    "Sanduicheira Elétrica",
    "Jogo Panelas Tramontina Antiaderente",
    "Cafeteira Elétrica Electrolux",
    "Kit Manta Tricot Protetora para Sofá",
    "Kit Manta Tricot Bege para Sofá",
    "Kit Peseira Tricot Areia com 2 Capas",
    "Kit Peseira Tricot Azul Marinho com 2 Capas",
    "Tapete Paris Bege e Branco",
    "Cortina Trilho Suiço Duplo Forro",
    "Panela de Pressão Elétrica Electrolux",
    "Mesa de Jantar com 4 Cadeiras",
    "Bandeja Espelhada com Alça Dourada",
    "Painel Ripado TV 55\" Off White com Nicho",
    "Chuveiro Eletrônico",
    "Lustre Pendente LED Dourado Circular",
    "Kit Capa Impermeável Casal Queen com Saia Box",
    "Maleta de Ferramentas",
    "Espelho Grande com LED Lopazzi",
    "Jogo 3 Frigideiras Tramontina Antiaderente",
    "Jogo 4 Travessas Oval de Vidro",
    "Jogo 4 Travessas Refratárias 3L com Alças",
    "Kit 5 Formas Antiaderentes WELLMIX",
    "Mixer Philco",
    "Aparador Buffet Cancun Off White/Freijó",
    "Kit Tábua Charcutaria Premium com 4 Facas",
    "Kit 10 Pote Hermético De Vidro Retangular 370ml Mantimentos Marmita - Praticasa",
    "Churrasqueira Elétrica",
    "Kit 4 Travesseiros Ortobom 50x70",
    "Kit 4 Almofadas Cheias Lisas",
    "Ar Condicionado",
    "Buquê - R$ 100",
    "Dia da Noiva - R$ 150",
    "Ajude a Pagar o Condomínio - R$ 200",
    "1 ano de corte de cabelo para o noivo R$ 150,00",
    "Contribuição para o Buffet - R$ 300",
    "Deus Tocou no Coração - R$ 600",
    "Massagem Anti-Estresse (Antes da Fatura) - R$ 100",
    "Perguntar sobre filhos - R$ 300,00",
    "\"Só pra não dizer que não dei nada\" - R$ 100",
    "Lua de mel dos noivos - R$150,00"
  ];

  function renderizarPresentes(dados, resetPagina = true) {
    if (resetPagina) {
      paginaAtual = 1;
    }

    if (!dados) {
      listaContainer.innerHTML = "<p>Nenhum presente cadastrado ainda.</p>";
      return;
    }

    let listaArray = Object.keys(dados).map(id => ({ id, ...dados[id] }));

    // ============================================
    // ORDENAÇÃO PERSONALIZADA
    // ============================================
    if (selectOrdenar.value === "personalizado") {
      listaArray.sort((a, b) => {
        const idxA = ordemPersonalizada.indexOf(a.nome);
        const idxB = ordemPersonalizada.indexOf(b.nome);
        return (idxA === -1 ? 999 : idxA) - (idxB === -1 ? 999 : idxB);
      });
    } else if (selectOrdenar.value === "za") {
      listaArray.sort((a, b) => b.nome.localeCompare(a.nome));
    } else {
      listaArray.sort((a, b) => a.nome.localeCompare(b.nome));
    }

    listaCompleta = listaArray;
    exibirPagina();
  }

  function exibirPagina() {
    const listaContainer = document.getElementById("lista-presentes");
    const inicio = 0;
    const fim = paginaAtual * itensPorPagina;
    const itensParaExibir = listaCompleta.slice(inicio, fim);

    listaContainer.innerHTML = "";

    if (itensParaExibir.length === 0) {
      listaContainer.innerHTML = "<p>Nenhum presente encontrado.</p>";
      return;
    }

    itensParaExibir.forEach(item => {
      const disponivel = item.status === "disponivel" || item.status === "disponível";

      const card = document.createElement("div");
      card.className = "card";
      
      if (!disponivel) {
        card.classList.add("esgotado");
      }

      card.innerHTML = `
        <div class="card-imagem-wrapper">
          <img src="${item.foto}" alt="${item.nome}">
          ${!disponivel ? '<span class="selo-reservado">Reservado</span>' : ''}
          ${!disponivel ? '<span class="faixa-indisponivel">Indisponível</span>' : ''}
        </div>
        <h3>${item.nome}</h3>
        ${
          disponivel
            ? `<button class="btn-presentear" data-id="${item.id}">Reservar presente</button>`
            : `<button class="btn-esgotado" disabled>Já reservado</button>`
        }
      `;

      listaContainer.appendChild(card);
    });

    if (listaCompleta.length > fim) {
      const restantes = listaCompleta.length - fim;
      const btnWrapper = document.createElement("div");
      btnWrapper.className = "btn-mostrar-mais-wrapper";
      btnWrapper.innerHTML = `
        <button class="btn-mostrar-mais" id="btn-mostrar-mais">
          Mostrar mais (${restantes} restantes)
        </button>
      `;
      listaContainer.appendChild(btnWrapper);

      document.getElementById("btn-mostrar-mais").addEventListener("click", () => {
        paginaAtual++;
        exibirPagina();
      });
    }

    document.querySelectorAll(".btn-presentear[data-id]").forEach(btn => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.id;
        itemParaReservar = listaCompleta.find(item => item.id === id);

        document.getElementById("modal-subtitulo").innerText =
          `Você escolheu: ${itemParaReservar.nome}`;

        modal.style.display = "flex";
      });
    });
  }

  onValue(ref(db, "presentes"), snap => {
    dadosPresentes = snap.val();
    renderizarPresentes(dadosPresentes, true);
  });

  selectOrdenar.addEventListener("change", () => {
    renderizarPresentes(dadosPresentes, true);
  });

  btnCancelar.addEventListener("click", () => {
    modal.style.display = "none";
  });

  btnConfirmar.addEventListener("click", async () => {
    const nome = inputNome.value.trim();

    if (!nome || !itemParaReservar) {
      alert("Digite seu nome para confirmar.");
      return;
    }

    const itemRef = ref(db, `presentes/${itemParaReservar.id}`);
    const snap = await get(itemRef);
    const itemAtual = snap.val();

    if (!itemAtual || itemAtual.status === "esgotado") {
      alert("Esse presente acabou de ser reservado por outra pessoa.");
      modal.style.display = "none";
      return;
    }

    await update(itemRef, {
      status: "esgotado",
      compradoPor: nome
    });

    modal.style.display = "none";
    inputNome.value = "";

    if (typeof confetti !== "undefined") {
      confetti({
        particleCount: 150,
        spread: 80,
        origin: { y: 0.6 }
      });
    }

    exibirToastSucesso(nome);
    notificarNoivosSilenciosamente(nome, itemParaReservar.nome);
  });

  btnAbrirPix.addEventListener("click", () => {
    modalPix.style.display = "flex";
    areaQr.style.display = "none";
    areaQr.innerHTML = "";
    inputValorPix.value = "";
    avisoPix.style.display = "none";
    btnGerarPix.style.display = "block";
  });

  btnFecharPix.addEventListener("click", () => {
    modalPix.style.display = "none";
  });

  btnGerarPix.addEventListener("click", () => {
    const valor = parseFloat(inputValorPix.value);

    if (!valor || valor < 100) {
      avisoPix.style.display = "block";
      return;
    }

    avisoPix.style.display = "none";

    const chavePix = "+5581974010644";
    const nome = "RAKELL E EMERSON";
    const cidade = "JABOATAO";

    const brCode = gerarBRCode(chavePix, valor, nome, cidade);

    areaQr.innerHTML = `
      <div class="pix-result">
        <p><strong>Valor:</strong> R$ ${valor.toFixed(2)}</p>
        <img 
          src="https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(brCode)}"
          alt="QR Code PIX"
        >
        <button id="btn-copy-pix" class="btn-primario">
          Copiar código PIX
        </button>
      </div>
    `;

    document.getElementById("btn-copy-pix").addEventListener("click", () => {
      navigator.clipboard.writeText(brCode);
      document.getElementById("btn-copy-pix").innerText = "Código copiado!";
      setTimeout(() => {
        document.getElementById("btn-copy-pix").innerText = "Copiar código PIX";
      }, 3000);
    });

    areaQr.style.display = "block";
    btnGerarPix.style.display = "none";
  });

  window.addEventListener("click", e => {
    if (e.target === modal) modal.style.display = "none";
    if (e.target === modalPix) modalPix.style.display = "none";
  });
});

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

function exibirToastSucesso(nome) {
  const toast = document.createElement("div");
  toast.className = "toast-sucesso";
  toast.innerHTML = `✅ Reserva confirmada! Obrigado, ${nome}!`;

  document.body.appendChild(toast);

  setTimeout(() => toast.classList.add("mostrar"), 100);

  setTimeout(() => {
    toast.classList.remove("mostrar");
    setTimeout(() => toast.remove(), 500);
  }, 4000);
}

function notificarNoivosSilenciosamente(nome, produto) {
  const token = "7945187483";
  const chatId = "-1003461227777";
  const mensagem = `🔔 *NOVA RESERVA!* \n👤 *Convidado:* ${nome} \n🎁 *Presente:* ${produto}`;
  
  fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      chat_id: chatId,
      text: mensagem,
      parse_mode: "Markdown"
    })
  }).catch(err => console.error("Erro ao notificar Telegram:", err));
}