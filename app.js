"use strict";

/* Sample product data. In a real version this would come from the farm;
   for the demo it lives here so the list renders from data, not hard-coded HTML.
   availability: "in" = In Stock, "low" = Low stock, "out" = Sold Out. */
const PRODUCTS = [
  { id: "ribeye",        name: "Ribeye Steak",        pricePerLb: 18.50, typicalWeightLb: 1.0,  availability: "in",  byWeight: true, packed: "Dec 21" },
  { id: "ground-beef",   name: "Ground Beef (80/20)", pricePerLb: 7.25,  typicalWeightLb: 1.0,  availability: "in",  byWeight: true, packed: "Dec 21" },
  { id: "pork-chops",    name: "Pork Chops",          pricePerLb: 6.75,  typicalWeightLb: 1.5,  availability: "in",  byWeight: true, packed: "Dec 20" },
  { id: "whole-chicken", name: "Whole Chicken",       pricePerLb: 4.50,  typicalWeightLb: 4.0,  availability: "in",  byWeight: true, packed: "Dec 22" },
  { id: "brisket",       name: "Beef Brisket",        pricePerLb: 9.99,  typicalWeightLb: 5.0,  availability: "low", byWeight: true, stockLeft: 3 },
  { id: "lamb-leg",      name: "Leg of Lamb",         pricePerLb: 12.00, typicalWeightLb: 3.5,  availability: "low", byWeight: true, stockLeft: 2 },
  { id: "bacon",         name: "Smoked Bacon",        pricePerLb: 11.50, typicalWeightLb: 1.0,  availability: "in",  byWeight: true, packed: "Dec 21" },
  { id: "sausage-links", name: "Country Sausage Links", pricePerLb: 6.25, typicalWeightLb: 1.0, availability: "in",  byWeight: true },
  { id: "filet",         name: "Filet Mignon",        pricePerLb: 24.00, typicalWeightLb: 0.75, availability: "out", byWeight: true },
  { id: "short-ribs",    name: "Beef Short Ribs",     pricePerLb: 10.75, typicalWeightLb: 2.0,  availability: "out", byWeight: true }
];

const AVAILABILITY_LABEL = { in: "In Stock", low: "Low stock", out: "Sold Out" };
const AVAILABILITY_CLASS = { in: "in-stock", low: "low", out: "sold-out" };

/* Sample bundle boxes. Contents are built from PRODUCTS cuts (packs of the
   cut's typical weight); the flat price is roughly the separate-buying
   estimate minus a small bundle discount (5–10%). */
const BUNDLES = [
  {
    id: "bundle-family-favorites",
    name: "Family Favorites Box",
    audience: "For a family stocking the freezer with weeknight staples.",
    price: 67.00,
    contents: [
      { productId: "ground-beef", packs: 4 },
      { productId: "pork-chops", packs: 2 },
      { productId: "sausage-links", packs: 2 },
      { productId: "bacon", packs: 1 }
    ]
  },
  {
    id: "bundle-weekend-grill",
    name: "Weekend Grill Box",
    audience: "For a weekend cookout — steaks, burgers, bacon, and sausage.",
    price: 80.00,
    contents: [
      { productId: "ribeye", packs: 2 },
      { productId: "ground-beef", packs: 2 },
      { productId: "bacon", packs: 2 },
      { productId: "sausage-links", packs: 2 }
    ]
  }
];

/* Sample bulk share. Buyers reserve with a deposit; only the deposit goes
   on the request list — the balance is paid at pickup. */
const BULK_SHARES = [
  {
    id: "share-quarter-beef",
    name: "Quarter Beef Share",
    takeHomeWeightLb: 85,
    breakdown: [
      { label: "Ground beef", approxWeightLb: 35 },
      { label: "Steaks (ribeye, sirloin, and more)", approxWeightLb: 20 },
      { label: "Roasts (chuck, rump, and pot roasts)", approxWeightLb: 20 },
      { label: "Short ribs, stew meat, and other cuts", approxWeightLb: 10 }
    ],
    freezerCuFt: 4,
    price: 749.00,
    deposit: 200.00
  }
];

/* Request list state: item id (product, bundle, or share) -> quantity */
const requestList = new Map();

function money(n) {
  return "$" + n.toFixed(2);
}

