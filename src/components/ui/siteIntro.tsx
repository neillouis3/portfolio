"use client";

import { useEffect, useRef } from "react";

const SCROLL_KEYS = new Set([
  "ArrowUp",
  "ArrowDown",
  "PageUp",
  "PageDown",
  "Home",
  "End",
  " ",
]);

type UnitSpec = { id: string; label: string; delay: number };

const UNITS: UnitSpec[] = [
  { id: "nav", label: "nav", delay: 0 },
  { id: "identity", label: "identity", delay: 90 },
  { id: "meta", label: "meta", delay: 180 },
  { id: "bio", label: "bio", delay: 270 },
  { id: "actions", label: "actions", delay: 360 },
  { id: "footer", label: "footer", delay: 450 },
];

type Rect = { left: number; top: number; width: number; height: number };

type LayoutFrame = {
  left: number;
  right: number;
  center: number;
  navBottom: number;
  contentTop: number;
  footerTop: number;
  width: number;
  height: number;
};

type IntroPhase = "plain" | "type" | "layout" | "buttons" | "components";

function readMs(name: string, fallback: number) {
  const raw = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const value = parseFloat(raw);
  if (!Number.isFinite(value)) return fallback;
  const ms = raw.endsWith("ms") ? value : raw.endsWith("s") ? value * 1000 : value;
  return ms >= 100 ? ms : fallback;
}

function wait(ms: number) {
  return new Promise<void>((resolve) => window.setTimeout(resolve, ms));
}

function toRect(r: DOMRect): Rect {
  return { left: r.left, top: r.top, width: r.width, height: r.height };
}

function el(tag: string, className = "", text?: string) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function svgEl<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | number> = {},
) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
  Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, String(value)));
  return node;
}

function measureLayout(kind: "plain" | "live"): LayoutFrame {
  const column =
    document.querySelector<HTMLElement>("[data-section='about']")?.parentElement ??
    document.querySelector<HTMLElement>("[data-intro-measure]");
  const nav = document.querySelector<HTMLElement>("[data-intro-unit='nav']");
  const identity = document.querySelector<HTMLElement>("[data-intro-unit='identity']");
  const footer = document.querySelector<HTMLElement>("[data-intro-unit='footer']");

  const col = column?.getBoundingClientRect();
  const navRect = nav?.getBoundingClientRect();
  const identityRect = identity?.getBoundingClientRect();
  const footerRect = footer?.getBoundingClientRect();

  let left = col?.left ?? 8;
  let right = col?.right ?? window.innerWidth - 8;

  if (kind === "live" && col && col.width > window.innerWidth * 0.85) {
    const width = window.innerWidth * 0.6;
    left = (window.innerWidth - width) / 2;
    right = left + width;
  }

  return {
    left,
    right,
    center: (left + right) / 2,
    navBottom: navRect?.bottom ?? 48,
    contentTop: identityRect?.top ?? navRect?.bottom ?? 64,
    footerTop:
      footerRect && footerRect.top < window.innerHeight
        ? footerRect.top
        : window.innerHeight - (kind === "live" ? 96 : 48),
    width: window.innerWidth,
    height: window.innerHeight,
  };
}

function animateProp(
  node: HTMLElement | null,
  prop: string,
  from: string,
  to: string,
  duration: number,
  easing: string,
  delay = 0,
) {
  if (!node) return;
  if (from === to) {
    node.style.setProperty(prop, to);
    return;
  }
  node.animate([{ [prop]: from }, { [prop]: to }], {
    duration,
    delay,
    easing,
    fill: "forwards",
  });
}

function applyLayoutFrame(root: HTMLElement, frame: LayoutFrame) {
  const set = (selector: string, styles: Record<string, string>) => {
    const node = root.querySelector<HTMLElement>(selector);
    if (!node) return;
    Object.assign(node.style, styles);
  };

  set(".intro-layout__gutter--left", { width: `${frame.left}px` });
  set(".intro-layout__gutter--right", {
    left: `${frame.right}px`,
    width: `${Math.max(frame.width - frame.right, 0)}px`,
  });
  set(".intro-layout__v--left", { left: `${frame.left}px` });
  set(".intro-layout__v--right", { left: `${frame.right}px` });
  set(".intro-layout__v--center", { left: `${frame.center}px` });
  set(".intro-layout__h--nav", { top: `${frame.navBottom}px` });
  set(".intro-layout__h--content", { top: `${frame.contentTop}px` });
  set(".intro-layout__h--footer", { top: `${frame.footerTop}px` });
  set(".intro-layout__label--margin-r", { left: `${frame.right + 10}px` });
  set(".intro-layout__label--content", {
    left: `${frame.left + 10}px`,
    top: `${Math.max(frame.contentTop - 18, frame.navBottom + 8)}px`,
  });
  set(".intro-layout__band", {
    left: `${frame.left}px`,
    width: `${Math.max(frame.right - frame.left, 1)}px`,
    top: `${frame.contentTop}px`,
    height: `${Math.max(frame.footerTop - frame.contentTop, 1)}px`,
  });
}

