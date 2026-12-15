import { test } from "node:test";
import assert from "node:assert/strict";
import { notificationToastHtml } from "../src/utils/notificationToast.js";
import { escapeHtml } from "../src/app/(dashboard)/components/escapeHtml.js";

test("escapeHtml escapes the five HTML special characters", () => {
  assert.equal(escapeHtml(`<a href="x">Tom & Jerry's</a>`), "&lt;a href=&quot;x&quot;&gt;Tom &amp; Jerry&#39;s&lt;/a&gt;");
  assert.equal(escapeHtml(null), "");
  assert.equal(escapeHtml(42), "42");
});

test("notification title and message are escaped in the toast", () => {
  const html = notificationToastHtml({
    type: "order",
    title: "<img src=x onerror=alert(1)>",
    message: "Order <b>#123</b> & more",
  });

  assert.ok(!html.includes("<img"), "the title must not become an element");
  assert.ok(html.includes("&lt;img src=x onerror=alert(1)&gt;"));
  assert.ok(html.includes("Order &lt;b&gt;#123&lt;/b&gt; &amp; more"));
});

test("toast keeps its icon per type and a default", () => {
  assert.ok(notificationToastHtml({ type: "order", title: "", message: "" }).includes("🛍️"));
  assert.ok(notificationToastHtml({ type: "system", title: "", message: "" }).includes("⚙️"));
  assert.ok(notificationToastHtml({ type: "anything", title: "", message: "" }).includes("📢"));
});

test("missing title or message renders as empty text", () => {
  const html = notificationToastHtml({ type: "order" });
  assert.ok(!html.includes("undefined"));
});