/* Initials for the photo placeholder slot, e.g. "Ribeye Steak" -> "RS".
   Short words like "of" are skipped, so "Leg of Lamb" -> "LL". */
function productInitials(name) {
  return name
    .replace(/[()0-9/]/g, "")
    .split(/\s+/)
    .filter(function (w) { return w.length > 2; })
    .slice(0, 2)
    .map(function (w) { return w[0]; })
    .join("")
    .toUpperCase();
}

function lineEstimate(product, qty) {
  /* Round each line to whole cents first, so the displayed total is always
     the exact sum of the displayed lines (no 1-cent rounding drift). */
  return Math.round(product.pricePerLb * product.typicalWeightLb * qty * 100) / 100;
}

function productById(id) {
  return PRODUCTS.find(function (p) { return p.id === id; });
}

function bundleTotalWeightLb(bundle) {
  return bundle.contents.reduce(function (sum, part) {
    const product = productById(part.productId);
    return sum + (product ? product.typicalWeightLb * part.packs : 0);
  }, 0);
}

/* What the bundle's contents would cost bought cut by cut. */
function bundleSeparateEstimate(bundle) {
  const total = bundle.contents.reduce(function (sum, part) {
    const product = productById(part.productId);
    return sum + (product ? lineEstimate(product, part.packs) : 0);
  }, 0);
  return Math.round(total * 100) / 100;
}

/* The request list mixes three kinds of lines: by-weight products, flat-price
   bundles, and a bulk-share deposit. This lookup normalizes them. */
function findCatalogItem(id) {
  const product = productById(id);
  if (product) return { kind: "product", id: id, product: product };
  const bundle = BUNDLES.find(function (b) { return b.id === id; });
  if (bundle) return { kind: "bundle", id: id, bundle: bundle };
  const share = BULK_SHARES.find(function (s) { return s.id === id; });
  if (share) return { kind: "share", id: id, share: share };
  return null;
}

function itemDisplayName(item) {
  if (item.kind === "product") return item.product.name;
  if (item.kind === "bundle") return item.bundle.name;
  return item.share.name + " — deposit";
}

function itemMaxQty(item) {
  if (item.kind === "product") return item.product.stockLeft;
  if (item.kind === "share") return 1;
  return undefined;
}

/* A line's amount: products estimate by weight, bundles are flat, and a
   bulk share contributes only its deposit — never the full share price. */
function itemLineEstimate(item, qty) {
  if (item.kind === "product") return lineEstimate(item.product, qty);
  if (item.kind === "bundle") return Math.round(item.bundle.price * qty * 100) / 100;
  return Math.round(item.share.deposit * qty * 100) / 100;
}

