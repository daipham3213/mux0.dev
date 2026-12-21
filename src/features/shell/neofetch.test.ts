import { describe, expect, it } from "vite-plus/test";
import { markPixels } from "./neofetch.tsx";

describe("neofetch mark", () => {
  it("turns half blocks into pixels: █ both rows, ▀ top, ▄ bottom", () => {
    expect(markPixels(["█▀", "▄ "])).toEqual([
      [0, 0],
      [0, 1],
      [1, 0],
      [0, 3],
    ]);
  });
});
