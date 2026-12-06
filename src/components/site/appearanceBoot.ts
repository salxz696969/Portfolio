import { customAccentVars, HEX_COLOR } from "@/lib/accent";
import {
  ACCENTS,
  ACCENT_STORAGE_KEY,
  CUSTOM_ACCENT_STORAGE_KEY,
  DEV_LIGHT_FILL_PATTERN,
  DEV_LIGHT_FILL_STORAGE_KEY,
  THEME_STORAGE_KEY,
} from "@/lib/theme";

const customVars = Object.keys(customAccentVars("#000000"));
const devGrayBoot = process.env.NODE_ENV === "development" ? `
  try {
    var gray = localStorage.getItem(${JSON.stringify(DEV_LIGHT_FILL_STORAGE_KEY)});
    if (${DEV_LIGHT_FILL_PATTERN}.test(gray)) {
      d.style.setProperty("--dev-light-fill", gray);
      d.setAttribute("data-dev-light-fill", "");
    }
  } catch (e) {}
` : "";

/** Restore appearance synchronously before either React or the 3D scene runs. */
export const appearanceBoot = `
  try {
    var theme = localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});
    if (theme !== "light" && theme !== "dark") {
      theme = matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
    }
    d.dataset.theme = theme;
    var accent = localStorage.getItem(${JSON.stringify(ACCENT_STORAGE_KEY)});
    if (${JSON.stringify(ACCENTS)}.indexOf(accent) >= 0) d.dataset.accent = accent;
  } catch (e) { d.dataset.theme = "dark"; }
  try {
    var custom = JSON.parse(localStorage.getItem(${JSON.stringify(CUSTOM_ACCENT_STORAGE_KEY)}));
    var hex = ${HEX_COLOR};
    var triplet = /^\\d{1,3}( \\d{1,3}){2}$/;
    var names = ${JSON.stringify(customVars)};
    if (custom && typeof custom.color === "string" && hex.test(custom.color) && custom.vars &&
        names.every(function(name) {
          var value = custom.vars[name];
          return typeof value === "string" && (name.endsWith("-rgb") ? triplet : hex).test(value);
        })) {
      names.forEach(function(name) { d.style.setProperty(name, custom.vars[name]); });
      d.dataset.customAccent = custom.color;
      if (accent === "custom") d.dataset.accent = accent;
    }
  } catch (e) {}
  ${devGrayBoot}
`;