function itemDetailText(item, qty, line) {
  if (item.kind === "product") {
    return "× " + qty + " · ~" + item.product.typicalWeightLb + " lb each · " +
      money(item.product.pricePerLb) + "/lb · est. " + money(line);
  }
  if (item.kind === "bundle") {
    return "× " + qty + " · ~" + bundleTotalWeightLb(item.bundle) + " lb per box · flat " +
      money(item.bundle.price) + " · est. " + money(line);
  }
  return "× " + qty + " · deposit toward the " + money(item.share.price) +
    " share — balance due at pickup · " + money(line);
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

    if (product.availability === "low" && product.stockLeft) {
      const left = document.createElement("div");
      left.className = "stock-left";
      left.textContent = "Only " + product.stockLeft + " left (sample)";
      card.appendChild(left);
    }

    const button = document.createElement("button");
    button.type = "button";
    button.className = "add-btn";
    button.setAttribute("data-add-id", product.id);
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

function renderBundles() {
  const container = document.getElementById("bundle-list");
  if (!container) return;
  container.innerHTML = "";

  BUNDLES.forEach(function (bundle) {
    const card = document.createElement("article");
    card.className = "bundle-card";

    /* Photo slot: a real bundle photo replaces this placeholder later. */
    const photo = document.createElement("div");
    photo.className = "product-photo";
    const initials = document.createElement("span");
    initials.className = "initials";
    initials.textContent = productInitials(bundle.name);
    photo.appendChild(initials);
    const photoLabel = document.createElement("span");
    photoLabel.className = "photo-label";
    photoLabel.textContent = "[Photo: " + bundle.name + "]";
    photo.appendChild(photoLabel);
    card.appendChild(photo);

    const title = document.createElement("h3");
    title.textContent = bundle.name;
    card.appendChild(title);

    const tag = document.createElement("span");
    tag.className = "sample-tag";
    tag.textContent = "sample";
    card.appendChild(tag);

    const contents = document.createElement("ul");
    contents.className = "bundle-contents";
    bundle.contents.forEach(function (part) {
      const product = productById(part.productId);
      if (!product) return;
      const li = document.createElement("li");
      const weight = product.typicalWeightLb * part.packs;
      li.textContent = product.name + " — ~" + weight + " lb" +
        (part.packs > 1 ? " (" + part.packs + " packs)" : "");
      contents.appendChild(li);
    });
    card.appendChild(contents);

    const totalWeight = document.createElement("div");
    totalWeight.className = "weight";
    totalWeight.textContent = "About " + bundleTotalWeightLb(bundle) + " lb total";
    card.appendChild(totalWeight);

    const audience = document.createElement("div");
    audience.className = "weight";
    audience.textContent = bundle.audience;
    card.appendChild(audience);

    const price = document.createElement("div");
    price.className = "price";
    price.textContent = money(bundle.price) + " flat price";
    card.appendChild(price);

    const separate = bundleSeparateEstimate(bundle);
    const savings = document.createElement("div");
    savings.className = "bundle-savings";
    savings.textContent = "Buying separately ~" + money(separate) +
      " — save ~" + money(Math.round((separate - bundle.price) * 100) / 100);
    card.appendChild(savings);

    const button = document.createElement("button");
    button.type = "button";
    button.className = "add-btn";
    button.setAttribute("data-add-id", bundle.id);
    button.textContent = "Add to request";
    button.addEventListener("click", function () {
      addToRequest(bundle.id);
    });
    card.appendChild(button);

    container.appendChild(card);
  });
}

function renderBulkShares() {
  const container = document.getElementById("share-list");
  if (!container) return;
  container.innerHTML = "";

  BULK_SHARES.forEach(function (share) {
    const card = document.createElement("article");
    card.className = "share-card";

    const title = document.createElement("h3");
    title.textContent = share.name;
    card.appendChild(title);

    const tag = document.createElement("span");
    tag.className = "sample-tag";
    tag.textContent = "sample";
    card.appendChild(tag);

    const intro = document.createElement("p");
    intro.className = "share-intro";
    intro.textContent = "About " + share.takeHomeWeightLb +
      " lb of take-home beef — a quarter of a beef, cut and wrapped for your freezer.";
    card.appendChild(intro);

    const breakdown = document.createElement("ul");
    breakdown.className = "share-breakdown";
    share.breakdown.forEach(function (part) {
      const li = document.createElement("li");
      li.textContent = part.label + " — ~" + part.approxWeightLb + " lb";
      breakdown.appendChild(li);
    });
    card.appendChild(breakdown);

    const balance = Math.round((share.price - share.deposit) * 100) / 100;
    const facts = document.createElement("ul");
    facts.className = "share-facts";
    [
      "Freezer space needed: about " + share.freezerCuFt + " cu. ft.",
      "Total sample price: " + money(share.price),
      "Deposit to reserve: " + money(share.deposit) +
        " — the rest (" + money(balance) + ") is due at pickup"
    ].forEach(function (text) {
      const li = document.createElement("li");
      li.textContent = text;
      facts.appendChild(li);
    });
    card.appendChild(facts);

    const steps = document.createElement("ol");
    steps.className = "steps";
    [
      ["Reserve", "Add the deposit to your request list and send the pickup request below."],
      ["Farm confirms timing", "The farm calls to confirm when your share will be ready."],
      ["Pick up & pay the balance", "Pay the remaining " + money(balance) + " at pickup and take your beef home."]
    ].forEach(function (step) {
      const li = document.createElement("li");
      const strong = document.createElement("strong");
      strong.textContent = step[0];
      li.appendChild(strong);
      const span = document.createElement("span");
      span.textContent = step[1];
      li.appendChild(span);
      steps.appendChild(li);
    });
    card.appendChild(steps);

    const button = document.createElement("button");
    button.type = "button";
    button.className = "add-btn";
    button.setAttribute("data-add-id", share.id);
    button.textContent = "Reserve with deposit";
    button.addEventListener("click", function () {
      addToRequest(share.id);
    });
    card.appendChild(button);

    container.appendChild(card);
  });
}

/* Keep every "Add" button showing how many of that item are on the list,
   so a tap gives visible feedback right where the buyer is looking. */
function syncAddButtons() {
  document.querySelectorAll("[data-add-id]").forEach(function (button) {
    const item = findCatalogItem(button.getAttribute("data-add-id"));
    if (!item) return;
    if (item.kind === "product" && item.product.availability === "out") return;
    const qty = requestList.get(item.id) || 0;
    const max = itemMaxQty(item);
    if (item.kind === "share") {
      button.textContent = qty > 0 ? "Deposit added ✓" : "Reserve with deposit";
    } else if (max && qty >= max) {
      button.textContent = "That's all that's left (" + qty + ")";
    } else {
      button.textContent = qty > 0 ? "Added ✓ (" + qty + ")" : "Add to request";
    }
  });
}

function addToRequest(id) {
  const item = findCatalogItem(id);
  if (!item) return;
  if (item.kind === "product" && item.product.availability === "out") return;
  const next = (requestList.get(id) || 0) + 1;
  const max = itemMaxQty(item);
  if (max && next > max) return;
  requestList.set(id, next);
  renderRequestList();
}

function changeQty(id, delta) {
  const item = findCatalogItem(id);
  const next = (requestList.get(id) || 0) + delta;
  const max = item ? itemMaxQty(item) : undefined;
  if (max && next > max) return;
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
  let count = 0;

  requestList.forEach(function (qty, id) {
    const item = findCatalogItem(id);
    if (!item) return;
    const line = itemLineEstimate(item, qty);
    total += line;
    count += qty;

    const li = document.createElement("li");

    const name = document.createElement("span");
    name.className = "item-name";
    name.textContent = itemDisplayName(item);
    li.appendChild(name);

    const detail = document.createElement("span");
    detail.className = "item-line";
    detail.textContent = itemDetailText(item, qty, line);
    li.appendChild(detail);

    const controls = document.createElement("span");
    controls.className = "qty-controls";

    const minus = document.createElement("button");
    minus.type = "button";
    minus.textContent = "−";
    minus.setAttribute("aria-label", "Remove one " + itemDisplayName(item));
    minus.addEventListener("click", function () { changeQty(id, -1); });
    controls.appendChild(minus);

    const qtyLabel = document.createElement("span");
    qtyLabel.textContent = qty;
    controls.appendChild(qtyLabel);

    const plus = document.createElement("button");
    plus.type = "button";
    plus.textContent = "+";
    plus.setAttribute("aria-label", "Add one " + itemDisplayName(item));
    plus.addEventListener("click", function () { changeQty(id, 1); });
    controls.appendChild(plus);

    li.appendChild(controls);
    listEl.appendChild(li);
  });

  const hasItems = requestList.size > 0;
  emptyEl.hidden = hasItems;
  totalEl.hidden = !hasItems;
  totalValueEl.textContent = money(total);

  /* Sticky bar: always-visible shortcut to the list once anything is added. */
  const bar = document.getElementById("request-bar");
  const barBtn = document.getElementById("request-bar-btn");
  if (bar && barBtn) {
    bar.hidden = !hasItems;
    if (hasItems) {
      barBtn.textContent = "View request (" + count + ") · ~" + money(total);
    }
  }

  syncAddButtons();
}

function handleSubmit(event) {
  event.preventDefault();

  const form = event.target;
  const name = form.elements["name"].value.trim();
  const phone = form.elements["phone"].value.trim();
  const pickupSelect = form.elements["pickupDay"];
  const pickupDay = pickupSelect.value;
  const pickupLabel = pickupSelect.selectedIndex >= 0
    ? pickupSelect.options[pickupSelect.selectedIndex].textContent
    : pickupDay;
  const notes = form.elements["notes"].value.trim();

  const confirmation = document.getElementById("confirmation");
  confirmation.innerHTML = "";

  /* Actually check the form: name, phone, and a pickup day are required.
     If something is missing, say what — don't fake a success message. */
  const missing = [];
  if (!name) missing.push("your name");
  if (!phone) missing.push("a phone number");
  if (!pickupDay) missing.push("a pickup day");

  if (missing.length > 0) {
    confirmation.className = "confirmation missing";
    const heading = document.createElement("h3");
    heading.textContent = "Almost there — one more thing";
    confirmation.appendChild(heading);
    const prompt = document.createElement("p");
    prompt.textContent = "Please add " + missing.join(", ") + ", then send again.";
    confirmation.appendChild(prompt);
    confirmation.hidden = false;
    confirmation.scrollIntoView({ behavior: "smooth", block: "nearest" });
    return;
  }

  confirmation.className = "confirmation";

  const heading = document.createElement("h3");
  heading.textContent = "Request received — thank you, " + name + "!";
  confirmation.appendChild(heading);

  const summary = document.createElement("p");
  summary.textContent =
    "Pickup day: " + pickupLabel +
    " · Phone: " + phone +
    ". The farm will confirm by phone before your pickup day. (Demo only — nothing was actually sent.)";
  confirmation.appendChild(summary);

  if (requestList.size > 0) {
    const listIntro = document.createElement("p");
    listIntro.textContent = "Your request:";
    confirmation.appendChild(listIntro);

    const ul = document.createElement("ul");
    let total = 0;
    requestList.forEach(function (qty, id) {
      const item = findCatalogItem(id);
      if (!item) return;
      total += itemLineEstimate(item, qty);
      const li = document.createElement("li");
      li.textContent = itemDisplayName(item) + " × " + qty;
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

  /* Preview: show the buyer what the farmer would actually receive,
     so the point of the app lands in the demo. */
  const preview = document.createElement("div");
  preview.className = "farmer-preview";
  const previewTitle = document.createElement("p");
  previewTitle.className = "farmer-preview-title";
  previewTitle.textContent = "What the farmer receives (preview):";
  preview.appendChild(previewTitle);
  const previewBody = document.createElement("p");
  previewBody.className = "farmer-preview-body";
  let itemText = "no items";
  let previewTotal = 0;
  if (requestList.size > 0) {
    const bits = [];
    requestList.forEach(function (qty, id) {
      const item = findCatalogItem(id);
      if (!item) return;
      previewTotal += itemLineEstimate(item, qty);
      bits.push(itemDisplayName(item) + " × " + qty);
    });
    itemText = bits.join(", ");
  }
  previewBody.textContent =
    "“New pickup request — " + name + ", " + phone + ". " +
    "Pickup: " + pickupLabel + ". Items: " + itemText +
    (requestList.size > 0 ? ". Est. total ~" + money(previewTotal) : "") +
    (notes ? ". Notes: " + notes : "") + "”";
  preview.appendChild(previewBody);
  confirmation.appendChild(preview);

  confirmation.hidden = false;
  confirmation.scrollIntoView({ behavior: "smooth", block: "nearest" });

  /* Clear the form and list so the same request can't be sent twice. */
  form.reset();
  requestList.clear();
  renderRequestList();
}

/* If a "missing fields" message is showing, clear it as soon as the buyer
   starts fixing the form — it should never linger over a corrected form. */
function clearStaleMissingMessage() {
  const confirmation = document.getElementById("confirmation");
  if (confirmation && confirmation.classList.contains("missing")) {
    confirmation.hidden = true;
    confirmation.innerHTML = "";
    confirmation.className = "confirmation";
  }
}

document.addEventListener("DOMContentLoaded", function () {
  renderProducts();
  renderBundles();
  renderBulkShares();
  renderRequestList();
  const pickupForm = document.getElementById("pickup-form");
  pickupForm.addEventListener("submit", handleSubmit);
  pickupForm.addEventListener("input", clearStaleMissingMessage);
  pickupForm.addEventListener("change", clearStaleMissingMessage);
  pickupForm.addEventListener("keyup", clearStaleMissingMessage);
  pickupForm.addEventListener("focusin", clearStaleMissingMessage);
  document.getElementById("request-bar-btn").addEventListener("click", function () {
    document.getElementById("request-section").scrollIntoView({ behavior: "smooth" });
  });
});
