import "../css/puzzle.css";
import { playNote, stopNote, setIndicator, clearIndicator, clearAllIndicators, fxPlay, fxClear } from "./piano.js";

const BASE = import.meta.env.BASE_URL;
const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const CIRCLED = ["①", "②", "③", "④", "⑤", "⑥", "⑦"];
const KEY_NAMES = ["C", "D♭", "D", "E♭", "E", "F", "F♯", "G", "A♭", "A", "B♭", "B"];
const TONIC = 60; // C4
const VELOCITY = 96;
const FX_PX_PER_BEAT = 60; // 色塊長度，跟樂譜播放一致
const TILE_PX_PER_BEAT = 56; // 軌道上方塊的寬度

const $ = (id) => document.getElementById(id);
const bankEl = $("bankList");
const trackEl = $("puzzleTrack");
const playBtn = $("puzzlePlay");
const stopBtn = $("puzzleStop");
const clearBtn = $("puzzleClear");
const keySel = $("puzzleKey");
const tempoEl = $("puzzleTempo");
const tempoVal = $("puzzleTempoVal");
const loopCb = $("puzzleLoop");

let sequence = []; // 軌道上的片段（依序）
let timers = [];
let playing = false;

KEY_NAMES.forEach((name, i) => keySel.add(new Option(name, i)));

const pitchOf = (n, key) => TONIC + key + MAJOR[n.deg - 1] + (n.alt ?? 0) + 12 * (n.oct ?? 0);

function degreeLine(frag, hand) {
	return frag.notes
		.filter((n) => n.hand === hand)
		.sort((a, b) => a.t - b.t)
		.map((n) => CIRCLED[n.deg - 1])
		.join("");
}

function makeCard(frag, cls) {
	const el = document.createElement("button");
	el.type = "button";
	el.className = cls;
	el.style.setProperty("--hue", frag.hue);

	const name = document.createElement("div");
	name.className = "card-name";
	name.textContent = frag.name;

	const r = document.createElement("div");
	r.className = "card-line";
	r.textContent = "R " + degreeLine(frag, "R");

	const l = document.createElement("div");
	l.className = "card-line";
	l.textContent = "L " + degreeLine(frag, "L");

	el.append(name, r, l);
	return el;
}

async function loadFragments() {
	let groups = [];
	try {
		const res = await fetch(BASE + "schemas/fragments.json");
		groups = await res.json(); // 檔案不存在時 dev server 回 HTML，這裡會丟錯被接住
	} catch {
		/* 沒有片段檔 */
	}

	if (!Array.isArray(groups) || groups.length === 0) {
		bankEl.textContent = "No fragments found.";
		return;
	}

	groups.forEach((g, gi) => {
		const title = document.createElement("h3");
		title.textContent = g.family;
		bankEl.appendChild(title);

		for (const f of g.fragments ?? []) {
			f.hue = (gi * 67) % 360; // 每個 family 一個顏色
			const card = makeCard(f, "frag");
			card.addEventListener("click", () => {
				stop();
				sequence.push(f);
				renderTrack();
			});
			bankEl.appendChild(card);
		}
	});
}

function renderTrack() {
	trackEl.innerHTML = "";
	sequence.forEach((f, i) => {
		const tile = makeCard(f, "tile");
		tile.style.minWidth = Math.max(96, f.beats * TILE_PX_PER_BEAT) + "px";
		tile.title = "Click to remove";
		tile.setAttribute("aria-label", "Remove " + f.name);
		tile.addEventListener("click", () => {
			stop();
			sequence.splice(i, 1);
			renderTrack();
		});
		trackEl.appendChild(tile);
	});
}

function highlight(i) {
	trackEl.querySelector(".playing")?.classList.remove("playing");
	trackEl.children[i]?.classList.add("playing");
}

function play() {
	if (sequence.length === 0) return;
	stop();
	playing = true;

	const msBeat = 60000 / Number(tempoEl.value);
	const key = Number(keySel.value);
	let offset = 0; // 目前片段的起點（拍）

	sequence.forEach((f, i) => {
		timers.push(setTimeout(() => highlight(i), offset * msBeat));

		for (const n of f.notes) {
			const pitch = pitchOf(n, key);
			const onMs = (offset + n.t) * msBeat;
			const durMs = n.dur * msBeat;

			timers.push(
				setTimeout(() => {
					playNote(pitch, VELOCITY, n.hand);
					setIndicator(pitch, CIRCLED[n.deg - 1], n.hand);
					fxPlay(pitch, n.hand, durMs, n.dur * FX_PX_PER_BEAT);
				}, onMs),
				setTimeout(() => {
					stopNote(pitch);
					clearIndicator(pitch);
				}, onMs + durMs),
			);
		}
		offset += f.beats;
	});

	// 結尾：循環就重新開始，否則停止
	timers.push(setTimeout(() => (loopCb.checked ? play() : stop()), offset * msBeat));
}

function stop() {
	if (!playing) return;
	timers.forEach(clearTimeout);
	timers = [];
	for (let i = 0; i < 128; i++) stopNote(i);
	clearAllIndicators();
	fxClear();
	trackEl.querySelector(".playing")?.classList.remove("playing");
	playing = false;
}

export function stopPuzzle() {
	stop();
}

playBtn.addEventListener("click", play);
stopBtn.addEventListener("click", stop);
clearBtn.addEventListener("click", () => {
	stop();
	sequence = [];
	renderTrack();
});
tempoEl.addEventListener("input", () => (tempoVal.textContent = tempoEl.value));

loadFragments();
