import { test } from "node:test";
import assert from "node:assert/strict";
import { createPreview, mergeHistory } from "../src/conversation.js";

test("sample rooms and sessions are isolated", () => {
  const a = createPreview();
  const b = createPreview();
  const sample = b.read("general").messages;
  const other = a.read("random").messages;
  a.send("general", " test ");
  assert.equal(a.read("general").messages.at(-1).text, "test");
  assert.deepEqual(a.read("random").messages, other);
  assert.deepEqual(b.read("general").messages, sample);
  assert.equal(a.read("general").messages.length, sample.length + 1);
});

test("ignore empty messages and cap a message at 500 characters", () => {
  const preview = createPreview();
  const count = preview.read("javascript").messages.length;
  preview.send("javascript", "   ");
  preview.send("javascript", "a".repeat(600));
  const messages = preview.read("javascript").messages;
  assert.equal(messages.length, count + 1);
  assert.equal(messages.at(-1).text.length, 500);
});

test("history arriving late keeps new messages without duplicating saved ones", () => {
  const messages = [1, 2, 3].map(_id => ({ _id }));
  assert.deepEqual(mergeHistory(messages.slice(0, 2), messages.slice(1)), messages);
  assert.deepEqual(mergeHistory([], messages), messages);
});
