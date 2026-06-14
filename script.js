(function () {
  const STORAGE_KEY = "clothing-inventory-v1";
  const LOW_STOCK = 3;
  const SIZE_ORDER = ["XS", "S", "M", "L", "XL"];

  const $ = (id) => document.getElementById(id);
  const form = $("item-form");
  const nameEl = $("name");
  const sizeEl = $("size");
  const colorEl = $("color");
  const qtyEl = $("quantity");
  const filterSizeEl = $("filter-size");
  const filterColorEl = $("filter-color");
  const tbody = $("items-tbody");
  const cards = $("cards");
  const empty = $("empty");
  const tableWrap = $("table-wrap");
  const restockCard = $("restock");
  const restockList = $("restock-list");
  const toastEl = $("toast");

  let items = [];
  let fSize = "all";
  let fColor = "all";

  const uid = () =>
    (crypto.randomUUID && crypto.randomUUID()) ||
    Date.now().toString(36) + Math.random().toString(36).slice(2);

  const sampleItems = () => [
    { id: uid(), name: "Camiseta básica", size: "M", color: "Blanco", quantity: 12 },
    { id: uid(), name: "Camiseta básica", size: "L", color: "Negro", quantity: 2 },
    { id: uid(), name: "Jeans rectos", size: "S", color: "Azul", quantity: 5 },
    { id: uid(), name: "Sudadera capucha", size: "XL", color: "Gris", quantity: 1 },
    { id: uid(), name: "Camisa Oxford", size: "M", color: "Azul claro", quantity: 7 },
    { id: uid(), name: "Vestido midi", size: "XS", color: "Rojo", quantity: 0 },
  ];

  const load = () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) { items = JSON.parse(raw); return; }
    } catch (_) {}
    items = sampleItems();
    save();
  };

  const save = () => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(items)); } catch (_) {}
  };

  const toast = (msg, type = "success") => {
    toastEl.textContent = msg;
    toastEl.className = `toast show ${type}`;
    setTimeout(() => { toastEl.className = "toast"; }, 2200);
  };

  const escapeHtml = (s) => String(s).replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));

  const renderColorFilter = () => {
    const colors = Array.from(new Set(items.map(i => i.color))).sort((a, b) => a.localeCompare(b));
    const current = fColor;
    filterColorEl.innerHTML =
      '<option value="all">Todos</option>' +
      colors.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join("");
    filterColorEl.value = current === "all" || colors.includes(current) ? current : "all";
    fColor = filterColorEl.value;
  };

  const render = () => {
    renderColorFilter();

    // Restock summary uses ALL items (not filtered)
    const lowAll = items.filter(i => i.quantity < LOW_STOCK)
      .sort((a, b) => a.quantity - b.quantity);
    if (lowAll.length === 0) {
      restockCard.classList.add("hidden");
      restockList.innerHTML = "";
    } else {
      restockCard.classList.remove("hidden");
      restockList.innerHTML = lowAll.map(i =>
        `<li>${escapeHtml(i.name)} · Talla ${escapeHtml(i.size)} · ${escapeHtml(i.color)} — <strong>${i.quantity} ${i.quantity === 1 ? "unidad" : "unidades"}</strong></li>`
      ).join("");
    }

    const list = items.filter(i =>
      (fSize === "all" || i.size === fSize) &&
      (fColor === "all" || i.color === fColor)
    ).sort((a, b) => {
      const s = SIZE_ORDER.indexOf(a.size) - SIZE_ORDER.indexOf(b.size);
      if (s !== 0) return s;
      return a.name.localeCompare(b.name);
    });

    if (list.length === 0) {
      empty.classList.remove("hidden");
      tableWrap.classList.add("hidden");
      cards.classList.add("hidden");
      tbody.innerHTML = "";
      cards.innerHTML = "";
      return;
    }
    empty.classList.add("hidden");
    tableWrap.classList.remove("hidden");
    cards.classList.remove("hidden");

    tbody.innerHTML = list.map(i => {
      const low = i.quantity < LOW_STOCK;
      return `<tr class="${low ? "low" : ""}">
        <td><strong>${escapeHtml(i.name)}</strong></td>
        <td><span class="tag size">${escapeHtml(i.size)}</span></td>
        <td>${escapeHtml(i.color)}</td>
        <td class="right">
          <span class="qty-cell">
            <button class="btn btn-qty" data-dec="${i.id}" aria-label="Restar">−</button>
            <strong>${i.quantity}</strong>
            <button class="btn btn-qty" data-inc="${i.id}" aria-label="Sumar">+</button>
          </span>
        </td>
        <td><span class="tag ${low ? "low" : "ok"}">${low ? "Stock bajo" : "OK"}</span></td>
        <td class="right"><button class="btn btn-icon" data-del="${i.id}" aria-label="Eliminar">🗑️</button></td>
      </tr>`;
    }).join("");

    cards.innerHTML = list.map(i => {
      const low = i.quantity < LOW_STOCK;
      return `<div class="item-card ${low ? "low" : ""}">
        <div class="row">
          <h3>${escapeHtml(i.name)}</h3>
          <button class="btn btn-icon" data-del="${i.id}" aria-label="Eliminar">🗑️</button>
        </div>
        <div class="tags">
          <span class="tag size">${escapeHtml(i.size)}</span>
          <span class="tag">${escapeHtml(i.color)}</span>
          <span class="tag ${low ? "low" : "ok"}">${low ? "Stock bajo" : "OK"}</span>
        </div>
        <div class="qty">
          <button class="btn btn-qty" data-dec="${i.id}">−</button>
          <strong>${i.quantity}</strong> ${i.quantity === 1 ? "unidad" : "unidades"}
          <button class="btn btn-qty" data-inc="${i.id}">+</button>
        </div>
      </div>`;
    }).join("");
  };

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = nameEl.value.trim();
    const size = sizeEl.value;
    const color = colorEl.value.trim();
    const quantity = Math.max(0, parseInt(qtyEl.value, 10) || 0);
    if (!name || !size || !color) {
      toast("Por favor completa todos los campos", "error");
      return;
    }
    items.push({ id: uid(), name, size, color, quantity });
    save(); render();
    form.reset();
    sizeEl.value = "M";
    qtyEl.value = "1";
    toast("Prenda añadida");
  });

  filterSizeEl.addEventListener("change", () => { fSize = filterSizeEl.value; render(); });
  filterColorEl.addEventListener("change", () => { fColor = filterColorEl.value; render(); });

  document.addEventListener("click", (e) => {
    const del = e.target.closest("[data-del]");
    const inc = e.target.closest("[data-inc]");
    const dec = e.target.closest("[data-dec]");
    if (del) {
      const id = del.getAttribute("data-del");
      items = items.filter(x => x.id !== id);
      save(); render();
      toast("Prenda eliminada");
    } else if (inc) {
      const id = inc.getAttribute("data-inc");
      const it = items.find(x => x.id === id);
      if (it) { it.quantity += 1; save(); render(); }
    } else if (dec) {
      const id = dec.getAttribute("data-dec");
      const it = items.find(x => x.id === id);
      if (it && it.quantity > 0) { it.quantity -= 1; save(); render(); }
    }
  });

  load();
  render();
})();
