import { NextResponse } from "next/server";
import { PDFDocument } from "pdf-lib";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const files = formData
      .getAll("files")
      .filter((entry): entry is File => entry instanceof File && entry.type === "application/pdf");

    if (files.length < 2) {
      return NextResponse.json({ error: "Please upload at least two PDF files." }, { status: 400 });
    }

    const outputPdf = await PDFDocument.create();

    for (const file of files) {
      const sourceBytes = new Uint8Array(await file.arrayBuffer());
      const sourcePdf = await PDFDocument.load(sourceBytes, { ignoreEncryption: true });
      const pages = await outputPdf.copyPages(sourcePdf, sourcePdf.getPageIndices());
      pages.forEach((page) => outputPdf.addPage(page));
    }

    const mergedBytes = await outputPdf.save();
    return new NextResponse(Buffer.from(mergedBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": 'attachment; filename="merged.pdf"'
      }
    });
  } catch (error) {
    console.error("PDF merge error:", error);
    return NextResponse.json({ error: "Could not merge PDFs. Please try again." }, { status: 500 });
  }
}
