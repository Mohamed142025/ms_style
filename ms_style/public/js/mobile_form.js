// Document forms on phones (up to 767px) as an app screen: a hero with a back arrow, the
// document's title and status, the doctype, the menu and the workflow actions; the
// connections as a grid of cards; a sticky bar at the bottom with the primary action; and
// child tables as a list of cards whose rows open as a sheet. Frappe's own form stays as
// it is: the hero's buttons press Frappe's buttons, the sticky bar presses the page's
// primary action, and the row sheet is Frappe's own row editor restyled.
import { getDocGlyph } from "./brand_icons";
import { isPhone, setClass, PhoneObserver, plainText } from "./phone";
import { decorateFiles, decorateFilesSoon } from "./mobile_files";

function t(message, args) {
  return typeof window.__ === "function" ? window.__(message, args, "ms_style") : message;
}

function pageHead(frm) {
  return frm.page?.wrapper?.[0]?.querySelector(".page-head");
}

// The page head is hidden on phones, so a button's own classes say whether it is shown.
function shown(element) {
  if (!element) return false;
  if (element.classList.contains("hide") || element.classList.contains("hidden")) return false;
  if (element.style.display === "none") return false;
  const group = element.closest(".actions-btn-group, .standard-actions, .page-actions");
  return !(group && (group.classList.contains("hide") || group.style.display === "none"));
}

// Hero ------------------------------------------------------------------------------------
function heroFor(frm) {
  const wrapper = frm.page?.wrapper?.[0];
  if (!wrapper) return null;
  let hero = wrapper.querySelector(":scope > .ms-form-hero");
  if (hero) return hero;
  hero = document.createElement("header");
  hero.className = "ms-form-hero";
  hero.innerHTML = `
    <div class="ms-form-hero-row">
      <button type="button" class="ms-hero-btn" data-act="back" aria-label="${__("Back")}"><svg class="icon icon-sm"><use href="#icon-arrow-left"></use></svg></button>
      <div class="ms-form-hero-text">
        <h1 class="ms-form-hero-title"></h1>
        <div class="ms-form-hero-meta"><span class="ms-form-hero-status"></span><span class="ms-form-hero-doctype"></span></div>
      </div>
      <div class="ms-form-hero-tools">
        <button type="button" class="ms-hero-btn" data-act="sidebar" aria-label="${__("Toggle Sidebar")}" hidden><svg class="icon icon-sm"><use href="#icon-info"></use></svg></button>
        <button type="button" class="ms-hero-btn" data-act="actions" aria-label="${__("Actions")}" hidden><svg class="icon icon-sm"><use href="#icon-select"></use></svg></button>
        <button type="button" class="ms-hero-btn" data-act="menu" aria-label="${__("Menu")}"><svg class="icon icon-sm"><use href="#icon-dot-horizontal"></use></svg></button>
      </div>
    </div>`;
  hero.addEventListener("click", (event) => {
    const button = event.target.closest("[data-act]");
    if (!button) return;
    const head = pageHead(frm);
    if (button.dataset.act === "back") (window.history.length > 1 ? window.history.back() : frappe.set_route("List", frm.doctype));
    else if (button.dataset.act === "menu") openActionSheet(frm, head?.querySelector(".menu-btn-group .dropdown-menu"), __("Menu"));
    else if (button.dataset.act === "sidebar") frm.toolbar?.setup_sidebar_toggle?.(frm.sidebar.sidebar.parent());
    else if (button.dataset.act === "actions") openActionSheet(frm, head?.querySelector(".actions-btn-group .dropdown-menu"), __("Actions"));
  });
  wrapper.insertBefore(hero, wrapper.firstChild);
  return hero;
}