function createLayoutGuides(frame: LayoutFrame) {
  const root = el("div", "intro-layout intro-panel");
  root.setAttribute("data-intro-layout", "");
  root.append(
    el("div", "intro-layout__gutter intro-layout__gutter--left"),
    el("div", "intro-layout__gutter intro-layout__gutter--right"),
    el("div", "intro-layout__band"),
    el("div", "intro-layout__v intro-layout__v--left"),
    el("div", "intro-layout__v intro-layout__v--right"),
    el("div", "intro-layout__v intro-layout__v--center"),
    el("div", "intro-layout__h intro-layout__h--nav"),
    el("div", "intro-layout__h intro-layout__h--content"),
    el("div", "intro-layout__h intro-layout__h--footer"),
    el("span", "intro-layout__label intro-layout__label--margin-l", "margin"),
    el("span", "intro-layout__label intro-layout__label--margin-r", "margin"),
    el("span", "intro-layout__label intro-layout__label--content", "content 60%"),
  );
  applyLayoutFrame(root, frame);
  return root;
}

function morphLayout(
  root: HTMLElement,
  from: LayoutFrame,
  to: LayoutFrame,
  duration: number,
  easing: string,
) {
  applyLayoutFrame(root, from);
  const q = (sel: string) => root.querySelector<HTMLElement>(sel);

  animateProp(q(".intro-layout__gutter--left"), "width", `${from.left}px`, `${to.left}px`, duration, easing);
  animateProp(q(".intro-layout__gutter--right"), "left", `${from.right}px`, `${to.right}px`, duration, easing);
  animateProp(
    q(".intro-layout__gutter--right"),
    "width",
    `${Math.max(from.width - from.right, 0)}px`,
    `${Math.max(to.width - to.right, 0)}px`,
    duration,
    easing,
  );
  animateProp(q(".intro-layout__v--left"), "left", `${from.left}px`, `${to.left}px`, duration, easing);
  animateProp(q(".intro-layout__v--right"), "left", `${from.right}px`, `${to.right}px`, duration, easing);
  animateProp(q(".intro-layout__v--center"), "left", `${from.center}px`, `${to.center}px`, duration, easing);
  animateProp(q(".intro-layout__h--nav"), "top", `${from.navBottom}px`, `${to.navBottom}px`, duration, easing);
  animateProp(q(".intro-layout__h--content"), "top", `${from.contentTop}px`, `${to.contentTop}px`, duration, easing);
  animateProp(q(".intro-layout__h--footer"), "top", `${from.footerTop}px`, `${to.footerTop}px`, duration, easing);
  animateProp(q(".intro-layout__label--margin-r"), "left", `${from.right + 10}px`, `${to.right + 10}px`, duration, easing);
  animateProp(q(".intro-layout__label--content"), "left", `${from.left + 10}px`, `${to.left + 10}px`, duration, easing);
  animateProp(
    q(".intro-layout__label--content"),
    "top",
    `${Math.max(from.contentTop - 18, from.navBottom + 8)}px`,
    `${Math.max(to.contentTop - 18, to.navBottom + 8)}px`,
    duration,
    easing,
  );
  animateProp(q(".intro-layout__band"), "left", `${from.left}px`, `${to.left}px`, duration, easing);
  animateProp(
    q(".intro-layout__band"),
    "width",
    `${Math.max(from.right - from.left, 1)}px`,
    `${Math.max(to.right - to.left, 1)}px`,
    duration,
    easing,
  );
  animateProp(q(".intro-layout__band"), "top", `${from.contentTop}px`, `${to.contentTop}px`, duration, easing);
  animateProp(
    q(".intro-layout__band"),
    "height",
    `${Math.max(from.footerTop - from.contentTop, 1)}px`,
    `${Math.max(to.footerTop - to.contentTop, 1)}px`,
    duration,
    easing,
  );
}

function placeGuide(guide: HTMLElement, rect: Rect) {
  guide.style.left = `${rect.left}px`;
  guide.style.top = `${rect.top}px`;
  guide.style.width = `${Math.max(rect.width, 1)}px`;
  guide.style.height = `${Math.max(rect.height, 1)}px`;
}

function createUnitGuide(label: string, node: HTMLElement) {
  const rect = toRect(node.getBoundingClientRect());
  const guide = el("div", "intro-unit-guide intro-panel");
  guide.setAttribute("data-intro-unit-guide", label);
  guide.setAttribute("data-intro-unit-target", node.getAttribute("data-intro-unit") || label);

  const radius = getComputedStyle(node).borderRadius || "0px";
  guide.style.borderRadius = radius === "0px" ? "0px" : radius;

  const labelNode = el("span", "intro-unit-guide__label", label);
  const size = el(
    "span",
    "intro-unit-guide__size",
    `${Math.round(rect.width)} × ${Math.round(rect.height)}`,
  );

  (["tl", "tr", "br", "bl"] as const).forEach((corner) => {
    guide.append(el("span", `intro-unit-guide__corner intro-unit-guide__corner--${corner}`));
  });

  guide.append(labelNode, size);
  placeGuide(guide, rect);
  return guide;
}

