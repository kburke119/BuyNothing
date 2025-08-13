export const ROTATION_ENABLED = process.env.ROTATION_ENABLED === "true";
export const CORE_SET_SIZE = Number(process.env.CORE_SET_SIZE || 150);
export const ROTATION_CRON = process.env.ROTATION_CRON || "0 6 * * *"; // daily 6am
export const ROTATION_STRATEGY = process.env.ROTATION_STRATEGY || "random"; // or "weighted"
export const ALWAYS_ACTIVE_IDS = process.env.ALWAYS_ACTIVE_IDS ? 
  process.env.ALWAYS_ACTIVE_IDS.split(',').map(id => parseInt(id.trim())).filter(Boolean) : [];
export const SHOW_ALL_PRODUCTS = process.env.SHOW_ALL_PRODUCTS === "true";

// Image proxy configuration
export const IMAGE_DEFAULT_FMT = process.env.IMAGE_DEFAULT_FMT || "webp";
export const IMAGE_DEFAULT_Q = Number(process.env.IMAGE_DEFAULT_Q || 72);
export const IMAGE_ALLOWED_WIDTHS = process.env.IMAGE_ALLOWED_WIDTHS ? 
  process.env.IMAGE_ALLOWED_WIDTHS.split(',').map(w => parseInt(w.trim())).filter(Boolean) : 
  [384, 640, 1024, 1280];