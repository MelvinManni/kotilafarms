// Remembered open or collapsed state of the desktop rail; a store that throws (private mode) means open
export const RAIL_KEY = "kotila.rail";

type Store = Pick<Storage, "getItem" | "setItem">;

export function readRailCollapsed(store: Store | undefined): boolean {
  try {
    return store?.getItem(RAIL_KEY) === "collapsed";
  } catch {
    return false;
  }
}

export function writeRailCollapsed(store: Store | undefined, collapsed: boolean): void {
  try {
    store?.setItem(RAIL_KEY, collapsed ? "collapsed" : "open");
  } catch {
    return;
  }
}
