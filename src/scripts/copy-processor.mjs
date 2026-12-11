import { copyFileSync } from "node:fs";

copyFileSync("./node_modules/spessasynth_lib/dist/spessasynth_processor.min.js", "./public/spessasynth_processor.min.js");
console.log("processor copied");
