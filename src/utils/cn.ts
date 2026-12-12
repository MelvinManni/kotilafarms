// Class-name merge for Tailwind, taught our theme's type steps, shadows and easings so they aren't mistaken for colours
import { createCn } from "cn/config";

const TYPE_STEPS = ["title-1", "title-2", "title-3", "title-4", "title-5", "title-6", "page-title", "label", "copy", "body", "body-dense", "caption", "small"];
// Old step names, kept as aliases until the screens pass (projects 2 to 4)
const OLD_TYPE_STEPS = ["body-lg", "title", "figure", "title-lg", "display-sm", "figure-xl", "display", "display-xl"];
const SHADOWS = ["control", "selected", "float", "soft-sm", "soft-lg", "drawer", "card-hover", "modal-dark", "hero", "table-header", "glass-ring"];
const OLD_SHADOWS = ["raise", "glass", "modal", "primary", "focus", "tabbar", "seg"];

export const cn = createCn({
  extend: {
    classGroups: {
      "font-size": [{ text: [...TYPE_STEPS, ...OLD_TYPE_STEPS] }],
      shadow: [{ shadow: [...SHADOWS, ...OLD_SHADOWS] }],
      tracking: [{ tracking: ["micro", "micro-snug"] }],
      ease: [{ ease: ["out-strong", "in-out-strong", "emphasized", "drawer", "ambient-in", "ambient-out"] }],
      animate: [{ animate: ["shake", "breathe", "sharpen-in", "spin-slow", "progress"] }],
      blur: [{ blur: ["card", "pill", "glass", "bar"] }],
      rounded: [{ rounded: ["5xl"] }],
    },
  },
});