function renderHero(frm) {
  const hero = heroFor(frm);
  if (!hero) return;
  const head = pageHead(frm);
  const title = (frm.meta.title_field && plainText(frm.doc[frm.meta.title_field])) || frm.docname;
  hero.querySelector(".ms-form-hero-title").textContent = frm.is_new() ? __("New {0}", [__(frm.meta.name)]) : title;
  // The pill's text, else its title; Bootstrap's tooltip keeps the previous document's
  // title in data-original-title, so that comes last.
  const pillText = (el) => (el.textContent.trim() || el.getAttribute("title") || el.getAttribute("data-original-title") || "").trim();
  // Only a pill Frappe shows for this document: the page head is shared by every document
  // of the doctype, and a hidden pill can still hold the previous document's status.
  const indicator = [...(head?.querySelectorAll(".indicator-pill") || [])].find((el) => pillText(el) && shown(el) && !el.closest(".hide, .hidden"));
  const status = hero.querySelector(".ms-form-hero-status");
  if (frm.is_new() && !indicator) {
    status.textContent = __("Not Saved");
    status.className = "ms-form-hero-status orange";
    status.hidden = false;
  } else if (indicator) {
    status.textContent = pillText(indicator);
    status.className = `ms-form-hero-status ${[...indicator.classList].find((c) => ["red", "orange", "green", "blue", "gray", "grey", "yellow", "purple", "cyan", "pink", "darkgrey"].includes(c)) || "gray"}`;
    status.hidden = false;
  } else status.hidden = true;
  hero.querySelector(".ms-form-hero-doctype").textContent = __(frm.meta.name);
  const actions = head?.querySelector(".actions-btn-group");
  hero.querySelector('[data-act="actions"]').hidden = !shown(actions);
  // The document sidebar (assign, attach, tags, share), as a sheet (mobile_form.scss).
  hero.querySelector('[data-act="sidebar"]').hidden = !(frm.sidebar?.sidebar && !frm.page.hide_sidebar && frappe.boot.desk_settings?.form_sidebar && !frm.is_new());
  // The tabs sit under the hero; their list is moved up once.
  const tabs = frm.page?.wrapper?.[0]?.querySelector(".form-tabs-list");
  if (tabs && !hero.contains(tabs) && tabs.querySelectorAll(".nav-item").length > 1) {
    hero.appendChild(tabs);
    tabs.addEventListener("click", (event) => {
      const link = event.target.closest(".nav-link");
      if (link) window.setTimeout(() => link.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" }), 30);
    });
  }
}

// A dropdown of the page head, as a sheet of large rows; a row presses the original item.
export function openActionSheet(frm, menu, title) {
  if (!menu || document.querySelector(".ms-action-sheet")) return;
  // Bootstrap menus hold <li> items, or bare .dropdown-item links (Frappe's button groups).
  const lis = [...menu.querySelectorAll("li")];
  const items = (lis.length ? lis : [...menu.querySelectorAll(":scope > .dropdown-item, :scope > a, :scope > .dropdown-divider")]).filter((li) => !li.classList.contains("hide") && li.style.display !== "none");
  const rows = items.map((li, index) => {
    if (li.classList.contains("dropdown-divider")) return `<div class="ms-action-divider"></div>`;
    const link = li.matches("a, button") ? li : li.querySelector("a, button");
    if (!link) return "";
    const label = (link.querySelector(".menu-item-label")?.textContent || link.textContent).replace(/\s+/g, " ").trim();
    if (!label) return "";
    return `<button type="button" class="ms-action-row" data-index="${index}"><span>${frappe.utils.escape_html(label)}</span></button>`;
  }).join("");
  const overlay = document.createElement("div");
  overlay.className = "ms-action-sheet";
  overlay.innerHTML = `<div class="ms-sheet" role="dialog" aria-modal="true"><div class="ms-sheet-handle"></div><div class="ms-sheet-head"><h2>${title}</h2><button type="button" class="ms-sheet-close" aria-label="${__("Close")}"><svg class="icon icon-sm"><use href="#icon-close"></use></svg></button></div><div class="ms-sheet-body ms-action-list">${rows}</div></div>`;
  document.body.appendChild(overlay);
  document.body.classList.add("ms-sheet-open");
  const close = () => { overlay.remove(); document.body.classList.remove("ms-sheet-open"); };
  overlay.addEventListener("click", (event) => {
    if (event.target === overlay || event.target.closest(".ms-sheet-close")) return close();
    const row = event.target.closest(".ms-action-row");
    if (!row) return;
    close();
    const item = items[+row.dataset.index];
    (item?.matches("a, button") ? item : item?.querySelector("a, button"))?.click();
  });
}

// Sticky primary action --------------------------------------------------------------------
function renderActionBar(frm) {
  const wrapper = frm.page?.wrapper?.[0];
  const head = pageHead(frm);
  if (!wrapper || !head) return;
  let bar = wrapper.querySelector(":scope > .ms-form-bar");
  const primary = head.querySelector(".standard-actions .primary-action");
  const visible = shown(primary) && primary.textContent.trim();
  if (!visible) { bar?.remove(); document.body.classList.remove("ms-form-bar-active"); return; }
  if (!bar) {
    bar = document.createElement("div");
    bar.className = "ms-form-bar";
    bar.innerHTML = `<button type="button" class="ms-form-bar-primary"><svg class="icon icon-sm" aria-hidden="true"><use href="#icon-check"></use></svg><span></span></button>`;
    bar.querySelector("button").addEventListener("click", () => head.querySelector(".standard-actions .primary-action")?.click());
    wrapper.appendChild(bar);
  }
  bar.querySelector("span").textContent = primary.textContent.trim();
  document.body.classList.add("ms-form-bar-active");
}

// Connections grid ---------------------------------------------------------------------------
function renderLinks(frm) {
  const links = frm.dashboard?.links_area?.[0] || frm.page?.wrapper?.[0]?.querySelector(".form-links");
  if (!links) return;
  const groups = [...links.querySelectorAll(".form-documents .col-md-4")];
  if (!groups.length) return;
  let grid = links.querySelector(":scope > .ms-links-grid");
  if (!grid) {
    grid = document.createElement("div");
    grid.className = "ms-links-grid";
    links.querySelector(".section-body")?.before(grid);
  }
  const cards = [];
  groups.forEach((group) => {
    const title = group.querySelector(".form-link-title")?.textContent.trim() || "";
    group.querySelectorAll(".document-link").forEach((link) => {
      const doctype = link.dataset.doctype;
      const label = link.querySelector(".badge-link")?.textContent.trim() || doctype;
      const count = link.querySelector(".count:not(.hidden)")?.textContent.trim() || "";
      const open = link.querySelector(".open-notification:not(.hidden)")?.textContent.trim() || "";
      const canNew = !!link.querySelector(".btn-new");
      cards.push({ doctype, label, title, count, open, canNew });
    });
  });
  grid.innerHTML = cards.map((c) => `
    <div class="ms-link-card" data-doctype="${frappe.utils.escape_html(c.doctype)}">
      <div class="ms-link-card-top"><span class="ms-card-icon"><svg class="icon icon-sm"><use href="#icon-${getDocGlyph([c.doctype], "DocType")}"></use></svg></span>${c.canNew ? `<button type="button" class="ms-link-new" aria-label="${__("New {0}", [c.label])}"><svg class="icon icon-sm"><use href="#icon-add"></use></svg></button>` : ""}</div>
      <div class="ms-link-card-group">${frappe.utils.escape_html(c.title)}</div>
      <div class="ms-link-card-name">${frappe.utils.escape_html(c.label)}${c.count ? `<span class="ms-link-count">${frappe.utils.escape_html(c.count)}</span>` : ""}${c.open ? `<span class="ms-link-open">${frappe.utils.escape_html(c.open)}</span>` : ""}</div>
    </div>`).join("");
  grid.onclick = (event) => {
    const card = event.target.closest(".ms-link-card");
    if (!card) return;
    const original = links.querySelector(`.document-link[data-doctype="${CSS.escape(card.dataset.doctype)}"]`);
    if (event.target.closest(".ms-link-new")) original?.querySelector(".btn-new")?.click();
    else original?.querySelector(".badge-link")?.click();
  };
  const hint = links.querySelector(":scope > .ms-links-hint") || Object.assign(document.createElement("div"), { className: "ms-links-hint" });
  hint.textContent = t("Tap + to create");
  grid.before(hint);
}

// Section titles ---------------------------------------------------------------------------
// Sections without a head get one from the tab or the doctype, so every card has a title.
function renderSections(frm) {
  const layout = frm.layout?.wrapper?.[0];
  if (!layout) return;
  layout.querySelectorAll(".form-section.card-section").forEach((section) => {
    if (section.querySelector(":scope > .section-head") || section.querySelector(":scope > .ms-section-title")) return;
    const controls = [...section.querySelectorAll(".frappe-control:not(.hide-control)")].filter((c) => !c.closest(".form-grid"));
    // A section that is only a child table is titled by the table itself.
    if (!controls.length || controls.every((c) => c.dataset.fieldtype === "Table")) return;
    if (!(section.dataset.fieldname || "").startsWith("__")) return;
    const pane = section.closest(".tab-pane");
    const tab = pane && frm.page.wrapper[0].querySelector(`.form-tabs .nav-link[aria-controls="${CSS.escape(pane.id)}"]`);
    const label = tab ? tab.textContent.trim().replace(/\s*\d+$/, "") : t("{0} details", [__(frm.meta.name)]);
    if (!label || label === __("Details")) { section.prepend(Object.assign(document.createElement("div"), { className: "ms-section-title", textContent: t("{0} details", [__(frm.meta.name)]) })); return; }
    const head = document.createElement("div");
    head.className = "ms-section-title";
    head.textContent = label;
    section.prepend(head);
  });
}

// Child tables ------------------------------------------------------------------------------
// Each row becomes a card: the first column (code / title), the row's name, the number
// column as a chip, and a chevron; Frappe's own row is the strip under it. Rows are drawn
// when Frappe draws them (patchGrid): a typed value redraws its own row only, once per
// frame, and a row whose card values did not change is left alone.

// What a table's cards show, worked out once per column set.
function gridInfo(grid) {
  if (grid.msInfo && grid.msInfo.source === grid.visible_columns) return grid.msInfo;
  const columns = (grid.visible_columns || []).map(([df]) => df);
  const title = columns[0]?.fieldname;
  grid.msInfo = {
    source: grid.visible_columns,
    columns,
    title,
    subtitle: columns.find((df, i) => i > 0 && ["Data", "Link", "Small Text", "Text", "Read Only"].includes(df.fieldtype))?.fieldname,
    // The quantity column (qty, stock_qty, ...), else the first number column.
    qty: columns.find((df) => /(^|_)qty$/.test(df.fieldname) && ["Float", "Int"].includes(df.fieldtype)) || columns.find((df) => ["Float", "Int", "Currency", "Percent"].includes(df.fieldtype)),
    labels: Object.fromEntries(columns.map((df) => [df.fieldname, __(df.label || df.fieldname)])),
    key: columns.map((df) => df.fieldname).join(","),
  };
  return grid.msInfo;
}

function renderRow(grid, row) {
  const rowEl = row.wrapper?.[0];
  const doc = row.doc;
  if (!rowEl || !rowEl.isConnected || !doc) return;
  const info = gridInfo(grid);
  rowEl.msRow = row;
  let card = rowEl.querySelector(":scope > .ms-grid-card");
  if (!card) {
    card = document.createElement("div");
    card.className = "ms-grid-card";
    card.addEventListener("click", () => rowEl.msRow?.toggle_view(true));
    rowEl.prepend(card);
  }
  const { title, subtitle, qty } = info;
  // The row's name: the title link's own name field (item_code -> item_name), else the
  // first text column with a value.
  const nameField = title && [title.replace(/_code$|_id$/, "") + "_name", title + "_name"].find((f) => doc[f]);
  const titleText = plainText((title && (doc[`${title}_title`] || doc[title])) || "");
  const subText = (nameField && doc[nameField]) || (subtitle && doc[subtitle]) || "";
  const unit = doc.uom || doc.stock_uom || "";
  const qtyRaw = qty ? doc[qty.fieldname] : "";
  // Formatting and markup only when what the card shows changed.
  const sig = [doc.idx, titleText, subText, qtyRaw, unit, info.key].join("\u241f");
  if (card.msSig !== sig) {
    card.msSig = sig;
    const qtyValue = qty ? frappe.format(qtyRaw, qty, { inline: true }, doc) : "";
    const qtyText = qty ? `<b>${qtyValue}</b>${unit && !String(qtyValue).includes(unit) ? ` ${frappe.utils.escape_html(unit)}` : ""}` : "";
    card.innerHTML = `
      <div class="ms-grid-card-main">
        <span class="ms-grid-card-idx">${doc.idx}</span>
        <div class="ms-grid-card-text">
          <div class="ms-grid-card-title">${frappe.utils.escape_html(String(titleText))}</div>
          ${subText && String(subText) !== String(titleText) ? `<div class="ms-grid-card-sub">${frappe.utils.escape_html(plainText(subText))}</div>` : ""}
        </div>
        ${qtyText ? `<span class="ms-grid-card-chip">${qtyText}</span>` : ""}
        <svg class="icon icon-sm ms-grid-card-chevron" aria-hidden="true"><use href="#icon-chevron-right"></use></svg>
      </div>`;
  }
  // Frappe's own row is the strip under the card: it scrolls sideways and a tap on a
  // cell edits it in place (Frappe's editable grid: links keep their queries, scripts
  // and totals run). Each cell gets its column's label, once.
  const strip = rowEl.querySelector(":scope > .data-row");
  if (strip) {
    setClass(strip, "ms-grid-strip", true);
    setClass(rowEl, "ms-has-strip", true);
    if (strip.msLabels !== info.key || strip.querySelector(":scope > .grid-static-col[data-fieldname]:not([data-label])")) {
      strip.msLabels = info.key;
      strip.querySelectorAll(":scope > .grid-static-col[data-fieldname]").forEach((col) => {
        const label = info.labels[col.dataset.fieldname] || "";
        if (col.dataset.label !== label) col.dataset.label = label;
      });
    }
    decorateFiles(strip);
  }
}

// The whole table: every drawn row, the add button, the count, the column gear.
function renderGrid(grid) {
  const wrapper = grid.wrapper?.[0];
  if (!wrapper) return;
  (grid.grid_rows || []).forEach((row) => renderRow(grid, row));
  // The "Add row" button as a dashed full-width row.
  const add = wrapper.querySelector(".grid-footer .grid-add-row");
  if (add && !add.classList.contains("ms-grid-add")) {
    add.classList.add("ms-grid-add");
    add.innerHTML = `<svg class="icon icon-sm" aria-hidden="true"><use href="#icon-add"></use></svg>${__("Add Row")}`;
  }
  const count = (grid.data || []).length;
  setClass(wrapper, "ms-grid-empty", !count);
  const label = wrapper.querySelector(".control-label") || wrapper.closest(".frappe-control")?.querySelector(".control-label");
  if (!label) return;
  setClass(label, "ms-grid-label", true);
  // Frappe's "Configure Columns" (which columns the strip shows), as a gear.
  if (grid.header_row?.configure_columns && grid.frm && !label.querySelector(".ms-grid-gear")) {
    const gear = document.createElement("button");
    gear.type = "button";
    gear.className = "ms-grid-gear";
    gear.setAttribute("aria-label", __("Configure Columns"));
    gear.innerHTML = `<svg class="icon icon-sm" aria-hidden="true"><use href="#icon-settings"></use></svg>`;
    gear.addEventListener("click", (event) => { event.preventDefault(); event.stopPropagation(); grid.header_row.configure_dialog_for_columns_selector(); });
    label.appendChild(gear);
  }
  // The row count as a chip beside the table's title.
  let countEl = label.querySelector(".ms-grid-count");
  if (!countEl) { countEl = document.createElement("span"); countEl.className = "ms-grid-count"; label.appendChild(countEl); }
  const text = count ? t("{0} rows", [count]) : t("No rows yet");
  if (countEl.textContent !== text) countEl.textContent = text;
}

function renderGrids(frm) {
  Object.values(frm.fields_dict || {}).forEach((field) => {
    if (field.df?.fieldtype === "Table" && field.grid && field.grid.wrapper) {
      patchGrid(field.grid);
      renderGrid(field.grid);
    }
  });
}

// Frappe draws tables and rows through Grid.refresh, GridRow.refresh / refresh_field and
// GridRow.toggle_view; the cards follow those calls instead of watching the page. Redraws
// are gathered and run once in the next frame (before it is painted).
const gridQueue = new Set();
const rowQueue = new Set();
let drawFrame = 0;

function queueDraw() {
  if (!drawFrame) drawFrame = window.requestAnimationFrame(flushDraw);
}

function flushDraw() {
  drawFrame = 0;
  const grids = [...gridQueue];
  gridQueue.clear();
  grids.forEach(renderGrid);
  const rows = [...rowQueue];
  rowQueue.clear();
  rows.forEach((row) => !gridQueue.has(row.grid) && renderRow(row.grid, row));
  // A deleted row closes without toggle_view; its table's redraw lands here.
  syncOpenRows();
}

function afterToggle(row) {
  const rowEl = row.wrapper?.[0];
  if (!rowEl) return;
  const open = rowEl.classList.contains("grid-row-open");
  if (open) decorateOpenRow(rowEl);
  setClass(rowEl.closest(".form-grid-container"), "ms-row-open", open);
  syncRowOverlay();
}

function patchGrid(grid) {
  if (!grid?.header_row) return;
  const Grid = Object.getPrototypeOf(grid);
  const GridRow = Object.getPrototypeOf(grid.header_row);
  if (!Grid.msPatched) {
    Grid.msPatched = true;
    const refresh = Grid.refresh;
    Grid.refresh = function (...args) {
      const out = refresh.apply(this, args);
      if (this.frm && isPhone()) { gridQueue.add(this); queueDraw(); }
      // Tables in dialogs keep Frappe's look; their files show as chips.
      else if (isPhone()) decorateFilesSoon(this.wrapper?.[0]);
      return out;
    };
  }
  if (!GridRow.msPatched) {
    GridRow.msPatched = true;
    ["refresh", "refresh_field"].forEach((method) => {
      const original = GridRow[method];
      GridRow[method] = function (...args) {
        const out = original.apply(this, args);
        if (this.doc && this.grid?.frm && isPhone()) { rowQueue.add(this); queueDraw(); }
        else if (this.doc && isPhone()) decorateFilesSoon(this.wrapper?.[0]);
        return out;
      };
    });
    const toggleView = GridRow.toggle_view;
    GridRow.toggle_view = function (...args) {
      const out = toggleView.apply(this, args);
      if (isPhone()) {
        window.requestAnimationFrame(() => afterToggle(this));
        window.setTimeout(() => afterToggle(this), 250);
      }
      return out;
    };
    // Frappe also closes a row straight through hide_form, without toggle_view: deleting
    // it (GridRow.remove, the bulk delete) and frappe.ui.form.close_grid_form. The
    // overlay and the table's open state follow those too, or the overlay stayed on
    // and the page took no taps.
    const hideForm = GridRow.hide_form;
    GridRow.hide_form = function (...args) {
      const out = hideForm.apply(this, args);
      if (isPhone()) window.requestAnimationFrame(syncOpenRows);
      return out;
    };
    const renderColumns = GridRow.render_selected_columns;
    GridRow.render_selected_columns = function (...args) {
      const out = renderColumns.apply(this, args);
      const list = isPhone() && this.fields_html_wrapper?.querySelector(".selected-fields");
      if (list) decorateColumnsDialog(list);
      return out;
    };
  }
}

// An open row: Frappe's editor, shown as a sheet with its own title, a close button, and
// Delete / Done at the bottom. A tap on the dark overlay or Escape closes it.
function closeOpenRow(rowEl) {
  rowEl?.querySelector(".grid-collapse-row")?.click();
}

function rowOverlay() {
  let overlay = document.querySelector(".ms-row-overlay");
  if (!overlay) {
    overlay = document.createElement("div");
    overlay.className = "ms-row-overlay";
    overlay.addEventListener("click", () => closeOpenRow(document.querySelector(".grid-row.grid-row-open")));
    document.body.appendChild(overlay);
  }
  return overlay;
}

// Every table's open state from the page itself (a table whose open row was deleted keeps
// no open row), then the overlay.
function syncOpenRows() {
  document.querySelectorAll(".form-grid-container.ms-row-open").forEach((container) => {
    setClass(container, "ms-row-open", !!container.querySelector(".grid-row.grid-row-open"));
  });
  syncRowOverlay();
}

function syncRowOverlay() {
  const open = isPhone() && document.querySelector(".ms-app-form .grid-row.grid-row-open");
  if (open) setClass(rowOverlay(), "is-on", true);
  else setClass(document.querySelector(".ms-row-overlay"), "is-on", false);
  setClass(document.body, "ms-row-sheet-open", !!open);
}

function decorateOpenRow(rowEl) {
  const form = rowEl.querySelector(".form-in-grid");
  if (!form || form.querySelector(":scope > .ms-row-sheet-foot")) return;
  const heading = form.querySelector(".grid-form-heading .panel-title");
  const index = heading?.querySelector(".grid-form-row-index")?.textContent || "";
  if (heading) heading.innerHTML = `<span class="ms-row-sheet-title">${t("Edit row #{0}", [index])}</span>`;
  // The heading's own click collapses the row (Frappe); the sheet keeps that for the X only.
  const toolbar = form.querySelector(".grid-form-heading .toolbar");
  if (toolbar && !toolbar.querySelector(".ms-row-close")) {
    const close = document.createElement("button");
    close.type = "button";
    close.className = "ms-row-close";
    close.setAttribute("aria-label", __("Close"));
    close.innerHTML = `<svg class="icon icon-sm"><use href="#icon-close"></use></svg>`;
    close.addEventListener("click", (event) => { event.stopPropagation(); closeOpenRow(rowEl); });
    toolbar.appendChild(close);
  }
  // Number fields get − / + beside them.
  form.querySelectorAll('.frappe-control[data-fieldtype="Float"], .frappe-control[data-fieldtype="Int"]').forEach((control) => {
    const input = control.querySelector("input.form-control");
    if (!input || input.readOnly || control.querySelector(".ms-stepper")) return;
    const wrap = document.createElement("div");
    wrap.className = "ms-stepper";
    const make = (sign) => { const b = document.createElement("button"); b.type = "button"; b.className = "ms-stepper-btn"; b.setAttribute("aria-label", sign > 0 ? "+1" : "-1"); b.textContent = sign > 0 ? "+" : "−"; b.addEventListener("click", () => { const v = (parseFloat(input.value) || 0) + sign; input.value = Math.max(0, v); input.dispatchEvent(new Event("change", { bubbles: true })); }); return b; };
    input.parentElement.insertBefore(wrap, input);
    wrap.append(make(-1), input, make(1));
  });
  const canDelete = !!form.querySelector(".grid-delete-row");
  const foot = document.createElement("div");
  foot.className = "ms-row-sheet-foot";
  foot.innerHTML = `${canDelete ? `<button type="button" class="ms-row-delete"><svg class="icon icon-sm" aria-hidden="true"><use href="#icon-delete"></use></svg>${__("Delete")}</button>` : ""}<button type="button" class="ms-row-done"><svg class="icon icon-sm" aria-hidden="true"><use href="#icon-check"></use></svg>${__("Done")}</button>`;
  foot.querySelector(".ms-row-done").addEventListener("click", () => closeOpenRow(rowEl));
  foot.querySelector(".ms-row-delete")?.addEventListener("click", () => form.querySelector(".grid-delete-row")?.click());
  form.appendChild(foot);
  // Stops Frappe's heading click (which toggles the row) from firing on the title area.
  form.querySelector(".grid-form-heading")?.addEventListener("click", (event) => { if (!event.target.closest(".ms-row-close, .row-actions")) event.stopImmediatePropagation(); }, true);
}

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && isPhone()) closeOpenRow(document.querySelector(".ms-app-form .grid-row.grid-row-open"));
});