function syncUnitGuidesToDivs(layer: HTMLElement) {
  layer.querySelectorAll<HTMLElement>("[data-intro-unit-target]").forEach((guide) => {
    const id = guide.getAttribute("data-intro-unit-target");
    if (!id) return;
    const node = document.querySelector<HTMLElement>(`[data-intro-unit="${id}"]`);
    if (!node) return;
    const rect = toRect(node.getBoundingClientRect());
    if (rect.width < 2) return;
    placeGuide(guide, rect);
    const size = guide.querySelector(".intro-unit-guide__size");
    if (size) size.textContent = `${Math.round(rect.width)} × ${Math.round(rect.height)}`;
    guide.style.borderRadius = getComputedStyle(node).borderRadius || "0px";
  });
}

const CHROME_PAD = 6;

function placeChromeGuide(guide: HTMLElement, rect: Rect) {
  guide.style.left = `${rect.left - CHROME_PAD}px`;
  guide.style.top = `${rect.top - CHROME_PAD}px`;
  guide.style.width = `${Math.max(rect.width + CHROME_PAD * 2, 1)}px`;
  guide.style.height = `${Math.max(rect.height + CHROME_PAD * 2, 1)}px`;
}

function createChromeGuide(label: string, selector: string) {
  const node = document.querySelector<HTMLElement>(selector);
  if (!node) return null;
  const rect = toRect(node.getBoundingClientRect());
  if (rect.width < 2 || rect.height < 2) return null;

  const frame = el("div", "intro-chrome-guide intro-panel");
  frame.setAttribute("data-intro-chrome-target", selector);
  const tag = el("span", "intro-chrome-guide__label", label);
  frame.append(tag);
  placeChromeGuide(frame, rect);
  return frame;
}

function syncChromeGuides(layer: HTMLElement) {
  layer.querySelectorAll<HTMLElement>("[data-intro-chrome-target]").forEach((guide) => {
    const sel = guide.getAttribute("data-intro-chrome-target");
    if (!sel) return;
    const node = document.querySelector<HTMLElement>(sel);
    if (!node) return;
    const rect = toRect(node.getBoundingClientRect());
    if (rect.width < 2) return;
    placeChromeGuide(guide, rect);
  });
}

function flipInvert(node: HTMLElement, from: Rect, to: Rect) {
  const dx = from.left - to.left;
  const dy = from.top - to.top;
  if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) {
    node.style.transform = "";
    return false;
  }
  // Pin the visual at the "from" rect before the first unlocked paint.
  node.style.transform = `translate(${dx}px, ${dy}px)`;
  return true;
}

function flipUnit(
  node: HTMLElement,
  from: Rect,
  to: Rect,
  duration: number,
  delay: number,
  easing: string,
) {
  const dx = from.left - to.left;
  const dy = from.top - to.top;
  if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) return;

  node.animate(
    [
      { transform: `translate(${dx}px, ${dy}px)` },
      { transform: "translate(0px, 0px)" },
    ],
    { duration, delay, easing, fill: "forwards" },
  );
}

function collectUnits() {
  return UNITS.map((spec) => {
    const node = document.querySelector<HTMLElement>(`[data-intro-unit="${spec.id}"]`);
    return node ? { ...spec, node } : null;
  }).filter((unit): unit is UnitSpec & { node: HTMLElement } => Boolean(unit));
}

function createStepHud() {
  const hud = el("div", "intro-step-hud");
  hud.setAttribute("data-intro-hud", "");

  const dots = el("div", "intro-step-hud__dots");
  for (let i = 0; i < 4; i += 1) {
    dots.append(el("span", "intro-step-hud__dot"));
  }

  hud.append(
    el("span", "intro-step-hud__index", "00"),
    el("span", "intro-step-hud__title", "plain html"),
    dots,
    el("span", "intro-step-hud__skip", "esc"),
  );
  return hud;
}

function setHud(hud: HTMLElement, index: string, title: string, step = 0) {
  const idx = hud.querySelector(".intro-step-hud__index");
  const ttl = hud.querySelector<HTMLElement>(".intro-step-hud__title");
  if (idx) idx.textContent = index;
  if (ttl) {
    ttl.style.opacity = "0.35";
    window.setTimeout(() => {
      ttl.textContent = title;
      ttl.style.opacity = "1";
    }, 90);
  }

  hud.querySelectorAll(".intro-step-hud__dot").forEach((dot, i) => {
    dot.classList.toggle("intro-step-hud__dot--on", i < step);
    dot.classList.toggle("intro-step-hud__dot--current", i === step - 1);
  });
}

