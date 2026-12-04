const express = require("express");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const { spawn } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const crypto = require("node:crypto");

const app = express();
const PORT = process.env.PORT || 3000;
app.use(helmet({ crossOriginResourcePolicy: { policy: "same-origin" } }));
app.use(express.json({ limit: "12kb" }));
app.use(express.static(path.join(__dirname, "public")));
app.use("/api/", rateLimit({ windowMs: 60_000, limit: 8, standardHeaders: true, legacyHeaders: false }));

const ALLOWED_HOSTS = new Set([
  "facebook.com", "www.facebook.com", "m.facebook.com", "fb.watch", "web.facebook.com",
  "instagram.com", "www.instagram.com",
  "x.com", "www.x.com", "twitter.com", "www.twitter.com", "t.co"
]);

function validateSocialUrl(raw) {
  if (typeof raw !== "string" || raw.length > 2048) return null;
  let url;
  try { url = new URL(raw.trim()); } catch { return null; }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  if (url.username || url.password) return null;
  const host = url.hostname.toLowerCase();
  if (!ALLOWED_HOSTS.has(host)) return null;
  return url.toString();
}

app.post("/api/download", async (req, res) => {
  const url = validateSocialUrl(req.body && req.body.url);
  if (!url) return res.status(400).json({ error: "Hãy nhập liên kết Facebook, Instagram hoặc X hợp lệ." });

  const jobDir = path.join(os.tmpdir(), "svd-" + crypto.randomUUID());
  fs.mkdirSync(jobDir, { recursive: true });
  const outputTemplate = path.join(jobDir, "video.%(ext)s");

  const args = [
    "--no-playlist",
    "--no-warnings",
    "--restrict-filenames",
    "--max-filesize", "500M",
    "--merge-output-format", "mp4",
    "-f", "best[ext=mp4]/best",
    "-o", outputTemplate,
    url
  ];

  let settled = false;
  const cleanup = () => fs.rm(jobDir, { recursive: true, force: true }, () => {});
  const child = spawn("yt-dlp", args, { stdio: ["ignore", "ignore", "pipe"] });
  let stderr = "";
  child.stderr.on("data", chunk => { stderr = (stderr + chunk.toString()).slice(-5000); });

  const timeout = setTimeout(() => {
    child.kill("SIGKILL");
  }, 120_000);

  child.on("error", () => {
    if (settled) return;
    settled = true;
    clearTimeout(timeout);
    cleanup();
    res.status(503).json({ error: "Máy chủ chưa cài được yt-dlp. Hãy kiểm tra Dockerfile và triển khai lại." });
  });

  child.on("close", () => {
    if (settled) return;
    settled = true;
    clearTimeout(timeout);
    const found = fs.readdirSync(jobDir).find(name => /\.(mp4|webm|mkv|mov)$/i.test(name));
    if (!found) {
      cleanup();
      const timedOut = stderr.toLowerCase().includes("timed out");
      return res.status(422).json({
        error: timedOut
          ? "Tải quá thời gian cho phép. Hãy thử lại với video khác."
          : "Không lấy được video. Video có thể riêng tư, cần đăng nhập, đã bị xóa hoặc nền tảng không hỗ trợ liên kết này."
      });
    }
    const filePath = path.join(jobDir, found);
    res.download(filePath, "video.mp4", err => cleanup());
  });
});

app.get("/api/health", (_req, res) => res.json({ ok: true }));
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
