import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getDatabase, ref, onValue, update, get } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-database.js";

const firebaseConfig = {
  apiKey: "COLE_SUA_API_KEY",
  authDomain: "COLE_SEU_AUTH_DOMAIN",
  projectId: "COLE_SEU_PROJECT_ID",
  storageBucket: "COLE_SEU_STORAGE_BUCKET",
  messagingSenderId: "COLE_SEU_MESSAGING_SENDER_ID",
  appId: "COLE_SEU_APP_ID",
  databaseURL: "COLE_SUA_DATABASE_URL"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

let dadosPresentes = {};
let itemParaReservar = null;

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

  function renderizarPresentes(dados) {
    listaContainer.innerHTML = "";

    if (!dados) {
      listaContainer.innerHTML = "<p>Nenhum presente cadastrado ainda.</p>";
      return;
    }

    let listaArray = Object.keys(dados).map(id => ({ id, ...dados[id] }));

    listaArray.sort((a, b) => {
      if (selectOrdenar.value === "za") {
        return b.nome.localeCompare(a.nome);
      }
      return a.nome.localeCompare(b.nome);
    });

    listaArray.forEach(item => {
      const disponivel = item.status === "disponivel" || item.status === "disponível";

      const card = document.createElement("div");
      card.className = "card";

      card.innerHTML = `
        <img src="${item.foto}" alt="${item.nome}">
        <h3>${item.nome}</h3>

        ${
          disponivel
            ? `<button class="btn-presentear" data-id="${item.id}">Reservar presente</button>`
            : `<button class="btn-esgotado" disabled>Já reservado</button>`
        }
      `;

      listaContainer.appendChild(card);
    });

    document.querySelectorAll(".btn-presentear[data-id]").forEach(btn => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.id;
        itemParaReservar = listaArray.find(item => item.id === id);

        document.getElementById("modal-subtitulo").innerText =
          `Você escolheu: ${itemParaReservar.nome}`;

        modal.style.display = "flex";
      });
    });
  }

  onValue(ref(db, "presentes"), snap => {
    dadosPresentes = snap.val();
    renderizarPresentes(dadosPresentes);
  });

  selectOrdenar.addEventListener("change", () => {
    renderizarPresentes(dadosPresentes);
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

    confetti({
      particleCount: 150,
      spread: 80,
      origin: { y: 0.6 }
    });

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

  btnGerarPix.addEventListener("click", async () => {
    const valor = parseFloat(inputValorPix.value);

    if (!valor || valor < 100) {
      avisoPix.style.display = "block";
      return;
    }

    avisoPix.style.display = "none";

    const resposta = await fetch("/api/gerar-pix", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ valor })
    });

    const data = await resposta.json();

    if (!data.brCode) {
      alert("Erro ao gerar PIX.");
      return;
    }

    areaQr.innerHTML = `
      <div class="pix-result">
        <p><strong>Valor:</strong> R$ ${valor.toFixed(2)}</p>

        <img 
          src="https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(data.brCode)}"
          alt="QR Code PIX"
        >

        <button id="btn-copy-pix" class="btn-primario">
          Copiar código PIX
        </button>
      </div>
    `;

    document.getElementById("btn-copy-pix").addEventListener("click", () => {
      navigator.clipboard.writeText(data.brCode);
      document.getElementById("btn-copy-pix").innerText = "Código copiado!";
    });

    areaQr.style.display = "block";
    btnGerarPix.style.display = "none";
  });

  window.addEventListener("click", e => {
    if (e.target === modal) modal.style.display = "none";
    if (e.target === modalPix) modalPix.style.display = "none";
  });
});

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
  fetch("/api/notificar-reserva", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      nome,
      produto
    })
  }).catch(err => console.error(err));
}