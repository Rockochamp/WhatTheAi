// The site's own list of words a name may not contain (js/common/blocklist.js),
// for tests that check real names against it. The file is a plain script that
// pages load with a <script> tag, so it is read rather than imported.
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("../../js/common/blocklist.js", import.meta.url), "utf8");
/** @type {string[]} */
export const SITE_BLOCKLIST = new Function(`${source}\n; return offensiveWords;`)();