function createTypeGuides() {
  const root = el("div", "intro-type intro-panel");
  root.setAttribute("data-intro-type", "");

  const h1 = document.querySelector<HTMLElement>("[data-intro-unit='identity'] h1");
  if (h1) {
    const rect = h1.getBoundingClientRect();
    const cap = el("div", "intro-type__cap");
    cap.style.left = `${rect.left}px`;
    cap.style.top = `${rect.top}px`;
    cap.style.width = `${rect.width}px`;
    cap.style.height = `${rect.height}px`;

    const baseline = el("div", "intro-type__line");
    baseline.style.left = `${rect.left}px`;
    baseline.style.top = `${rect.bottom - 4}px`;
    baseline.style.width = `${rect.width}px`;

    const before = el("span", "intro-type__chip intro-type__chip--from", "Times");
    before.style.left = `${rect.left}px`;
    before.style.top = `${rect.top - 22}px`;

    const after = el("span", "intro-type__chip intro-type__chip--to", "Geist");
    after.style.left = `${rect.left + 64}px`;
    after.style.top = `${rect.top - 22}px`;

    const sample = el("div", "intro-type__sample");
    sample.innerHTML = `<span class="intro-type__sample-from">Aa</span><span class="intro-type__sample-to">Aa</span>`;
    sample.style.left = `${Math.min(rect.right + 16, window.innerWidth - 72)}px`;
    sample.style.top = `${rect.top - 8}px`;

    root.append(cap, baseline, before, after, sample);
  }

  return root;
}

const RADIUS_FROM = 2;
const RADIUS_TO = 12;

function cornerPath(x: number, y: number, r: number, corner: "tl" | "tr" | "br" | "bl") {
  const radius = Math.max(r, 0.01);
  if (corner === "tl") return `M ${x} ${y + radius} Q ${x} ${y} ${x + radius} ${y}`;
  if (corner === "tr") return `M ${x - radius} ${y} Q ${x} ${y} ${x} ${y + radius}`;
  if (corner === "br") return `M ${x} ${y - radius} Q ${x} ${y} ${x - radius} ${y}`;
  return `M ${x + radius} ${y} Q ${x} ${y} ${x} ${y - radius}`;
}

function cornerTick(x: number, y: number, len: number, corner: "tl" | "tr" | "br" | "bl") {
  if (corner === "tl") return `M ${x} ${y + len} L ${x} ${y} L ${x + len} ${y}`;
  if (corner === "tr") return `M ${x - len} ${y} L ${x} ${y} L ${x} ${y + len}`;
  if (corner === "br") return `M ${x} ${y - len} L ${x} ${y} L ${x - len} ${y}`;
  return `M ${x + len} ${y} L ${x} ${y} L ${x} ${y - len}`;
}

const BUTTON_PAD = 0;

type ButtonGuideTarget = {
  node: HTMLElement;
  kind: string;
  card: HTMLElement;
  tag: HTMLElement;
  meta: HTMLElement;
  svg: SVGSVGElement;
  arcs: SVGPathElement[];
  ticks: SVGPathElement[];
};

function prepareButtonTargets() {
  document.querySelectorAll<HTMLElement>("[data-intro-button]").forEach((button) => {
    // Lock settled size so radius can grow without the box shifting under the guides.
    button.style.padding = "0 16px";
    button.style.minHeight = "40px";
    button.style.height = "40px";
    button.style.boxSizing = "border-box";
    button.style.borderRadius = `${RADIUS_FROM}px`;
    button.style.backgroundColor = "#efefef";
    button.style.color = "#111";
    button.style.border = "1px solid #767676";
  });

  const avatar = document.querySelector<HTMLElement>("[data-intro-unit='identity'] img");
  if (avatar) avatar.style.borderRadius = "0px";

  void document.body.offsetWidth;
}

function syncGuideToTarget(target: ButtonGuideTarget, radius: number) {
  const rect = target.node.getBoundingClientRect();
  const pad = BUTTON_PAD;
  const width = rect.width + pad * 2;
  const height = rect.height + pad * 2;
  const maxR = Math.min(RADIUS_TO, rect.width / 2, rect.height / 2);
  const drawnR = Math.min(radius, maxR);

  // Inset the SVG slightly so strokes sit on the element edge, not outside a padded box.
  const inset = 0.5;
  target.card.style.left = `${rect.left}px`;
  target.card.style.top = `${rect.top}px`;
  target.card.style.width = `${rect.width}px`;
  target.card.style.height = `${rect.height}px`;
  target.card.style.borderRadius = `${drawnR}px`;

  target.svg.setAttribute("width", String(width));
  target.svg.setAttribute("height", String(height));
  target.svg.setAttribute("viewBox", `0 0 ${width} ${height}`);

  const local = {
    left: inset,
    top: inset,
    right: rect.width - inset,
    bottom: rect.height - inset,
  };

  (["tl", "tr", "br", "bl"] as const).forEach((corner, i) => {
    const x = corner === "tl" || corner === "bl" ? local.left : local.right;
    const y = corner === "tl" || corner === "tr" ? local.top : local.bottom;
    target.ticks[i]?.setAttribute("d", cornerTick(x, y, 8, corner));
    target.arcs[i]?.setAttribute("d", cornerPath(x, y, Math.max(drawnR - inset, 0.01), corner));
  });

  target.tag.style.left = `${rect.left}px`;
  target.tag.style.top = `${rect.top - 22}px`;

  if (target.kind === "avatar") {
    target.meta.style.left = `${rect.right + 12}px`;
    target.meta.style.top = `${rect.top + 6}px`;
  } else if (target.kind === "secondary") {
    target.meta.style.left = `${rect.left}px`;
    target.meta.style.top = `${rect.bottom + 12}px`;
  } else {
    target.meta.style.left = `${rect.left}px`;
    target.meta.style.top = `${rect.bottom + 12}px`;
  }
}

