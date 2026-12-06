
export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  const apiKey = process.env.AI_API_KEY;
  const baseURL = (process.env.AI_API_URL || "https://buming.token6688.com").replace(/\/+$/, "");
  if (!apiKey) return res.status(500).json({ error: "AI_API_KEY belum ditetapkan." });

  try {
    const body = req.body || {};
    if (body.action === "generate") {
      const prompt = String(body.prompt || "").trim();
      const params = body.params || {};
      if (!prompt) return res.status(400).json({ error: "Prompt diperlukan." });
      if (prompt.length > 30000) return res.status(400).json({ error: "Prompt melebihi 30,000 aksara." });

      const mode = params.mode || "text-to-video";
      const modes = ["text-to-video", "first-frame", "first-last", "reference", "edit", "extend"];
      if (!modes.includes(mode)) return res.status(400).json({ error: "Mod tidak sah." });

      const images = Array.isArray(params.images) ? params.images : [];
      const videos = Array.isArray(params.videos) ? params.videos : [];
      const audios = Array.isArray(params.audios) ? params.audios : [];
      if (images.length > 30 || videos.length > 10 || audios.length > 10) {
        return res.status(400).json({ error: "Bilangan bahan rujukan melebihi had Seedance 2.5." });
      }
      if (mode === "text-to-video" && (images.length || videos.length || audios.length)) {
        return res.status(400).json({ error: "Text-to-video tidak menerima bahan rujukan." });
      }
      if (mode === "first-frame" && !images.length) return res.status(400).json({ error: "First-frame perlukan gambar." });
      if (mode === "first-last" && images.length !== 2) return res.status(400).json({ error: "First-last perlukan dua gambar." });
      if (mode === "reference" && !(images.length || videos.length || audios.length)) {
        return res.status(400).json({ error: "Reference perlukan sekurang-kurangnya satu bahan." });
      }
      if (mode === "edit" && !videos.length) return res.status(400).json({ error: "Edit perlukan video." });
      if (mode === "extend" && videos.length !== 1) return res.status(400).json({ error: "Extend perlukan satu video." });

      const duration = Number(params.duration ?? 5);
      if (!Number.isInteger(duration) || duration < 4 || duration > 30) {
        return res.status(400).json({ error: "Durasi output mesti 4 hingga 30 saat." });
      }
      const resolution = params.resolution || "480p";
      if (!["480p", "720p", "1080p"].includes(resolution)) {
        return res.status(400).json({ error: "Resolusi tidak sah." });
      }

      const providerParams = {
        mode,
        duration,
        resolution,
        quality: "æ å",
        draft: false
      };
      if (params.aspect_ratio && ["text-to-video", "reference"].includes(mode)) {
        providerParams.aspect_ratio = params.aspect_ratio;
      }
      if (images.length) providerParams.images = images;
      if (videos.length) providerParams.videos = videos;
      if (audios.length) providerParams.audios = audios;
      if (params.count) providerParams.count = Math.min(50, Math.max(1, Number(params.count)));

      const upstream = await fetch(`${baseURL}/v1/media/generate`, {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({ model: "seedance-2-5", prompt, params: providerParams })
      });
      const data = await upstream.json().catch(() => ({}));
      if (!upstream.ok) {
        return res.status(upstream.status).json({
          error: data?.error?.message || data?.message || data?.msg || "Permintaan video gagal.",
          details: data
        });
      }
      const taskId = data?.data?.task_id || data?.task_id || data?.id;
      if (!taskId) return res.status(502).json({ error: "API tidak memulangkan task_id.", details: data });
      return res.status(200).json({ ...data, task_id: taskId });
    }

    if (body.action === "status") {
      if (!body.task_id) return res.status(400).json({ error: "task_id diperlukan." });
      const upstream = await fetch(`${baseURL}/v1/tasks/${encodeURIComponent(body.task_id)}`, {
        headers: { Authorization: `Bearer ${apiKey}` }
      });
      const data = await upstream.json().catch(() => ({}));
      return res.status(upstream.status).json(data);
    }
    return res.status(400).json({ error: "Action tidak dikenali." });
  } catch (error) {
    return res.status(500).json({ error: error?.message || "Ralat server." });
  }
}
