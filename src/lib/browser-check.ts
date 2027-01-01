/**
 * Runs in the workspace, next to a real browser. Opens the running app on a phone and on a wide screen,
 * measures what a person would notice, uses the app when given steps, and takes pictures.
 * The model cannot see pictures, so everything it needs is in words and numbers.
 * Kept as text because it is sent to the workspace. No backticks or dollar-brace inside.
 */
export const BROWSER_CHECK = String.raw`
import chromium from "@sparticuz/chromium";
import { chromium as playwright } from "playwright-core";

const { path, steps } = JSON.parse(process.argv[2]);
const base = "http://localhost:8080";
const browser = await playwright.launch({ executablePath: await chromium.executablePath(), args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu", "--hide-scrollbars"], headless: true });
const problems = [], notes = [], shots = {}, done = [];
const add = (text) => { if (!problems.includes(text) && problems.length < 25) problems.push(text); };

function measure(phone) {
  const out = [], name = (e) => {
    const text = (e.getAttribute("aria-label") || e.innerText || e.getAttribute("placeholder") || "").trim().replace(/\s+/g, " ").slice(0, 40);
    return e.tagName.toLowerCase() + (text ? ' "' + text + '"' : e.className && typeof e.className === "string" ? "." + e.className.split(" ")[0] : "");
  };
  const say = (list, text) => { if (list.length) out.push(text + ": " + [...new Set(list)].slice(0, 5).join(", ") + (list.length > 5 ? " and " + (list.length - 5) + " more" : "")); };
  const all = [...document.body.querySelectorAll("*")].filter((e) => !["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE"].includes(e.tagName));
  const shown = all.filter((e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 1 && r.height > 1 && s.visibility !== "hidden" && e.checkVisibility() && s.clipPath !== "inset(50%)"; });
  const wide = document.documentElement.scrollWidth - innerWidth;
  if (wide > 0) say(shown.filter((e) => e.getBoundingClientRect().right > innerWidth + 1 && ![...e.children].some((c) => c.getBoundingClientRect().right > innerWidth + 1)).map(name), "The page is " + wide + "px wider than the screen. Sticking out");

  // A panel that hides its overflow also hides the half of a form that does not fit. The page is not too wide then, and still broken.
  if (wide <= 0) {
    const scrolls = (e) => { for (let n = e.parentElement; n; n = n.parentElement) if (["auto", "scroll"].includes(getComputedStyle(n).overflowX)) return true; return false; };
    say(shown.filter((e) => { const r = e.getBoundingClientRect(); return e.matches("a[href],button,input,select,textarea,label,h1,h2,h3,p,li,td,th") && r.left < innerWidth && r.right > innerWidth + 4 && !e.closest("[aria-hidden=true]") && !scrolls(e); }).map(name), "Cut off at the right edge of the screen");
  }

  // A heading that takes the focus as the page opens stands there in a coloured box.
  const marked = document.activeElement;
  if (marked && marked !== document.body && !marked.matches("a[href],button,input,select,textarea") && marked.matches(":focus-visible") && getComputedStyle(marked).outlineStyle !== "none") out.push("Marked with a focus box as soon as the page opens: " + name(marked) + ". Move the focus only after the person has done something");
  const bar = shown.filter((e) => e.matches("header a[href], header button, nav a[href], nav button") && e.getBoundingClientRect().top < 120 && !["fixed", "sticky"].includes(getComputedStyle(e).position)).map((e) => ({ e, r: e.getBoundingClientRect() }));
  const middle = (r) => (r.top + r.bottom) / 2, lead = bar[0];
  if (lead) say(bar.filter((b) => b.r.top < lead.r.bottom && b.r.bottom > lead.r.top && Math.abs(middle(b.r) - middle(lead.r)) > 5).map((b) => name(b.e) + " (" + Math.round(Math.abs(middle(b.r) - middle(lead.r))) + "px)"), "Not on one line with " + name(lead.e) + " in the top bar");

  const pen = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true });
  const rgba = (c) => { pen.clearRect(0, 0, 1, 1); pen.fillStyle = c; pen.fillRect(0, 0, 1, 1); const d = pen.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const over = (a, b) => [0, 1, 2].map((i) => a[i] * a[3] + b[i] * (1 - a[3])).concat(1);
  const light = (c) => { const v = c.slice(0, 3).map((x) => { x /= 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
  const behind = (e) => { const layers = []; for (let n = e; n; n = n.parentElement) { const s = getComputedStyle(n); if (s.backgroundImage !== "none") return null; const c = rgba(s.backgroundColor); if (c[3] > 0) layers.push(c); if (c[3] === 1) break; } return layers.reverse().reduce((b, c) => over(c, b), [255, 255, 255, 1]); };
  const words = shown.filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()));
  const weak = [], small = [], hidden = [];
  // Back at the top, whatever follows the scroll position is waiting for its turn.
  const byScroll = (e) => { for (let n = e; n; n = n.parentElement) if (!["auto", "", undefined].includes(getComputedStyle(n).animationTimeline)) return true; return false; };
  for (const e of words) {
    const s = getComputedStyle(e), size = parseFloat(s.fontSize);
    let see = 1; for (let n = e; n; n = n.parentElement) see *= Number(getComputedStyle(n).opacity);
    if (see < 0.1) { if (!byScroll(e)) hidden.push(name(e)); continue; }
    if (byScroll(e)) continue;
    if (size < 12) small.push(name(e) + " " + size + "px");
    if (e.disabled || e.closest("[disabled],[aria-disabled=true]")) continue;
    const back = behind(e); if (!back) continue;
    const front = rgba(s.color); front[3] *= see;
    const a = light(over(front, back)), b = light(back), ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    if (ratio < (size >= 24 || (size >= 18.66 && Number(s.fontWeight) >= 700) ? 3 : 4.5)) weak.push(name(e) + " " + ratio.toFixed(1) + ":1");
  }
  for (const e of shown.filter((e) => e.placeholder && !e.value)) {
    const back = behind(e), s = getComputedStyle(e, "::placeholder"); if (!back) continue;
    const front = rgba(s.color); front[3] *= Number(s.opacity);
    const a = light(over(front, back)), b = light(back), ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    if (ratio < 4.5) weak.push('hint text "' + e.placeholder.slice(0, 30) + '" ' + ratio.toFixed(1) + ":1");
  }
  say(weak, "Text with too little contrast"); say(small, "Text under 12px"); say(hidden, "Text that stays invisible after scrolling");
  const controls = shown.filter((e) => e.matches("button,a[href],input:not([type=hidden]),select,textarea,[role=button]"));
  if (phone) say(controls.filter((e) => { const r = e.getBoundingClientRect(); return getComputedStyle(e).display !== "inline" && !["checkbox", "radio"].includes(e.type) && r.height < 40; }).map((e) => name(e) + " " + Math.round(e.getBoundingClientRect().height) + "px"), "Controls under 40px high on a phone");
  say(controls.filter((e) => e.matches("input,select,textarea") && !e.labels?.length && !e.getAttribute("aria-label") && !e.getAttribute("aria-labelledby")).map(name), "Fields without a label");
  say(controls.filter((e) => e.matches("button,a") && !(e.innerText || e.getAttribute("aria-label") || e.querySelector("img[alt]:not([alt='']),svg[aria-label],title") || "")).map((e) => e.outerHTML.slice(0, 60)), "Controls without a name");
  say(controls.filter((e) => e.matches("a") && (e.getAttribute("href") === "#" || (/^#./.test(e.getAttribute("href")) && !document.getElementById(e.getAttribute("href").slice(1))))).map((e) => name(e) + " " + e.getAttribute("href")), "Links that lead nowhere");
  say([...document.images].filter((i) => i.complete && !i.naturalWidth).map((i) => i.getAttribute("src")), "Pictures that do not load");
  say([...document.images].filter((i) => !i.hasAttribute("alt")).map((i) => i.getAttribute("src")), "Pictures without alt text");
  const flat = (e) => { const s = getComputedStyle(e), back = behind(e), around = e.parentElement && behind(e.parentElement); return back && around && parseFloat(s.borderTopWidth) === 0 && s.boxShadow === "none" && s.textDecorationLine === "none" && back.every((v, i) => Math.abs(v - around[i]) < 6); };
  say(controls.filter((e) => e.matches("form button:not([type=button]):not([type=reset]),form input[type=submit]") && (e.innerText || "").trim().length > 3 && flat(e)).map(name), "Form buttons that look like plain text");
  const lines = words.flatMap((e) => [...e.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim()).flatMap((n) => { const r = document.createRange(); const t = n.textContent; r.setStart(n, t.length - t.trimStart().length); r.setEnd(n, t.trimEnd().length); return [...r.getClientRects()].filter((b) => b.width > 2 && b.height > 2).map((b) => ({ e, b })); })).slice(0, 700);
  const clash = [], floats = (e) => { for (let n = e; n; n = n.parentElement) if (["fixed", "sticky"].includes(getComputedStyle(n).position)) return true; return false; };
  for (let i = 0; i < lines.length; i++) for (let j = i + 1; j < lines.length; j++) {
    const a = lines[i], c = lines[j]; if (a.e === c.e || a.e.contains(c.e) || c.e.contains(a.e)) continue;
    const high = Math.min(a.b.bottom, c.b.bottom) - Math.max(a.b.top, c.b.top), apart = Math.max(a.b.left, c.b.left) - Math.min(a.b.right, c.b.right);
    // Inline parts of one sentence stand close on purpose.
    const sentence = a.e.parentElement === c.e.parentElement && [a.e, c.e].every((e) => getComputedStyle(e).display === "inline") && getComputedStyle(a.e.parentElement).display === "block";
    if (high > Math.min(a.b.height, c.b.height) * 0.5 && apart < 3 && !sentence && !floats(a.e) && !floats(c.e)) clash.push(name(a.e) + " and " + name(c.e));
  }
  say(clash, "Texts that touch or cover each other");
  const fields = shown.filter((e) => e.matches("input:not([type=checkbox]):not([type=radio]):not([type=hidden]),select,textarea")).map((e) => ({ e, b: e.getBoundingClientRect() }));
  say(fields.filter(({ e, b }) => lines.some((l) => !e.contains(l.e) && !floats(l.e) && Math.min(l.b.bottom, b.bottom) - Math.max(l.b.top, b.top) > l.b.height * 0.5 && l.b.right <= b.left + 1 && b.left - l.b.right < 4)).map(({ e }) => name(e)), "Fields that touch the text beside them");
  say(shown.filter((e) => { const p = e.parentElement, s = getComputedStyle(p); return p !== document.body && !e.closest("svg") && getComputedStyle(e).position === "static" && s.overflowX === "visible" && s.display !== "inline" && parseFloat(getComputedStyle(e).marginRight) >= 0 && e.getBoundingClientRect().right > p.getBoundingClientRect().right + 2; }).map(name), "Parts wider than the box they are in");
  const copy = document.body.innerText;
  say((copy.match(/[^.\n]*\b(tabular|typeface|Geist|monospace|contrast ratio|design system|colou?r alone|pglite|local database)\b[^.\n]*/gi) ?? []).map((t) => '"' + t.trim().slice(0, 90) + '"'), "Texts about how the page is made, which visitors do not need");
  say((copy.match(/[^.\n]*\w\s*\u2014\s*\w[^.\n]*/g) ?? []).map((t) => '"' + t.trim().slice(0, 60) + '"'), "Sentences with an em dash, to be rewritten");
  say([...document.querySelectorAll("a[href]")].map((a) => a.getAttribute("href")).filter((h) => /(@|\/\/)([\w-]+\.)*(example(\.(com|org|net))?|test|invalid)([/?#]|$)/i.test(h)), "Links to addresses that do not exist");
  const headings = document.querySelectorAll("h1").length; if (headings !== 1) out.push("The page has " + headings + " h1 headings. It needs one.");

  let css = ""; for (const sheet of document.styleSheets) try { css += [...sheet.cssRules].map((r) => r.cssText).join(" "); } catch {}
  css = css.replaceAll(String.fromCharCode(92), "");
  const used = [...new Set(all.flatMap((e) => [...e.classList]))], bare = used.filter((c) => !css.includes("." + c));
  const styled = css.length > 200 && bare.length <= used.length / 2;
  if (!styled) out.push("The page has no working styles: " + bare.length + " of " + used.length + " class names have none");
  const first = getComputedStyle(document.body).fontFamily.split(",")[0].replaceAll('"', "").trim(), faces = [...document.fonts], loaded = [...new Set(faces.filter((f) => f.status === "loaded").map((f) => f.family.replaceAll('"', "")))];
  if (faces.length && !loaded.includes(first)) out.push('Text uses the font "' + first + '", which is not one of the loaded fonts (' + (loaded.join(", ") || "none loaded") + "). Check the font variables in the CSS.");
  return { out, styled, note: "page height " + document.documentElement.scrollHeight + "px, font " + first + ", " + controls.length + " controls, title " + JSON.stringify(document.title) };
}

// Words on a picture have no background colour to read. So the words are made see-through, and what stands behind them is photographed.
function hideWords() {
  const style = document.createElement("style"); style.id = "behind-words";
  style.textContent = "*,*::before,*::after{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;transition:none!important;pointer-events:auto!important}";
  const lines = [], walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n && lines.length < 300; n = walker.nextNode()) {
    const e = n.parentElement, text = n.textContent.trim(); if (!text || ["SCRIPT", "STYLE", "NOSCRIPT"].includes(e.tagName) || e.closest("[disabled],[aria-disabled=true]")) continue;
    let see = 1; for (let p = e; p; p = p.parentElement) see *= Number(getComputedStyle(p).opacity);
    if (see < 0.9 || getComputedStyle(e).visibility === "hidden") continue;
    const r = document.createRange(); r.selectNodeContents(n);
    for (const b of r.getClientRects()) if (b.width > 4 && b.height > 4 && b.top >= 0 && b.left >= 0 && b.bottom <= innerHeight && b.right <= innerWidth) lines.push({ e, text: text.replace(/\s+/g, " ").slice(0, 40), colour: getComputedStyle(e).color, x: b.left, y: b.top, w: b.width, h: b.height });
  }
  document.head.append(style);
  // A line under a panel or a fixed bar is not being read, so it is left out.
  return lines.filter((l) => { const top = document.elementFromPoint(l.x + l.w / 2, l.y + l.h / 2); return top && (top === l.e || l.e.contains(top) || top.contains(l.e)); }).map(({ e, ...l }) => l);
}
async function behindWords({ lines, picture }) {
  const img = new Image(); img.src = "data:image/png;base64," + picture; await img.decode();
  const pen = Object.assign(document.createElement("canvas"), { width: img.width, height: img.height }).getContext("2d", { willReadFrequently: true });
  const light = (d, i) => [0.2126, 0.7152, 0.0722].reduce((sum, share, k) => { const x = d[i + k] / 255; return sum + share * (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4); }, 0);
  return lines.map((l) => {
    pen.fillStyle = l.colour; pen.fillRect(0, 0, 1, 1); const ink = light(pen.getImageData(0, 0, 1, 1).data, 0);
    pen.drawImage(img, 0, 0); const d = pen.getImageData(Math.round(l.x), Math.round(l.y), Math.max(1, Math.round(l.w)), Math.max(1, Math.round(l.h))).data;
    let lost = 0; for (let i = 0; i < d.length; i += 4) { const b = light(d, i); if ((Math.max(ink, b) + 0.05) / (Math.min(ink, b) + 0.05) < 3) lost++; }
    return { text: l.text, y: Math.round(l.y), share: Math.round((lost * 400) / d.length) };
  }).filter((l) => l.share >= 12);
}

let styled = true;
for (const [screen, width, height] of [["phone", 393, 852], ["wide", 1280, 800]]) {
  const page = await browser.newPage({ viewport: { width, height } });
  page.setDefaultTimeout(6000);
  page.on("pageerror", (e) => add("Error in the page: " + String(e).slice(0, 220)));
  page.on("response", (r) => { if (r.status() >= 400 && !r.url().endsWith("favicon.ico")) add(r.status() + " for " + r.url().replace(base, "")); });
  page.on("requestfailed", (r) => { if (!/ERR_ABORTED/.test(r.failure()?.errorText ?? "")) add("Could not load " + r.url().slice(0, 120)); });
  try {
    await page.goto(base + path, { waitUntil: "load", timeout: 20000 });
    if (screen === "phone" || !steps.length) await page.waitForTimeout(400);
    if (screen === "wide") for (const s of steps) {
      const label = [s.do, s.target, s.value].filter(Boolean).join(" | ");
      try {
        const find = async (...options) => { const until = Date.now() + 5000; for (;;) { for (const o of options) for (const e of await o.all()) if (await e.isVisible()) return e; if (Date.now() > until) throw new Error("not found on the page"); await page.waitForTimeout(150); } };
        if (s.do === "open") await page.goto(base + (s.target.startsWith("/") ? s.target : "/" + s.target));
        else if (s.do === "reload") await page.reload();
        else if (s.do === "see") await find(page.getByText(s.target));
        else if (s.do === "not see") { await page.waitForTimeout(800); if ((await page.innerText("body")).includes(s.target)) throw new Error("it is still on the page"); }
        else if (s.do === "fill") { const field = page.locator("input,select,textarea,[contenteditable]"); const e = await find(page.getByLabel(s.target, { exact: true }).and(field), page.getByLabel(s.target).and(field), page.getByPlaceholder(s.target), page.locator("[name=" + JSON.stringify(s.target) + "]")); if (await e.evaluate((x) => x.tagName === "SELECT")) await e.selectOption(s.value ?? ""); else await e.fill(s.value ?? ""); }
        else if (s.do === "click") { await (await find(page.getByRole("button", { name: s.target, exact: true }), page.getByRole("link", { name: s.target, exact: true }), page.getByRole("button", { name: s.target }), page.getByRole("link", { name: s.target }), page.getByLabel(s.target), page.getByText(s.target))).click(); await page.waitForTimeout(700); }
        done.push("ok: " + label);
      } catch (e) {
        done.push("FAILED: " + label + ". " + String(e.message).split("\n")[0].slice(0, 160));
        add("Using the app failed at: " + label);
        notes.push("Page text then: " + (await page.innerText("body").catch(() => "")).replace(/\s+/g, " ").slice(0, 700));
        break;
      }
    }
    // Scrolling down starts whatever appears on scroll, so it can be measured.
    await page.evaluate(async () => { for (let y = 0; y < Math.min(document.documentElement.scrollHeight, 20000); y += innerHeight / 2) { scrollTo({ top: y, behavior: "instant" }); await new Promise((r) => setTimeout(r, 60)); } await new Promise((r) => setTimeout(r, 500)); scrollTo({ top: 0, behavior: "instant" }); await new Promise((r) => setTimeout(r, 300)); });
    const m = await page.evaluate(measure, screen === "phone");
    styled &&= m.styled; notes.push(screen + ": " + m.note);
    for (const p of m.out) if (!problems.includes("Phone: " + p)) add((screen === "phone" ? "Phone: " : "Wide: ") + p);
    await page.waitForTimeout(150);
    const lines = await page.evaluate(hideWords), picture = (await page.screenshot({ type: "png" })).toString("base64");
    await page.evaluate(() => document.getElementById("behind-words")?.remove());
    const sheet = await browser.newPage(), covered = await sheet.evaluate(behindWords, { lines, picture }); await sheet.close();
    if (covered.length) add((screen === "phone" ? "Phone: " : "Wide: ") + "Words that are lost against what is behind them: " + covered.slice(0, 5).map((l) => '"' + l.text + '" at ' + l.y + "px from the top, " + l.share + "% of its place has too little contrast").join(", ") + ". Measured from the real screen. Move the words to a calm part, or move the picture");
    await page.waitForTimeout(50);
    shots[screen] = (await page.screenshot({ type: "jpeg", quality: 72 })).toString("base64");
  } catch (e) { add("The page did not open: " + String(e.message).split("\n")[0].slice(0, 200)); styled = false; }
  await page.close();
}
await browser.close();
// Leaving earlier would cut the pictures short.
process.stdout.write(JSON.stringify({ problems, done, notes, styled, shots }), () => process.exit(0));
`;