function createButtonGuides() {
  const root = el("div", "intro-buttons intro-panel");
  root.setAttribute("data-intro-buttons", "");

  const legend = el("div", "intro-buttons__legend");
  legend.innerHTML = `
    <span class="intro-buttons__legend-label">border-radius</span>
    <span class="intro-buttons__legend-track"><span class="intro-buttons__legend-fill" data-intro-radius-fill></span></span>
    <span class="intro-buttons__legend-values"><span>2px</span><span data-intro-radius-readout>2</span><span>12px</span></span>
  `;
  root.append(legend);

  const nodes = [
    ...document.querySelectorAll<HTMLElement>("[data-intro-button]"),
    document.querySelector<HTMLElement>("[data-intro-unit='identity'] img"),
  ].filter((node): node is HTMLElement => Boolean(node));

  const guideTargets: ButtonGuideTarget[] = [];

  nodes.forEach((node, index) => {
    const kind = node.getAttribute("data-intro-button") ?? "avatar";
    const card = el("div", "intro-buttons__card");
    card.setAttribute("data-intro-radius-card", "");

    const svg = svgEl("svg", { class: "intro-buttons__svg" }) as SVGSVGElement;
    const ticks: SVGPathElement[] = [];
    const arcs: SVGPathElement[] = [];

    (["tl", "tr", "br", "bl"] as const).forEach((corner) => {
      const tick = svgEl("path", {
        class: "intro-buttons__tick",
        d: cornerTick(0, 0, 7, corner),
        fill: "none",
        "stroke-width": 1,
      }) as SVGPathElement;
      const arc = svgEl("path", {
        class: "intro-buttons__arc",
        d: cornerPath(0, 0, RADIUS_FROM, corner),
        fill: "none",
        "stroke-width": 2.25,
        "stroke-linecap": "round",
        "data-corner": corner,
      }) as SVGPathElement;
      ticks.push(tick);
      arcs.push(arc);
      svg.append(tick, arc);
    });
    card.append(svg);

    const tag = el(
      "span",
      "intro-buttons__tag",
      kind === "primary" ? "primary" : kind === "secondary" ? "secondary" : "avatar",
    );

    const meta = el("div", "intro-buttons__meta");
    meta.setAttribute("data-intro-color-meta", "");
    const swatch = el(
      "span",
      `intro-buttons__swatch intro-buttons__swatch--${kind === "primary" ? "primary" : kind === "secondary" ? "secondary" : "avatar"}`,
    );
    const note = el(
      "span",
      "intro-buttons__note",
      kind === "primary" ? "fill #006FEE" : kind === "secondary" ? "border muted" : "rounded-xl",
    );
    meta.append(swatch, note);

    const target: ButtonGuideTarget = { node, kind, card, tag, meta, svg, arcs, ticks };
    syncGuideToTarget(target, RADIUS_FROM);
    guideTargets.push(target);
    root.append(card, tag, meta);

    card.style.opacity = "0";
    tag.style.opacity = "0";
    meta.style.opacity = "0";
    card.animate(
      [
        { opacity: 0, transform: "translateY(4px)" },
        { opacity: 1, transform: "translateY(0)" },
      ],
      {
        duration: 280,
        delay: index * 50,
        fill: "forwards",
        easing: "cubic-bezier(0.33, 1, 0.32, 1)",
      },
    );
    tag.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: 260,
      delay: index * 50 + 30,
      fill: "forwards",
    });
  });

  const actions = document.querySelector<HTMLElement>("[data-intro-unit='actions']");
  const actionsRect = actions?.getBoundingClientRect();
  if (actionsRect) {
    legend.style.left = `${actionsRect.left}px`;
    legend.style.top = `${Math.min(actionsRect.bottom + 36, window.innerHeight - 72)}px`;
    legend.style.width = "240px";
  }

  legend.style.opacity = "0";
  legend.animate([{ opacity: 0 }, { opacity: 1 }], {
    duration: 320,
    delay: 80,
    fill: "forwards",
  });

  (root as HTMLElement & { __targets?: ButtonGuideTarget[] }).__targets = guideTargets;
  return root;
}

function easeInOut(t: number) {
  return t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
}

