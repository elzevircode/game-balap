// The single-file edition maps local assets to in-memory URLs.
export function asset(path) {
  return window.apexFiles?.[path.replace(/^\.\//, '')] || path
}
