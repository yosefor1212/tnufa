import { csvHeaders } from "@/lib/csv";
import { buildExport, type ExportFile } from "@/features/export";

const FILES: ExportFile[] = ["json", "items", "tasks", "history"];

export async function GET(_request: Request, { params }: RouteContext<"/export/data/[file]">) {
  const { file } = await params;
  const kind = FILES.find((f) => f === file);
  if (!kind) return new Response("Not found", { status: 404 });
  const out = await buildExport(kind);
  const headers =
    out.type === "csv"
      ? csvHeaders(out.fileName)
      : {
          "Content-Type": "application/json; charset=utf-8",
          "Content-Disposition": `attachment; filename="tnufa.json"; filename*=UTF-8''${encodeURIComponent(out.fileName)}`,
          "Cache-Control": "no-store",
        };
  return new Response(out.body, { headers });
}