function animateRadiusGuides(root: HTMLElement, duration: number) {
  const targets =
    (root as HTMLElement & { __targets?: ButtonGuideTarget[] }).__targets ?? [];
  const readouts = [...root.querySelectorAll<HTMLElement>("[data-intro-radius-readout]")];
  const fill = root.querySelector<HTMLElement>("[data-intro-radius-fill]");
  const start = performance.now();

  const tick = (now: number) => {
    const t = easeInOut(Math.min(1, (now - start) / duration));
    const radius = RADIUS_FROM + (RADIUS_TO - RADIUS_FROM) * t;
    targets.forEach((target) => {
      syncGuideToTarget(target, radius);
      target.ticks.forEach((node) => {
        node.style.opacity = String(Math.max(0, 1 - t * 1.35));
      });
    });
    readouts.forEach((label) => {
      label.textContent = String(Math.round(radius));
    });
    if (fill) fill.style.width = `${t * 100}%`;
    if (t < 1) requestAnimationFrame(tick);
  };

  requestAnimationFrame(tick);
}

function animateButtonRadius(duration: number) {
  const buttons = [...document.querySelectorAll<HTMLElement>("[data-intro-button]")];
  const avatar = document.querySelector<HTMLElement>("[data-intro-unit='identity'] img");

  buttons.forEach((button) => {
    button.animate(
      [
        {
          borderRadius: `${RADIUS_FROM}px`,
          backgroundColor: "#efefef",
          color: "#111",
          borderColor: "#767676",
          borderWidth: "1px",
          paddingTop: "0px",
          paddingBottom: "0px",
          paddingLeft: "16px",
          paddingRight: "16px",
        },
        {
          borderRadius: `${RADIUS_TO}px`,
          backgroundColor: "#efefef",
          color: "#111",
          borderColor: "#767676",
          borderWidth: "1px",
          paddingTop: "0px",
          paddingBottom: "0px",
          paddingLeft: "16px",
          paddingRight: "16px",
        },
      ],
      { duration, easing: "ease-in-out", fill: "forwards" },
    );
  });

  if (avatar) {
    avatar.animate(
      [{ borderRadius: "0px" }, { borderRadius: `${RADIUS_TO}px` }],
      { duration, easing: "ease-in-out", fill: "forwards" },
    );
  }
}

function animateButtonColor(duration: number, easing: string) {
  const buttons = [...document.querySelectorAll<HTMLElement>("[data-intro-button]")];

  buttons.forEach((button) => {
    const primary = button.getAttribute("data-intro-button") === "primary";
    button.animate(
      [
        {
          borderRadius: `${RADIUS_TO}px`,
          backgroundColor: "#efefef",
          color: "#111",
          borderColor: "#767676",
          borderWidth: "1px",
          paddingTop: "0px",
          paddingBottom: "0px",
          paddingLeft: "16px",
          paddingRight: "16px",
        },
        {
          borderRadius: `${RADIUS_TO}px`,
          backgroundColor: primary ? "#006fee" : "transparent",
          color: primary ? "#fff" : "#111",
          borderColor: primary ? "#006fee" : "#d4d4d8",
          borderWidth: primary ? "0px" : "2px",
          paddingTop: "0px",
          paddingBottom: "0px",
          paddingLeft: "16px",
          paddingRight: "16px",
        },
      ],
      { duration, easing, fill: "forwards" },
    );
  });
}

const BUTTON_STYLE_PROPS = [
  "border-radius",
  "background-color",
  "color",
  "border",
  "border-color",
  "border-width",
  "padding",
  "min-height",
  "height",
] as const;

function commitButtonChrome() {
  document
    .querySelectorAll<HTMLElement>("[data-intro-button], [data-intro-unit='identity'] img")
    .forEach((node) => {
      node.getAnimations().forEach((animation) => {
        try {
          animation.commitStyles();
        } catch {
          // Unsupported environments fall through to cancel-only.
        }
        animation.cancel();
      });
    });
}

function releaseButtonChrome() {
  document
    .querySelectorAll<HTMLElement>("[data-intro-button], [data-intro-unit='identity'] img")
    .forEach((node) => {
      BUTTON_STYLE_PROPS.forEach((prop) => node.style.removeProperty(prop));
    });
}

function revealColorMetas(root: HTMLElement, delay: number) {
  root.querySelectorAll<SVGPathElement>(".intro-buttons__arc, .intro-buttons__tick").forEach((node) => {
    node.animate([{ opacity: Number(node.style.opacity || 1) }, { opacity: 0 }], {
      duration: 260,
      fill: "forwards",
    });
  });
  root.querySelectorAll<HTMLElement>("[data-intro-radius-card]").forEach((card) => {
    card.animate(
      [
        { borderColor: "color-mix(in srgb, #2563eb 55%, transparent)" },
        { borderColor: "color-mix(in srgb, #2563eb 28%, transparent)" },
      ],
      { duration: 280, fill: "forwards" },
    );
  });
  root.querySelectorAll<HTMLElement>("[data-intro-color-meta]").forEach((meta, index) => {
    meta.animate([{ opacity: 0, transform: "translateY(4px)" }, { opacity: 1, transform: "translateY(0)" }], {
      duration: 280,
      delay: delay + index * 60,
      fill: "forwards",
      easing: "cubic-bezier(0.22, 1, 0.36, 1)",
    });
  });
}