// Wiring -------------------------------------------------------------------------------------
function decorate(frm) {
  const wrapper = frm.page?.wrapper?.[0];
  if (!wrapper) return;
  const on = isPhone();
  wrapper.classList.toggle("ms-app-form", on);
  if (!on) {
    wrapper.querySelectorAll(":scope > .ms-form-hero, :scope > .ms-form-bar").forEach((e) => e.remove());
    document.body.classList.remove("ms-form-bar-active");
    syncRowOverlay();
    return;
  }
  try { renderHero(frm); renderActionBar(frm); renderLinks(frm); renderSections(frm); renderGrids(frm); } catch (error) { console.error("ms_style mobile form", error); }
  const sidebar = wrapper.querySelector(".overlay-sidebar");
  if (sidebar !== docSidebar) { docSidebar = sidebar; docSidebarObserver.sync(); }
}

$(document).on("form-refresh", (event, frm) => { decorate(frm); hideFormSkeleton(); window.setTimeout(() => decorate(frm), 60); window.setTimeout(() => decorate(frm), 700); });

// Loading ----------------------------------------------------------------------------------
// While a document loads (a reload, or opening one not yet cached), a skeleton in the
// screen's shape stands in: the green hero and ghost cards, instead of Frappe's empty
// page head. Frappe's own form is styled from its first render, not after it.
function isFormRoute() {
  const route = window.frappe?.get_route?.() || [];
  if (route.length) return route[0] === "Form";
  // Before the router is ready: /desk/<doctype>/<name>, but not the desk's own pages
  // that share that shape (reports, print views, pages, workspaces).
  const path = decodeURIComponent(window.location.pathname);
  if (/^\/desk\/(query-report|print|page|report|dashboard-view|Workspaces|workspace|tree|calendar|gantt|kanban|image|inbox|map|file)\//i.test(path)) return false;
  return /^\/desk\/[^/]+\/[^/]+\/?$/.test(path) && !/\/view\//.test(path);
}

let skeletonTimer = null;
function showFormSkeleton() {
  if (!isPhone() || !isFormRoute()) return hideFormSkeleton();
  // A form already on screen for this route needs no skeleton.
  const current = window.cur_frm;
  const route = window.frappe?.get_route?.() || [];
  if (current && route[1] === current.doctype && route[2] && String(route.slice(2).join("/")) === String(current.docname) && current.page?.wrapper?.[0]?.offsetParent) return;
  let skel = document.querySelector(".ms-form-skeleton");
  if (!skel) {
    skel = document.createElement("div");
    skel.className = "ms-form-skeleton";
    skel.setAttribute("aria-hidden", "true");
    skel.innerHTML = `<div class="ms-skel-hero"><div class="ms-skel-row"><i class="ms-skel-btn"></i><div class="ms-skel-lines"><b></b><b></b></div><i class="ms-skel-btn"></i><i class="ms-skel-btn"></i></div><div class="ms-skel-tabs"><b></b><b></b><b></b><b></b></div></div><div class="ms-skel-body"><div class="ms-skel-card is-short"></div><div class="ms-skel-card"><b></b><i></i><b></b><i></i><b></b><i></i></div></div>`;
    document.body.appendChild(skel);
  }
  document.body.classList.add("ms-form-loading");
  window.clearTimeout(skeletonTimer);
  skeletonTimer = window.setTimeout(hideFormSkeleton, 10000);
}

function hideFormSkeleton() {
  document.body.classList.remove("ms-form-loading");
  document.querySelector(".ms-form-skeleton")?.remove();
}

function patchForm() {
  const Form = window.frappe?.ui?.form?.Form;
  if (!Form || Form.prototype.msPhonePatched) return;
  Form.prototype.msPhonePatched = true;
  const refresh = Form.prototype.refresh;
  Form.prototype.refresh = function (...args) {
    if (isPhone() && this.page?.wrapper?.[0]) {
      this.page.wrapper[0].classList.add("ms-app-form");
      heroFor(this);
    }
    return refresh.apply(this, args);
  };
}

if (isPhone() && isFormRoute()) showFormSkeleton();
$(() => {
  patchForm();
  window.frappe?.router?.on?.("change", () => { patchForm(); if (isFormRoute()) showFormSkeleton(); else hideFormSkeleton(); });
});
// The primary action changes with the document's state and after saves.
$(document).on("page-change", () => { if (!isFormRoute()) hideFormSkeleton(); syncRowOverlay(); window.setTimeout(() => window.cur_frm && decorate(window.cur_frm), 300); });

// The document sidebar (assign, attach, tags, share) open as a sheet: a class on <html>
// hides the tab bar and the Save bar (watching that one element, on phones).
let docSidebar = null;
const docSidebarObserver = new PhoneObserver(
  () => setClass(document.documentElement, "ms-docsidebar-open", !!docSidebar?.classList.contains("opened")),
  () => (docSidebar ? [[docSidebar, { attributes: true, attributeFilter: ["class"] }]] : [])
);

let resizeTimer = null;
window.addEventListener("resize", () => {
  window.clearTimeout(resizeTimer);
  resizeTimer = window.setTimeout(() => window.cur_frm && decorate(window.cur_frm), 200);
}, { passive: true });

// Configure Columns (the table gear) --------------------------------------------------------
// Frappe's dialog as a sheet: each column a row with its drag handle, name, a − / +
// width stepper, a Sticky switch and a delete button. Frappe redraws the rows after
// every add or remove, and listens to their inputs' change events, which the steppers
// fire.
function decorateColumnsDialog(list) {
  const modal = list.closest(".modal");
  if (!modal) return;
  modal.classList.add("ms-cols-sheet");
  const group = list.closest(".form-group");
  group?.classList.add("ms-cols-group");
  if (group && !group.querySelector(".ms-cols-head")) {
    const head = document.createElement("div");
    head.className = "ms-cols-head";
    head.innerHTML = `<span>${__("Column")}</span><span>${__("Column Width")}</span><span>${__("Sticky")}</span>`;
    list.before(head);
  }
  list.querySelectorAll(":scope > .fields_order").forEach((row) => {
    row.classList.add("ms-col-row");
    const input = row.querySelector(".column-width");
    if (input && !input.closest(".ms-col-stepper")) {
      input.setAttribute("inputmode", "numeric");
      const wrap = document.createElement("div");
      wrap.className = "ms-col-stepper";
      const make = (sign) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "ms-col-step";
        b.textContent = sign > 0 ? "+" : "−";
        b.setAttribute("aria-label", sign > 0 ? "+1" : "-1");
        b.addEventListener("click", (event) => {
          event.preventDefault();
          event.stopPropagation();
          const v = Math.min(10, Math.max(1, (parseInt(input.value, 10) || 1) + sign));
          input.value = v;
          input.dispatchEvent(new Event("change", { bubbles: true }));
        });
        return b;
      };
      input.parentElement.insertBefore(wrap, input);
      wrap.append(make(-1), input, make(1));
    }
  });
}

// A table whose cell shows link suggestions lets them out of its sideways scroll
// (forms.scss .ms-ac-open). Awesomplete announces opening and closing with bubbling
// events, so no :has() rule has to watch every table for an open list.
document.addEventListener("awesomplete-open", (event) => setClass(event.target.closest?.('.frappe-control[data-fieldtype="Table"]'), "ms-ac-open", true));
document.addEventListener("awesomplete-close", (event) => setClass(event.target.closest?.('.frappe-control[data-fieldtype="Table"]'), "ms-ac-open", false));
