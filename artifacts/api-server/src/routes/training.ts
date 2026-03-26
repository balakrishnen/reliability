import { Router } from "express";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

const router = Router();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ASSETS_DIR = path.join(__dirname, "../assets");

const RESOURCES = [
  { id: "dfr-basics", filename: "Design_for_Reliability_Basics.pptx", label: "Design for Reliability Basics", type: "pptx" },
  { id: "qt-weibull", filename: "QT_Weibull25.pdf", label: "Weibull++ Quick Reference", type: "pdf" },
  { id: "qt-blocksim", filename: "QT_BlockSim25.pdf", label: "BlockSim Quick Reference", type: "pdf" },
  { id: "qt-xfmea", filename: "QT_XFMEA_RCM25.pdf", label: "XFMEA / RCM Quick Reference", type: "pdf" },
];

router.get("/api/training/resources", (_req, res) => {
  const resources = RESOURCES.map(r => ({
    ...r,
    downloadUrl: `/api/training/download/${r.id}`,
    exists: fs.existsSync(path.join(ASSETS_DIR, r.filename)),
  }));
  res.json(resources);
});

router.get("/api/training/download/:id", (req, res) => {
  const resource = RESOURCES.find(r => r.id === req.params.id);
  if (!resource) return res.status(404).json({ error: "Resource not found" });

  const filePath = path.join(ASSETS_DIR, resource.filename);
  if (!fs.existsSync(filePath)) return res.status(404).json({ error: "File not found" });

  const mimeTypes: Record<string, string> = {
    pdf: "application/pdf",
    pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  };

  res.setHeader("Content-Disposition", `attachment; filename="${resource.filename}"`);
  res.setHeader("Content-Type", mimeTypes[resource.type] ?? "application/octet-stream");
  fs.createReadStream(filePath).pipe(res);
});

export default router;
