import { test } from "node:test";
import assert from "node:assert/strict";
import { mergeById } from "./sync-merge";

test("speeches recorded only in this browser survive a sync with the account", () => {
  const cloud = [{ id: "a", word: "lucid" }, { id: "b", word: "terse" }];
  const local = [{ id: "b", word: "terse" }, { id: "c", word: "candid" }];
  assert.deepEqual(mergeById(cloud, local).map((x) => x.id), ["a", "b", "c"]);
});

test("an empty account never wipes this browser's speeches", () => {
  assert.equal(mergeById([], [{ id: "x" }, { id: "y" }]).length, 2);
});
