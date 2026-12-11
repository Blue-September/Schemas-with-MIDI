import { stopScorePlayback } from "./sheet.js";
import { stopPuzzle } from "./puzzle.js";

const btn = document.getElementById("viewToggle");

export function setView(view) {
	const toPuzzle = view === "puzzle";
	if (toPuzzle === document.body.classList.contains("view-puzzle")) return; // 已經在那個畫面

	stopScorePlayback();
	stopPuzzle();

	document.body.classList.toggle("view-puzzle", toPuzzle);
	if (toPuzzle) document.body.classList.add("nav-collapsed"); // 收起導覽列，露出拼圖
	btn.textContent = toPuzzle ? "Back to scores" : "Puzzle";
	history.replaceState(null, "", toPuzzle ? "#puzzle" : location.pathname + location.search);
}

btn.addEventListener("click", () => setView(document.body.classList.contains("view-puzzle") ? "score" : "puzzle"));

if (location.hash === "#puzzle") setView("puzzle");