function setPanel(layer: HTMLElement, name: string) {
  layer.querySelectorAll(".intro-panel").forEach((panel) => {
    if (panel.classList.contains("intro-panel--ghost")) {
      panel.classList.remove("intro-panel--active", "intro-panel--dim");
      return;
    }
    // Chrome callouts are timed separately during components.
    if (panel.classList.contains("intro-chrome-guide")) return;

    const isType = panel.hasAttribute("data-intro-type");
    const isLayout = panel.hasAttribute("data-intro-layout");
    const isButtons = panel.hasAttribute("data-intro-buttons");
    const isUnit = panel.hasAttribute("data-intro-unit-guide");
    let active = false;
    if (name === "type") active = isType;
    if (name === "layout") active = isLayout;
    if (name === "buttons") active = isButtons;
    if (name === "components") active = isUnit;
    panel.classList.toggle("intro-panel--active", active);
    panel.classList.toggle("intro-panel--dim", !active);
  });
}

function fadeOutPanel(panel: HTMLElement | null, removeAfter = 260) {
  if (!panel) return;
  panel.classList.add("intro-panel--out");
  panel.classList.remove("intro-panel--active", "intro-panel--ghost", "intro-panel--dim");
  window.setTimeout(() => panel.remove(), removeAfter);
}

