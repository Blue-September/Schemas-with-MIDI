import { marked } from "marked";
import DOMPurify from "dompurify";

const docContent = document.getElementById("docContent");

document.getElementById("navToggle").addEventListener("click", () => {
	document.body.classList.toggle("nav-collapsed");
});
// --- popup ---
const docToggle = document.getElementById("docToggle");

function setDocOpen(open) {
	document.body.classList.toggle("doc-open", open);
	docToggle.setAttribute("aria-expanded", String(open));
	docToggle.setAttribute("aria-label", open ? "Close README" : "Open README");
	docToggle.textContent = open ? "✕" : "💡";
}

docToggle.addEventListener("click", () => setDocOpen(!document.body.classList.contains("doc-open")));

window.addEventListener("keydown", (e) => {
	if (e.key === "Escape") setDocOpen(false);
});

// 第一次造訪：自動開一次，之後記住已經看過
if (!localStorage.getItem("readmeSeen")) {
	setDocOpen(true);
	localStorage.setItem("readmeSeen", "1");
}

// ++--
let docFont = Number(localStorage.getItem("docFont")) || 15;
function applyDocFont() {
	docContent.style.setProperty("--doc-font", docFont + "px");
	localStorage.setItem("docFont", String(docFont));
}
document.getElementById("docFontDown").addEventListener("click", () => {
	docFont = Math.max(11, docFont - 1);
	applyDocFont();
});
document.getElementById("docFontUp").addEventListener("click", () => {
	docFont = Math.min(24, docFont + 1);
	applyDocFont();
});
applyDocFont();

// ---- Markdown ----
export function renderMarkdown(text) {
	docContent.innerHTML = DOMPurify.sanitize(marked.parse(text));
}

const BASE = import.meta.env.BASE_URL;
const SCORE_BASE = BASE + "score/";

export const scoreUrl = (path) => SCORE_BASE + path.split("/").map(encodeURIComponent).join("/");

let docReq = 0; // 請求編號，避免快速切換時舊的回應蓋掉新的

export function clearDoc() {
	docReq++;
	docContent.innerHTML = "";
}

// 只負責讀取：成功回傳文字，失敗回傳 null
async function fetchMd(url) {
	try {
		const res = await fetch(url);
		if (!res.ok) return null;

		// Vite dev server 對不存在的檔案會回傳 index.html（狀態 200），要擋掉
		const type = res.headers.get("content-type") ?? "";
		if (type.includes("text/html")) return null;

		const text = await res.text();
		if (/^\s*<!doctype html/i.test(text)) return null;
		return text;
	} catch {
		return null;
	}
}

async function loadDocFromUrl(url) {
	const myReq = ++docReq;
	docContent.innerHTML = "";

	let text = await fetchMd(url);
	if (myReq !== docReq) return; // 已經切到別份，丟棄

	if (text === null) {
		text = await fetchMd(SCORE_BASE + "wip.md"); // 找不到，改讀 wip.md
		if (myReq !== docReq) return;
	}

	if (text !== null) renderMarkdown(text);
}

export function loadDocFor(scorePath) {
	const mdPath = scorePath.replace(/\.(xml|musicxml|mxl)$/i, ".md");
	return loadDocFromUrl(scoreUrl(mdPath));
}

export function loadWelcome() {
	return loadDocFromUrl(SCORE_BASE + "welcome.md");
}
