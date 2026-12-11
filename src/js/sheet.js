import "opensheetmusicdisplay";
import { Player } from "./player.js";

let player;
let osmd;
let pendingCues = [];

function loadScore(data) {
	// 清掉舊的 player 和舊的譜面
	if (player) player.dispose();
	document.getElementById("osmdContainer").innerHTML = "";

	osmd = new opensheetmusicdisplay.OpenSheetMusicDisplay("osmdContainer", {
		// set options here
		autoResize: true,
		align: "Center",
		backend: "svg",
		drawCredits: false,
		drawComposer: false,
		drawLyricist: false,
		drawTitle: true,
		drawFromMeasureNumber: 1,
		drawUpToMeasureNumber: Number.MAX_SAFE_INTEGER, // draw all measures, up to the end of the sample
		followCursor: true,
	});
	osmd.zoom = zoom;
	osmd.load(data).then(function () {
		window.osmd = osmd; // give access to osmd object in Browser console, e.g. for osmd.setOptions()
		//console.log("e.target.result: " + e.target.result);
		osmd.Zoom = zoom;
		osmd.render();
		let cursorsOptions = [
			{ type: 0, color: "#33e02f", alpha: 0.5, follow: true },
			{ type: 3, color: "#ff5454", alpha: 0.1, follow: false },
		];
		osmd.setOptions({ cursorsOptions: cursorsOptions });
		osmd.enableOrDisableCursors(true);
		player = new Player(osmd);
		player.setCues(pendingCues);
		player.getOSMDInfo();
		player.parserOSMDcursor();
		player.showStepHint(); // 新增：亮出第 0 步
		osmd.render();
	});
}

async function fetchCues(url) {
	try {
		const res = await fetch(url);
		if (!res.ok) return [];
		const data = await res.json(); // 不存在時 dev server 回 HTML，這裡會丟錯被接住
		return Array.isArray(data) ? data : [];
	} catch {
		return [];
	}
}

export function handleFileSelect(evt) {
	pendingCues = [];

	var file = evt.target.files[0];
	var reader = new FileReader();
	reader.onload = (e) => loadScore(e.target.result);

	if (file.name.match(/\.mxl$/i)) reader.readAsBinaryString(file);
	else reader.readAsText(file);
}

export async function loadScoreFromUrl(url) {
	pendingCues = await fetchCues(url.replace(/\.(xml|musicxml|mxl)$/i, ".cues.json"));

	const res = await fetch(url);
	if (/\.mxl$/i.test(url)) {
		// mxl 是 zip，要轉成 binary string 給 OSMD
		const bytes = new Uint8Array(await res.arrayBuffer());
		let bin = "";
		for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
		loadScore(bin);
	} else {
		loadScore(await res.text());
	}
}

// ---zoom---
let zoom = Number(localStorage.getItem("sheetZoom")) || 1;

function showZoom() {
	document.getElementById("zoomValue").textContent = Math.round(zoom * 100) + "%";
}

function setZoom(z) {
	zoom = Math.min(2, Math.max(0.4, Math.round(z * 10) / 10));
	localStorage.setItem("sheetZoom", String(zoom));
	showZoom();
	if (!osmd) return;
	osmd.zoom = zoom;
	osmd.render();
	osmd.cursors?.forEach((c) => c.update?.()); // 重畫後把游標放回正確位置
}

document.getElementById("zoomOut").addEventListener("click", () => setZoom(zoom - 0.1));
document.getElementById("zoomIn").addEventListener("click", () => setZoom(zoom + 0.1));
showZoom();
