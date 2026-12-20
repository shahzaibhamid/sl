const form = document.getElementById('item-form');
const nameInput = document.getElementById('item-name');
const qtyInput = document.getElementById('item-qty');
const priceInput = document.getElementById('item-price');
const listEl = document.getElementById('shopping-list');
const emptyStateEl = document.getElementById('empty-state');
const itemCountEl = document.getElementById('item-count');
const grandTotalEl = document.getElementById('grand-total');
const clearAllBtn = document.getElementById('clear-all-btn');
const budgetInput = document.getElementById('budget-input');
const remainingBudgetEl = document.getElementById('remaining-budget');
const menuBtn = document.getElementById('menu-btn');
const closeMenuBtn = document.getElementById('close-menu-btn');
const sideMenu = document.getElementById('side-menu');
const menuBackdrop = document.getElementById('menu-backdrop');
const menuResetBtn = document.getElementById('menu-reset-btn');
const menuClearBoughtBtn = document.getElementById('menu-clear-bought-btn');
const menuClearAllBtn = document.getElementById('menu-clear-all-btn');

const DEFAULT_ITEMS = [
  { name: 'Milk', quantity: 2, price: 280 },
  { name: 'Eggs', quantity: 1, price: 450 },
  { name: 'Bread', quantity: 1, price: 180 },
];

let items = [];

// Load saved items from the server and redraw the page
async function loadItems() {
  const response = await fetch('/api/items');
  if (!response.ok) return;
  items = await response.json();
  render();
}

// Format a number as a "Rs 1,500" currency string
function formatPKR(amount) {
  const formatted = Number(amount).toLocaleString('en-US', {
    maximumFractionDigits: 2,
  });
  return `Rs ${formatted}`;
}

// Update the remaining budget text and over-budget style
function updateBudget(grandTotal) {
  const budget = Number(budgetInput.value) || 0;
  const remaining = budget - grandTotal;
  remainingBudgetEl.textContent = `Remaining: ${formatPKR(remaining)}`;
  remainingBudgetEl.classList.toggle('over-budget', grandTotal > budget);
}

// Redraw the item list, item count, and grand total
function render() {
  itemCountEl.textContent = String(items.length);
  clearAllBtn.disabled = items.length === 0;
  emptyStateEl.hidden = items.length > 0;

  listEl.innerHTML = '';

  let grandTotal = 0;

  for (const item of items) {
    const lineTotal = item.quantity * item.price;
    grandTotal += lineTotal;

    const li = document.createElement('li');
    li.className = item.bought ? 'item-row bought' : 'item-row';
    li.dataset.id = String(item.id);

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'item-checkbox';
    checkbox.checked = item.bought;
    checkbox.setAttribute('aria-label', `Mark ${item.name} as bought`);

    const details = document.createElement('div');
    details.className = 'item-details';

    const nameSpan = document.createElement('span');
    nameSpan.className = 'item-name';
    nameSpan.textContent = item.name;

    const metaSpan = document.createElement('span');
    metaSpan.className = 'item-meta';
    metaSpan.textContent = `${item.quantity} \u00d7 ${formatPKR(item.price)}`;

    details.append(nameSpan, metaSpan);

    const totalSpan = document.createElement('span');
    totalSpan.className = 'item-total';
    totalSpan.textContent = formatPKR(lineTotal);

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'btn-delete';
    deleteBtn.textContent = 'Delete';
    deleteBtn.setAttribute('aria-label', `Delete ${item.name}`);

    li.append(checkbox, details, totalSpan, deleteBtn);
    listEl.appendChild(li);
  }

  grandTotalEl.textContent = formatPKR(grandTotal);
  updateBudget(grandTotal);
}

// Handle adding a new item by sending POST /api/items
form.addEventListener('submit', async (event) => {
  event.preventDefault();

  const name = nameInput.value.trim();
  const quantity = Number(qtyInput.value);
  const price = Number(priceInput.value);

  if (!name) {
    nameInput.focus();
    return;
  }

  if (!Number.isFinite(quantity) || quantity < 1) {
    qtyInput.focus();
    return;
  }

  if (!Number.isFinite(price) || price < 0) {
    priceInput.focus();
    return;
  }

  const response = await fetch('/api/items', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, quantity, price }),
  });
  if (!response.ok) return;

  const newItem = await response.json();
  items.push(newItem);

  form.reset();
  qtyInput.value = '1';
  nameInput.focus();
  render();
});

// Toggle an item's bought state by sending PATCH /api/items/:id
listEl.addEventListener('change', async (event) => {
  if (!event.target.classList.contains('item-checkbox')) {
    return;
  }
  const row = event.target.closest('.item-row');
  if (!row) return;

  const id = Number(row.dataset.id);
  const response = await fetch(`/api/items/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ bought: event.target.checked }),
  });
  if (!response.ok) return;

  const updatedItem = await response.json();
  const item = items.find((entry) => entry.id === id);
  if (item) {
    item.bought = updatedItem.bought;
    render();
  }
});

// Remove an item by sending DELETE /api/items/:id
listEl.addEventListener('click', async (event) => {
  if (!event.target.classList.contains('btn-delete')) {
    return;
  }
  const row = event.target.closest('.item-row');
  if (!row) return;

  const id = Number(row.dataset.id);
  const response = await fetch(`/api/items/${id}`, { method: 'DELETE' });
  if (!response.ok) return;

  items = items.filter((entry) => entry.id !== id);
  render();
});

// Delete a list of items on the server one by one
async function deleteItemsOnServer(targetItems) {
  for (const item of targetItems) {
    await fetch(`/api/items/${item.id}`, { method: 'DELETE' });
  }
}

// Confirm and clear all items when Clear all is clicked
clearAllBtn.addEventListener('click', async () => {
  if (items.length === 0) return;
  if (window.confirm('Are you sure?')) {
    await deleteItemsOnServer(items);
    await loadItems();
  }
});

// Recalculate remaining budget when the budget input changes
budgetInput.addEventListener('input', render);

// Open the sliding menu drawer
function openMenu() {
  sideMenu.classList.add('open');
  sideMenu.setAttribute('aria-hidden', 'false');
  menuBackdrop.hidden = false;
}

// Close the sliding menu drawer
function closeMenu() {
  sideMenu.classList.remove('open');
  sideMenu.setAttribute('aria-hidden', 'true');
  menuBackdrop.hidden = true;
}

// Wire up sliding menu open and close controls
menuBtn.addEventListener('click', openMenu);
closeMenuBtn.addEventListener('click', closeMenu);
menuBackdrop.addEventListener('click', closeMenu);
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && sideMenu.classList.contains('open')) {
    closeMenu();
  }
});

// Reset the list back to the 3 sample items on the server
menuResetBtn.addEventListener('click', async () => {
  await deleteItemsOnServer(items);
  for (const sample of DEFAULT_ITEMS) {
    await fetch('/api/items', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(sample),
    });
  }
  await loadItems();
  closeMenu();
});

// Remove only bought items on the server
menuClearBoughtBtn.addEventListener('click', async () => {
  const boughtItems = items.filter((item) => item.bought);
  await deleteItemsOnServer(boughtItems);
  await loadItems();
  closeMenu();
});

// Clear all items on the server with confirmation
menuClearAllBtn.addEventListener('click', async () => {
  if (items.length === 0) {
    closeMenu();
    return;
  }
  if (window.confirm('Are you sure?')) {
    await deleteItemsOnServer(items);
    await loadItems();
  }
  closeMenu();
});

// Load items from the server when the page opens
loadItems();
