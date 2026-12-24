import { expect, it } from "vite-plus/test";
import { cvText } from "./cv-text.ts";

it("joins bodies and writes links out", () => {
  expect(
    cvText([
      "# A\n[Read on X](https://x.test/a)",
      "[x.test/b](https://www.x.test/b)\n[me@x.test](mailto:me@x.test)",
    ]),
  ).toBe("# A\nRead on X <https://x.test/a>\n\nhttps://www.x.test/b\nme@x.test\n");
});
