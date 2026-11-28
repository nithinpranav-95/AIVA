import { describe, it as test } from "node:test";
import { strict as assert } from "node:assert";
import { parseEmailContent, type GmailMessagePart } from "./email-content";

const body = (value: string) => ({
  data: Buffer.from(value, "utf8").toString("base64url"),
});

const part = (changes: Partial<GmailMessagePart>): GmailMessagePart => ({
  mimeType: "text/plain",
  ...changes,
});

describe("Gmail full-content parsing", () => {
  test("reads a plain-text message body", () => {
    const parsed = parseEmailContent(part({ body: body("Please submit the report by 3 December.") }));
    assert.equal(parsed.text, "Please submit the report by 3 December.");
  });

  test("prefers plain text in a multipart message and retains meeting links", () => {
    const parsed = parseEmailContent(
      part({
        mimeType: "multipart/alternative",
        parts: [
          part({ body: body("Planning call at 14:00.") }),
          part({
            mimeType: "text/html",
            body: body('<p>Planning call at 14:00.</p><a href="https://meet.example.com/team">Join</a>'),
          }),
        ],
      }),
    );
    assert.equal(parsed.text, "Planning call at 14:00.");
    assert.deepEqual(parsed.links, ["https://meet.example.com/team"]);
  });

  test("turns HTML into text and removes non-content elements", () => {
    const parsed = parseEmailContent(
      part({
        mimeType: "text/html",
        body: body("<style>p{color:red}</style><script>bad()</script><p>Hello &amp; welcome</p><p>Friday at 10:00</p>"),
      }),
    );
    assert.equal(parsed.text, "Hello & welcome\nFriday at 10:00");
    assert.equal(parsed.text.includes("bad()"), false);
  });

  test("decodes quoted-printable UTF-8 content", () => {
    const parsed = parseEmailContent(
      part({
        headers: [{ name: "Content-Transfer-Encoding", value: "quoted-printable" }],
        body: body("Caf=C3=A9 follow-up=21"),
      }),
    );
    assert.equal(parsed.text, "Café follow-up!");
  });

  test("does not treat attachments as email content", () => {
    const parsed = parseEmailContent(
      part({
        mimeType: "multipart/mixed",
        parts: [
          part({ body: body("Invoice due on Friday.") }),
          part({ filename: "invoice.txt", body: body("attachment contents") }),
        ],
      }),
    );
    assert.equal(parsed.text, "Invoice due on Friday.");
  });
});
