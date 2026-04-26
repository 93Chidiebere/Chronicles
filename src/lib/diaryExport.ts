import jsPDF from "jspdf";
import { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType } from "docx";
import { saveAs } from "file-saver";
import type { DiaryStory } from "@/store/chroniclesStore";

const formatStamp = (iso: string) =>
  new Date(iso).toLocaleString(undefined, {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

const slug = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || "story";

export function exportDiaryStoryAsPdf(story: DiaryStory) {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 56;
  const maxWidth = pageWidth - margin * 2;
  let y = margin;

  // Title
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  const titleLines = doc.splitTextToSize(story.title, maxWidth);
  doc.text(titleLines, margin, y);
  y += titleLines.length * 24 + 6;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(120);
  doc.text(`Chronicles diary · started ${formatStamp(story.createdAt)}`, margin, y);
  y += 14;
  doc.text(`Story hash #${story.hash}`, margin, y);
  y += 24;

  doc.setDrawColor(220);
  doc.line(margin, y, pageWidth - margin, y);
  y += 18;

  story.appends.forEach((a, idx) => {
    // Timestamp line
    doc.setFont("helvetica", "italic");
    doc.setFontSize(9);
    doc.setTextColor(140);
    const stamp = `${formatStamp(a.createdAt)}${a.isLocked ? "  ·  locked" : "  ·  pending lock"}`;
    if (y + 14 > pageHeight - margin) {
      doc.addPage();
      y = margin;
    }
    doc.text(stamp, margin, y);
    y += 14;

    // Body paragraph
    doc.setFont("helvetica", "normal");
    doc.setFontSize(12);
    doc.setTextColor(20);
    const lines = doc.splitTextToSize(a.content, maxWidth);
    const lineHeight = 16;
    lines.forEach((line: string) => {
      if (y + lineHeight > pageHeight - margin) {
        doc.addPage();
        y = margin;
      }
      doc.text(line, margin, y);
      y += lineHeight;
    });
    y += idx === story.appends.length - 1 ? 0 : 18;
  });

  doc.save(`${slug(story.title)}.pdf`);
}

export async function exportDiaryStoryAsDocx(story: DiaryStory) {
  const children: Paragraph[] = [];

  children.push(
    new Paragraph({
      heading: HeadingLevel.TITLE,
      alignment: AlignmentType.LEFT,
      children: [new TextRun({ text: story.title, bold: true, size: 40 })],
    })
  );
  children.push(
    new Paragraph({
      children: [
        new TextRun({
          text: `Chronicles diary · started ${formatStamp(story.createdAt)}`,
          italics: true,
          color: "888888",
          size: 20,
        }),
      ],
    })
  );
  children.push(
    new Paragraph({
      children: [
        new TextRun({
          text: `Story hash #${story.hash}`,
          italics: true,
          color: "888888",
          size: 20,
        }),
      ],
    })
  );
  children.push(new Paragraph({ children: [new TextRun("")] }));

  story.appends.forEach((a) => {
    children.push(
      new Paragraph({
        spacing: { before: 200, after: 80 },
        children: [
          new TextRun({
            text: `${formatStamp(a.createdAt)}${a.isLocked ? "  ·  locked" : "  ·  pending lock"}`,
            italics: true,
            color: "888888",
            size: 18,
          }),
        ],
      })
    );
    children.push(
      new Paragraph({
        spacing: { after: 120, line: 320 },
        children: [new TextRun({ text: a.content, size: 24 })],
      })
    );
  });

  const doc = new Document({ sections: [{ children }] });
  const blob = await Packer.toBlob(doc);
  saveAs(blob, `${slug(story.title)}.docx`);
}
