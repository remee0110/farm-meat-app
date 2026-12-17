"use strict";

/* Sample product data. In a real version this would come from the farm;
   for the demo it lives here so the list renders from data, not hard-coded HTML.
   availability: "in" = In Stock, "low" = Low, "out" = Sold Out. */
const PRODUCTS = [
  { id: "ribeye",        name: "Ribeye Steak",        pricePerLb: 18.50, typicalWeightLb: 1.0,  availability: "in",  byWeight: true, packed: "Dec 15" },
  { id: "ground-beef",   name: "Ground Beef (80/20)", pricePerLb: 7.25,  typicalWeightLb: 1.0,  availability: "in",  byWeight: true, packed: "Dec 15" },
  { id: "pork-chops",    name: "Pork Chops",          pricePerLb: 6.75,  typicalWeightLb: 1.5,  availability: "in",  byWeight: true, packed: "Dec 14" },
  { id: "whole-chicken", name: "Whole Chicken",       pricePerLb: 4.50,  typicalWeightLb: 4.0,  availability: "in",  byWeight: true, packed: "Dec 16" },
  { id: "brisket",       name: "Beef Brisket",        pricePerLb: 9.99,  typicalWeightLb: 5.0,  availability: "low", byWeight: true },
  { id: "lamb-leg",      name: "Leg of Lamb",         pricePerLb: 12.00, typicalWeightLb: 3.5,  availability: "low", byWeight: true },
  { id: "bacon",         name: "Smoked Bacon",        pricePerLb: 11.50, typicalWeightLb: 1.0,  availability: "in",  byWeight: true, packed: "Dec 12" },
  { id: "sausage-links", name: "Country Sausage Links", pricePerLb: 6.25, typicalWeightLb: 1.0, availability: "in",  byWeight: true },
  { id: "filet",         name: "Filet Mignon",        pricePerLb: 24.00, typicalWeightLb: 0.75, availability: "out", byWeight: true },
  { id: "short-ribs",    name: "Beef Short Ribs",     pricePerLb: 10.75, typicalWeightLb: 2.0,  availability: "out", byWeight: true }
];

const AVAILABILITY_LABEL = { in: "In Stock", low: "Low", out: "Sold Out" };
const AVAILABILITY_CLASS = { in: "in-stock", low: "low", out: "sold-out" };

/* Request list state: product id -> quantity */
const requestList = new Map();

function money(n) {
  return "$" + n.toFixed(2);
}