export default function SiteIntro() {
  const layerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (root.dataset.intro !== "plain") return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      root.removeAttribute("data-intro");
      return;
    }

    const holdMs = readMs("--intro-hold", 560);
    const typeMs = readMs("--intro-step", 900);
    const layoutMs = readMs("--intro-layout", 1200);
    const buttonsMs = readMs("--intro-buttons", 1500);
    const componentsMs = readMs("--intro-components", 1400);
    const crossMs = readMs("--intro-cross", 240);
    const easing =
      getComputedStyle(root).getPropertyValue("--intro-ease").trim() ||
      "cubic-bezier(0.33, 1, 0.32, 1)";

    let cancelled = false;
    let finished = false;
    const timers: number[] = [];
    const previousRestoration = history.scrollRestoration;
    history.scrollRestoration = "manual";
    window.scrollTo(0, 0);

    const blockScroll = (event: Event) => event.preventDefault();

    const removeLayer = () => {
      layerRef.current?.remove();
      layerRef.current = null;
    };

    const clearIntroChrome = () => {
      collectUnits().forEach(({ node }) => {
        node.getAnimations().forEach((animation) => animation.cancel());
        node.style.transform = "";
        node.style.opacity = "";
      });
      releaseButtonChrome();
    };

    const finish = (skip: boolean) => {
      if (finished) return;
      finished = true;
      cancelled = true;
      timers.forEach((id) => window.clearTimeout(id));
      root.removeAttribute("data-intro");
      removeLayer();
      clearIntroChrome();
      if (skip) {
        collectUnits().forEach(({ node }) => {
          node.style.transform = "";
        });
      }
      history.scrollRestoration = previousRestoration;
      window.removeEventListener("wheel", blockScroll);
      window.removeEventListener("touchmove", blockScroll);
      window.removeEventListener("keydown", onKey);
    };

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        finish(true);
        return;
      }
      if (SCROLL_KEYS.has(event.key)) event.preventDefault();
    };

    const setPhase = (phase: IntroPhase) => {
      root.dataset.intro = phase;
    };

    window.addEventListener("wheel", blockScroll, { passive: false });
    window.addEventListener("touchmove", blockScroll, { passive: false });
    window.addEventListener("keydown", onKey);

    const run = async () => {
      await wait(40);
      if (cancelled) return;

      const layer = el("div", "intro-guide-layer intro-guide-layer--visible");
      layer.setAttribute("data-intro-guides", "");
      layer.setAttribute("aria-hidden", "true");
      document.body.appendChild(layer);
      layerRef.current = layer;

      const hud = createStepHud();
      layer.appendChild(hud);

      setHud(hud, "00", "plain html", 0);
      await wait(holdMs);
      if (cancelled) return;

      // 1) Typography
      setHud(hud, "01", "typography", 1);
      const typeGuides = createTypeGuides();
      layer.appendChild(typeGuides);
      setPanel(layer, "type");
      setPhase("type");
      await wait(typeMs);
      if (cancelled) return;

      // Crossfade into layout — don't wait for type to fully die
      fadeOutPanel(typeGuides, crossMs + 40);

      // 2) Layout
      setHud(hud, "02", "layout", 2);
      const units = collectUnits();
      const plainRects = new Map<string, Rect>();
      units.forEach((unit) => plainRects.set(unit.id, toRect(unit.node.getBoundingClientRect())));
      const plainLayout = measureLayout("plain");

      const layoutGuides = createLayoutGuides(plainLayout);
      layoutGuides.style.opacity = "0";
      layer.appendChild(layoutGuides);
      setPhase("layout");

      root.setAttribute("data-intro-lock", "");
      void document.body.offsetWidth;
      const liveRects = new Map<string, Rect>();
      units.forEach((unit) => liveRects.set(unit.id, toRect(unit.node.getBoundingClientRect())));
      const liveLayout = measureLayout("live");
      // Invert while still locked so the first unlocked frame never flashes final layout.
      units.forEach((unit) => {
        const from = plainRects.get(unit.id);
        const to = liveRects.get(unit.id);
        if (!from || !to) return;
        flipInvert(unit.node, from, to);
      });
      void document.body.offsetWidth;
      root.removeAttribute("data-intro-lock");

      setPanel(layer, "layout");
      layoutGuides.classList.add("intro-panel--active");
      layoutGuides.style.opacity = "";

      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => {
          morphLayout(layoutGuides, plainLayout, liveLayout, layoutMs, easing);
          units.forEach((unit) => {
            const from = plainRects.get(unit.id);
            const to = liveRects.get(unit.id);
            if (!from || !to) return;
            flipUnit(
              unit.node,
              from,
              to,
              Math.round(layoutMs * (unit.id === "footer" ? 0.95 : 0.85)),
              unit.delay,
              easing,
            );
          });
          resolve();
        });
      });

      await wait(layoutMs + 60);
      if (cancelled) return;

      // Soften layout into a ghost — stays under buttons, no hard cut
      layoutGuides.classList.add("intro-panel--ghost");
      layoutGuides.classList.remove("intro-panel--active", "intro-panel--dim");

      // 3) Buttons — one continuous radius→color beat
      setHud(hud, "03", "buttons", 3);
      setPhase("buttons");
      prepareButtonTargets();
      const buttonGuides = createButtonGuides();
      layer.appendChild(buttonGuides);
      setPanel(layer, "buttons");

      const radiusMs = Math.round(buttonsMs * 0.58);
      const colorMs = Math.max(Math.round(buttonsMs * 0.42), 420);
      const colorAt = Math.round(radiusMs * 0.78);
      animateButtonRadius(radiusMs);
      animateRadiusGuides(buttonGuides, radiusMs);
      timers.push(
        window.setTimeout(() => {
          if (cancelled) return;
          revealColorMetas(buttonGuides, 0);
          animateButtonColor(colorMs, easing);
        }, colorAt),
      );

      await wait(colorAt + colorMs + 50);
      if (cancelled) return;

      // Commit WAAPI → inline, unlock components immediately so gray !important
      // can't flash, then ease inline off into real HeroUI styles.
      commitButtonChrome();
      setHud(hud, "04", "components", 4);
      setPhase("components");
      collectUnits().forEach(({ node }) => {
        node.getAnimations().forEach((animation) => animation.cancel());
        node.style.transform = "";
        node.style.opacity = "";
      });
      fadeOutPanel(buttonGuides, crossMs + 160);
      fadeOutPanel(layoutGuides, crossMs + 160);

      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            releaseButtonChrome();
            resolve();
          });
        });
      });
      await wait(480);
      if (cancelled) return;

      units.forEach((unit) => {
        const rect = toRect(unit.node.getBoundingClientRect());
        if (rect.width < 2 || rect.top > window.innerHeight) return;
        const guide = createUnitGuide(unit.label, unit.node);
        layer.appendChild(guide);
        timers.push(
          window.setTimeout(() => {
            guide.classList.add("intro-panel--active");
            guide.classList.add("intro-unit-guide--active");
          }, unit.delay),
        );
      });

      // Call out chrome after it has faded in, then keep frames glued to live boxes.
      const chromeHints: { sel: string; label: string; delay: number }[] = [
        { sel: "[data-intro-theme]", label: "theme", delay: 200 },
        { sel: "[data-intro-footer-snippet]", label: "email", delay: 480 },
        { sel: "[data-intro-footer-social]", label: "social", delay: 560 },
      ];
      chromeHints.forEach(({ sel, label, delay }) => {
        timers.push(
          window.setTimeout(() => {
            if (cancelled) return;
            const frame = createChromeGuide(label, sel);
            if (!frame) return;
            layer.appendChild(frame);
            syncChromeGuides(layer);
            requestAnimationFrame(() => {
              frame.classList.add("intro-panel--active");
              frame.classList.add("intro-chrome-guide--active");
            });
          }, delay),
        );
      });

      setPanel(layer, "components");
      syncUnitGuidesToDivs(layer);
      syncChromeGuides(layer);

      const syncStart = performance.now();
      const syncLoop = (now: number) => {
        if (cancelled || finished || now - syncStart > componentsMs + 160) return;
        syncUnitGuidesToDivs(layer);
        syncChromeGuides(layer);
        requestAnimationFrame(syncLoop);
      };
      requestAnimationFrame(syncLoop);

      await wait(componentsMs);
      if (cancelled) return;

      layer.classList.add("intro-guide-layer--out");
      layer.classList.remove("intro-guide-layer--visible");
      await wait(320);
      if (cancelled) return;
      finish(false);
    };

    void run();

    return () => {
      cancelled = true;
      timers.forEach((id) => window.clearTimeout(id));
      removeLayer();
      history.scrollRestoration = previousRestoration;
      window.removeEventListener("wheel", blockScroll);
      window.removeEventListener("touchmove", blockScroll);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  return null;
}
