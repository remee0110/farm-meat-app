# Spec 001 — Farm Meat App: Demo Skeleton

**Project:** farm-meat-app · **Lane:** B (Pilot approval — demo for Tyler & Chris, Dec 23, 2026)
**Status:** Queued

## 1. OBJECTIVE
Build the clickable demo skeleton of the farmer meat app: a single-page site where a buyer can see a farm's available cuts with prices and send a pickup request. No backend, no accounts, no real payments — this is the Dec 23 demo shell that proves the concept and the layout.

## 2. TECH STACK & TARGET FOLDER
- Plain HTML + CSS + vanilla JavaScript. No build step, no frameworks, no external dependencies (must work offline by opening the file).
- Target files in the repo root:
  - `index.html`
  - `styles.css`
  - `app.js`

## 3. REQUIREMENTS CHECKLIST (done-when)
1. Header shows a farm name placeholder ("Sunny Creek Farm — Demo") and a one-line tagline about buying meat directly from local farmers.
2. A product list renders from a JavaScript data array (not hard-coded HTML) with at least 8 sample cuts. Each item shows: cut name, price per lb, typical weight, and availability (In Stock / Low / Sold Out).
3. Sold Out items are visually distinct and cannot be added to the request.
4. Buyer can add in-stock items to a simple request list and see the list update on the page, with an estimated total based on typical weight × price per lb, clearly labeled "estimate."
5. A pickup request form: name, phone, preferred pickup day, notes. On submit it shows a confirmation message on the page (no data leaves the browser) summarizing the request.
6. A short "How it works" section (3 steps: browse, request, pick up) and a footer noting this is a demo.
7. Page is readable on a phone screen (responsive, single column on narrow screens) and uses no external images or fonts.

## 4. TESTING & VERIFICATION
- Open `index.html` in VS Code and preview in a browser (or open the file directly).
- Confirm: the list renders from the data array; adding items updates the request list and estimate; Sold Out items can't be added; submitting the form shows the confirmation summary.
- BT verifies each checklist item against the committed code before reporting done.

## 5. SPECIALIST HANDOFF PROMPT
"Read tasks/001-app-skeleton.md in this repo and build it according to spec. Commit the three files to the repo root and note in your final message which checklist items you completed."