/* Initials for the photo placeholder slot, e.g. "Ribeye Steak" -> "RS". */
function productInitials(name) {
  return name
    .replace(/[()0-9/]/g, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(function (w) { return w[0]; })
    .join("")
    .toUpperCase();
}

function lineEstimate(product, qty) {
  return product.pricePerLb * product.typicalWeightLb * qty;
}

function renderProducts() {
  const container = document.getElementById("product-list");
  container.innerHTML = "";

  PRODUCTS.forEach(function (product) {
    const card = document.createElement("article");
    card.className = "product-card" + (product.availability === "out" ? " sold-out" : "");

    /* Photo slot: a real product photo replaces this placeholder later. */
    const photo = document.createElement("div");
    photo.className = "product-photo";
    const initials = document.createElement("span");
    initials.className = "initials";
    initials.textContent = productInitials(product.name);
    photo.appendChild(initials);
    const photoLabel = document.createElement("span");
    photoLabel.className = "photo-label";
    photoLabel.textContent = "[Photo: " + product.name + "]";
    photo.appendChild(photoLabel);
    card.appendChild(photo);

    const title = document.createElement("h3");
    title.textContent = product.name;
    card.appendChild(title);

    const badge = document.createElement("span");
    badge.className = "badge " + AVAILABILITY_CLASS[product.availability];
    badge.textContent = AVAILABILITY_LABEL[product.availability];
    card.appendChild(badge);

    const price = document.createElement("div");
    price.className = "price";
    price.textContent = money(product.pricePerLb) + " / lb";
    card.appendChild(price);

    const weight = document.createElement("div");
    weight.className = "weight";
    weight.textContent = "Typical weight: " + product.typicalWeightLb + " lb";
    card.appendChild(weight);

    if (product.packed) {
      const freshness = document.createElement("div");
      freshness.className = "freshness";
      freshness.textContent = "Packed " + product.packed;
      card.appendChild(freshness);
    }

    if (product.byWeight) {
      const byWeightNote = document.createElement("div");
      byWeightNote.className = "by-weight-note";
      byWeightNote.textContent = "Sold by weight — final price confirmed at pickup.";
      card.appendChild(byWeightNote);
    }

    const pickupLine = document.createElement("div");
    pickupLine.className = "pickup-line";
    pickupLine.textContent = "Pickup: Sat 9 AM–1 PM at the farm stand · order by Thu 6 PM (sample)";
    card.appendChild(pickupLine);

    const button = document.createElement("button");
    button.type = "button";
    button.className = "add-btn";
    if (product.availability === "out") {
      button.textContent = "Sold out";
      button.disabled = true;
    } else {
      button.textContent = "Add to request";
      button.addEventListener("click", function () {
        addToRequest(product.id);
      });
    }
    card.appendChild(button);

    container.appendChild(card);
  });
}

function addToRequest(id) {
  const product = PRODUCTS.find(function (p) { return p.id === id; });
  if (!product || product.availability === "out") return;
  requestList.set(id, (requestList.get(id) || 0) + 1);
  renderRequestList();
}

function changeQty(id, delta) {
  const next = (requestList.get(id) || 0) + delta;
  if (next <= 0) {
    requestList.delete(id);
  } else {
    requestList.set(id, next);
  }
  renderRequestList();
}

function renderRequestList() {
  const listEl = document.getElementById("request-list");
  const emptyEl = document.getElementById("request-empty");
  const totalEl = document.getElementById("request-total");
  const totalValueEl = document.getElementById("request-total-value");

  listEl.innerHTML = "";
  let total = 0;

  requestList.forEach(function (qty, id) {
    const product = PRODUCTS.find(function (p) { return p.id === id; });
    const line = lineEstimate(product, qty);
    total += line;

    const li = document.createElement("li");

    const name = document.createElement("span");
    name.className = "item-name";
    name.textContent = product.name;
    li.appendChild(name);

    const detail = document.createElement("span");
    detail.className = "item-line";
    detail.textContent =
      "× " + qty + " · ~" + product.typicalWeightLb + " lb each · " +
      money(product.pricePerLb) + "/lb · est. " + money(line);
    li.appendChild(detail);

    const controls = document.createElement("span");
    controls.className = "qty-controls";

    const minus = document.createElement("button");
    minus.type = "button";
    minus.textContent = "−";
    minus.setAttribute("aria-label", "Remove one " + product.name);
    minus.addEventListener("click", function () { changeQty(id, -1); });
    controls.appendChild(minus);

    const qtyLabel = document.createElement("span");
    qtyLabel.textContent = qty;
    controls.appendChild(qtyLabel);

    const plus = document.createElement("button");
    plus.type = "button";
    plus.textContent = "+";
    plus.setAttribute("aria-label", "Add one " + product.name);
    plus.addEventListener("click", function () { changeQty(id, 1); });
    controls.appendChild(plus);

    li.appendChild(controls);
    listEl.appendChild(li);
  });

  const hasItems = requestList.size > 0;
  emptyEl.hidden = hasItems;
  totalEl.hidden = !hasItems;
  totalValueEl.textContent = money(total);
}

function handleSubmit(event) {
  event.preventDefault();

  const form = event.target;
  const name = form.elements["name"].value.trim();
  const phone = form.elements["phone"].value.trim();
  const pickupDay = form.elements["pickupDay"].value;
  const notes = form.elements["notes"].value.trim();

  const confirmation = document.getElementById("confirmation");
  confirmation.innerHTML = "";

  const heading = document.createElement("h3");
  heading.textContent = "Request received — thank you, " + (name || "friend") + "!";
  confirmation.appendChild(heading);

  const summary = document.createElement("p");
  summary.textContent =
    "Pickup day: " + (pickupDay || "not chosen") +
    " · Phone: " + (phone || "not given") +
    ". The farm will confirm by phone before your pickup day. (Demo only — nothing was actually sent.)";
  confirmation.appendChild(summary);

  if (requestList.size > 0) {
    const listIntro = document.createElement("p");
    listIntro.textContent = "Your request:";
    confirmation.appendChild(listIntro);

    const ul = document.createElement("ul");
    let total = 0;
    requestList.forEach(function (qty, id) {
      const product = PRODUCTS.find(function (p) { return p.id === id; });
      total += lineEstimate(product, qty);
      const li = document.createElement("li");
      li.textContent = product.name + " × " + qty;
      ul.appendChild(li);
    });
    confirmation.appendChild(ul);

    const totalLine = document.createElement("p");
    totalLine.textContent = "Estimated total: " + money(total) + " (estimate — final total depends on actual cut weights; pay at pickup).";
    confirmation.appendChild(totalLine);
  } else {
    const noItems = document.createElement("p");
    noItems.textContent = "No items were on your request list — the farm will call to ask what you'd like.";
    confirmation.appendChild(noItems);
  }

  if (notes) {
    const notesLine = document.createElement("p");
    notesLine.textContent = "Notes: " + notes;
    confirmation.appendChild(notesLine);
  }

  confirmation.hidden = false;
  confirmation.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

document.addEventListener("DOMContentLoaded", function () {
  renderProducts();
  renderRequestList();
  document.getElementById("pickup-form").addEventListener("submit", handleSubmit);
});
