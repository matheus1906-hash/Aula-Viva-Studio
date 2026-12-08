import fs from "node:fs";
import { Config } from "@remotion/cli/config";
Config.setVideoImageFormat("jpeg");
Config.setJpegQuality(95);
Config.setConcurrency(4);
// usa o Chromium já instalado na máquina, se houver (evita baixar outro navegador)
const CHROME = process.env.REMOTION_CHROME || "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell";
if (fs.existsSync(CHROME)) Config.setBrowserExecutable(CHROME);
