const listingsGrid = document.getElementById("listingsGrid");
const chatBubble = document.getElementById("chatBubble");
const chatPanel = document.getElementById("chatPanel");
const closeChat = document.getElementById("closeChat");
const openChatCta = document.getElementById("openChatCta");
const chatMessages = document.getElementById("chatMessages");
const chatForm = document.getElementById("chatForm");
const chatInput = document.getElementById("chatInput");

let history = []; // {role: "user"|"assistant", content: string}
let sending = false;

function fmtUSD(n) {
  return n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
}

async function loadListings() {
  try {
    const res = await fetch("/api/listings");
    const listings = await res.json();
    listingsGrid.innerHTML = listings
      .map(
        (l) => `
        <div class="card">
          <span class="tag">${l.neighborhood}</span>
          <div>${l.title}</div>
          <div class="price">${fmtUSD(l.price_usd)}</div>
          <div class="meta">${l.type} · ${l.bedrooms} hab · ${l.bathrooms} baños · ${l.area_m2} m²</div>
          <ul>${l.highlights.map((h) => `<li>${h}</li>`).join("")}</ul>
        </div>`
      )
      .join("");
  } catch (e) {
    listingsGrid.innerHTML = "<p>No se pudieron cargar las propiedades.</p>";
  }
}

function openChat() {
  chatPanel.classList.remove("hidden");
  if (history.length === 0) {
    addMessage(
      "assistant",
      "¡Hola! Soy Ana, asesora virtual de Prieto & Co. ¿Buscas comprar, arrendar, o solo estás explorando opciones?"
    );
    history.push({
      role: "assistant",
      content: "¡Hola! Soy Ana, asesora virtual de Prieto & Co. ¿Buscas comprar, arrendar, o solo estás explorando opciones?",
    });
  }
  chatInput.focus();
}

function addMessage(role, text) {
  const div = document.createElement("div");
  div.className = `msg ${role}`;
  div.textContent = text;
  chatMessages.appendChild(div);
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

chatBubble.addEventListener("click", openChat);
openChatCta.addEventListener("click", openChat);
closeChat.addEventListener("click", () => chatPanel.classList.add("hidden"));

chatForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const text = chatInput.value.trim();
  if (!text || sending) return;
  sending = true;
  chatInput.value = "";
  addMessage("user", text);
  history.push({ role: "user", content: text });

  try {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: history }),
    });
    const data = await res.json();

    if (data.error) {
      addMessage("system", data.error);
    } else {
      addMessage("assistant", data.reply);
      history.push({ role: "assistant", content: data.reply });
      if (data.leadCaptured) {
        addMessage("system", "✓ Lead registrado en el CRM interno.");
      }
    }
  } catch (err) {
    addMessage("system", "Error de conexión con el servidor.");
  } finally {
    sending = false;
  }
});

loadListings();
