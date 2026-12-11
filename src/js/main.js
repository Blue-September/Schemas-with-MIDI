import { initSynth } from "./synth.js";
import { createPiano } from "./piano.js";
import { initMIDI } from "./midi.js";
import { initKeyboard } from "./keyboard.js";
import { handleFileSelect, loadScoreFromUrl } from "./sheet.js";
import { loadDocFor, clearDoc, loadWelcome, scoreUrl } from "./layout.js";
import { setView } from "./views.js";

// piano
await initSynth();
createPiano();
initKeyboard();
console.log("Piano Started");

// load midi
document.getElementById("midiBtn").addEventListener("click", async () => {
	await initMIDI();
});

document.getElementById("File").addEventListener("change", (e) => {
	scoreList.querySelector(".active")?.classList.remove("active");
	clearDoc();
	handleFileSelect(e);
	e.target.value = "";
});

// colored hint
const hintCb = document.getElementById("hintColorCb");
const applyHintColor = () => document.body.classList.toggle("hint-color", hintCb.checked);

hintCb.addEventListener("change", applyHintColor);
applyHintColor(); // 重新整理時，瀏覽器可能會還原勾選狀態，這裡同步一次

// scores
const SCORE_BASE = import.meta.env.BASE_URL + "score/";
const scoreList = document.getElementById("scoreList");

function selectScore(path, btn) {
	setView("score");
	scoreList.querySelector(".active")?.classList.remove("active");
	btn.classList.add("active");

	loadScoreFromUrl(scoreUrl(path));
	loadDocFor(path);
}

fetch(scoreUrl("index.json"))
	.then((r) => r.json())
	.then((groups) => {
		for (const g of groups) {
			const details = document.createElement("details"); // 原生的收合元件
			const summary = document.createElement("summary");
			summary.textContent = g.name;

			const ul = document.createElement("ul");
			for (const path of g.files) {
				const li = document.createElement("li");
				const btn = document.createElement("button");
				btn.type = "button";
				btn.textContent = path
					.split("/")
					.pop()
					.replace(/\.(xml|musicxml|mxl)$/i, "");
				btn.addEventListener("click", () => selectScore(path, btn));
				li.appendChild(btn);
				ul.appendChild(li);
			}

			details.append(summary, ul);
			scoreList.appendChild(details);
		}
	});

loadWelcome();
