import { describe, expect, it } from "vitest";
import {
  MAX_FILE_BYTES,
  checkFile,
  formatSize,
  isOwnPath,
  parseDocumentUrl,
  parseVisibility,
  storagePathFor,
} from "@/features/documents/logic";

const ITEM = "11111111-1111-4111-8111-111111111111";
const DOC = "22222222-2222-4222-8222-222222222222";

describe("documents folder logic", () => {
  it("accepts only http(s) links with a host", () => {
    expect(parseDocumentUrl(" https://drive.google.com/file/d/1 ")).toBe(
      "https://drive.google.com/file/d/1",
    );
    for (const bad of [
      "",
      "javascript:alert(1)",
      "data:text/html,hi",
      "ftp://x.com/a",
      "https://localhost",
      "https://a b.com",
      "not a url",
      `https://x.com/${"a".repeat(2000)}`,
    ]) {
      expect(parseDocumentUrl(bad), bad).toBeNull();
    }
  });

  it("defaults the visibility to everyone", () => {
    expect(parseVisibility("editors")).toBe("editors");
    expect(parseVisibility("secret")).toBe("all");
  });
});

describe("uploaded files (0043)", () => {
  it("accepts documents, images and sheets, and gives each its own content type", () => {
    expect(checkFile({ name: "חוזה.PDF", size: 1000 })).toEqual({
      ok: true,
      extension: "pdf",
      mime: "application/pdf",
      fileName: "חוזה.PDF",
    });
    expect(checkFile({ name: "a.xlsx", size: 5 })).toMatchObject({ ok: true });
    expect(checkFile({ name: "תמונה.jpeg", size: 5 })).toMatchObject({ mime: "image/jpeg" });
  });

  it("refuses empty, huge and risky files", () => {
    expect(checkFile({ name: "a.pdf", size: 0 })).toEqual({ ok: false, reason: "empty" });
    expect(checkFile({ name: "a.pdf", size: MAX_FILE_BYTES + 1 })).toEqual({
      ok: false,
      reason: "tooBig",
    });
    for (const name of ["x.svg", "x.html", "x.js", "x.exe", "x", "x.pdf.exe", ".htaccess"]) {
      expect(checkFile({ name, size: 10 })).toEqual({ ok: false, reason: "type" });
    }
  });

  it("strips path characters from the shown name", () => {
    const r = checkFile({ name: "..\\..//סוד.pdf", size: 10 });
    expect(r.ok && r.fileName).toBe("....סוד.pdf");
  });

  it("keeps a file under its own item, with a path made only of safe characters", () => {
    const path = storagePathFor(ITEM, DOC, "pdf");
    expect(path).toBe(`${ITEM}/${DOC}.pdf`);
    expect(isOwnPath(path, ITEM)).toBe(true);
    expect(isOwnPath(path, "33333333-3333-4333-8333-333333333333")).toBe(false);
    expect(isOwnPath(`${ITEM}/../${DOC}.pdf`, ITEM)).toBe(false);
    expect(isOwnPath(`${ITEM}/${DOC}.pdf/x`, ITEM)).toBe(false);
  });

  it("writes sizes in Hebrew", () => {
    expect(formatSize(500)).toBe("500 בייט");
    expect(formatSize(2048)).toBe("2 ק״ב");
    expect(formatSize(3 * 1024 * 1024)).toBe("3.0 מ״ב");
    expect(formatSize(2 * 1024 ** 3)).toBe("2 ג״ב");
  });
});
