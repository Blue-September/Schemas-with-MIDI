import { noteOn, noteOff } from "./synth.js";

const piano = document.getElementById("piano");

const WHITE_NOTES = [0, 2, 4, 5, 7, 9, 11];

const BLACK_NOTES = [
	{ pitch: 1, left: "11%" },
	{ pitch: 3, left: "25%" },
	{ pitch: 6, left: "54%" },
	{ pitch: 8, left: "68%" },
	{ pitch: 10, left: "82%" },
];

const keyMap = new Map();
const labelMap = new Map();

export function createPiano() {
	piano.innerHTML = "";
	labelMap.clear();

	// A0 ~ C8
	for (let octave = 0; octave < 8; octave++) {
		createOctave(octave);
	}

	// 最後高音 C8
	createLastC();
}

function createOctave(octave) {
	const octaveDiv = document.createElement("div");
	octaveDiv.className = "octave";

	// 白鍵
	WHITE_NOTES.forEach((pitch) => {
		const note = octave * 12 + pitch + 12;
		const key = document.createElement("div");
		key.className = "white-key";
		bindKey(key, note);
		octaveDiv.appendChild(key);
		keyMap.set(note, key);
	});

	// 黑鍵
	BLACK_NOTES.forEach((item) => {
		const note = octave * 12 + item.pitch + 12;
		const key = document.createElement("div");
		key.className = "black-key";
		key.style.left = item.left;
		bindKey(key, note);
		octaveDiv.appendChild(key);
		keyMap.set(note, key);
	});

	piano.appendChild(octaveDiv);
}

function createLastC() {
	const key = document.createElement("div");
	key.className = "white-key";
	bindKey(key, 108);
	piano.appendChild(key);
	keyMap.set(108, key);
}

function bindKey(key, note) {
	// 琴鍵上的指示文字
	const label = document.createElement("span");
	label.className = "key-label";
	key.appendChild(label);
	labelMap.set(note, label);

	key.addEventListener("mousedown", () => {
		playNote(note);
	});

	key.addEventListener("mouseup", () => {
		stopNote(note);
	});

	key.addEventListener("mouseleave", () => {
		stopNote(note);
	});
}

export function playNote(note, velocity = 64, hand = "R", channel = 0) {
	const key = keyMap.get(note);
	if (key) key.classList.add(hand === "L" ? "leftActive" : "rightActive");
	noteOn(note, velocity, channel);
}

export function stopNote(note, channel = 0) {
	noteOff(note, channel);
	const key = keyMap.get(note);
	if (key) key.classList.remove("rightActive", "leftActive");
}

export function setIndicator(note, text, hand) {
	const label = labelMap.get(note);
	const key = keyMap.get(note);
	if (!label || !key) return;
	label.textContent = text;
	label.classList.add("show");
	label.classList.remove("hand-R", "hand-L");
	label.classList.add("hand-" + hand);
	key.classList.remove("hint-R", "hint-L");
	key.classList.add("hint-" + hand);
}

export function clearIndicator(note) {
	const label = labelMap.get(note);
	const key = keyMap.get(note);
	if (!label || !key) return;
	label.textContent = "";
	label.classList.remove("show", "hand-R", "hand-L");
	key.classList.remove("hint-R", "hint-L");
}

export function clearAllIndicators() {
	labelMap.forEach((_, note) => clearIndicator(note));
}

const fxLayer = document.getElementById("fxLayer");
const fxTimers = new Set();

const FX_MAX_H = 200; // 色塊最高 (px)
const FX_RISE = 100; // 放開後再往上飄多少 (px)
const FX_FADE_MS = 1200; // 淡出時間

// holdMs：按住多久；fullPx：按住期間「理想」長度（超過 FX_MAX_H 會被限制）
export function fxPlay(note, hand, holdMs, fullPx) {
	const key = keyMap.get(note);
	if (!key || fullPx <= 0) return;

	const r = key.getBoundingClientRect(); // 所有琴鍵上緣在同一條線上
	const capPx = Math.min(fullPx, FX_MAX_H);
	const growMs = holdMs * (capPx / fullPx); // 長到上限就停，成長速度固定

	const bar = document.createElement("div");
	bar.className = "fx-bar fx-" + hand;
	bar.style.left = r.left + "px";
	bar.style.width = r.width + "px";
	bar.style.bottom = window.innerHeight - r.top + "px";
	bar.style.height = "0px";
	bar.style.transition = `height ${growMs}ms linear, ` + `transform ${FX_FADE_MS}ms ease-out, opacity ${FX_FADE_MS}ms ease-out`;
	fxLayer.appendChild(bar);

	void bar.offsetHeight; // 強制 reflow，後面的改動才會有動畫
	bar.style.height = capPx + "px";

	// 放開：整塊往上飄並淡出，之後移除
	const t1 = setTimeout(() => {
		fxTimers.delete(t1);
		bar.style.transform = `translateY(-${FX_RISE}px)`;
		bar.style.opacity = "0";
		const t2 = setTimeout(() => {
			fxTimers.delete(t2);
			bar.remove();
		}, FX_FADE_MS + 50);
		fxTimers.add(t2);
	}, holdMs);
	fxTimers.add(t1);
}

export function fxClear() {
	fxTimers.forEach(clearTimeout);
	fxTimers.clear();
	fxLayer.innerHTML = "";
}
