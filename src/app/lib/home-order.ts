// The API returns catalogue/search order. Unpinned records keep that order.
export function homeOrder<T extends { homeOrder?: number | null }>(items: T[]) {
  return [...items].sort((a, b) => (a.homeOrder ?? Infinity) - (b.homeOrder ?? Infinity));
}
