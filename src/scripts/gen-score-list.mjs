import { readdirSync, writeFileSync } from "node:fs";

const dir = "./public/score";
const isScore = (f) => /\.(xml|musicxml|mxl)$/i.test(f);
const byName = (a, b) => a.localeCompare(b, "zh-Hant", { numeric: true });

const entries = readdirSync(dir, { withFileTypes: true });

// 每個子資料夾一組，檔案路徑是「資料夾/檔名」
const groups = entries
	.filter((e) => e.isDirectory())
	.map((e) => e.name)
	.sort(byName)
	.map((name) => ({
		name,
		files: readdirSync(`${dir}/${name}`)
			.filter(isScore)
			.sort(byName)
			.map((f) => `${name}/${f}`),
	}))
	.filter((g) => g.files.length > 0);

// 直接放在 score 底下的檔案
const loose = entries
	.filter((e) => e.isFile() && isScore(e.name))
	.map((e) => e.name)
	.sort(byName);
if (loose.length) groups.push({ name: "其他", files: loose });

writeFileSync(`${dir}/index.json`, JSON.stringify(groups, null, 2));
console.log(`score list: ${groups.length} groups, ${groups.reduce((n, g) => n + g.files.length, 0)} files`);
