import { expect, it } from "vite-plus/test";
import { unwrap } from "./markdown.ts";

it("joins soft-wrapped paragraphs and list items, keeps structure", () => {
  const body = [
    "# Title",
    "Sub line",
    "",
    "first part",
    "second part",
    "",
    "- item one",
    "  continues",
    "- item two",
    "1. numbered",
  ].join("\n");
  expect(unwrap(body)).toEqual([
    "# Title",
    "Sub line",
    "",
    "first part second part",
    "",
    "- item one continues",
    "- item two",
    "1. numbered",
  ]);
});
