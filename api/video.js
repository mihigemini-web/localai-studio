
export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({
      error: "Method not allowed"
    });
  }

  const key = process.env.AI_API_KEY;
  const baseURL = "https://buming.token6688.com";

  if (!key) {
    return res.status(500).json({
      error: "API key belum ditetapkan."
    });
  }

  try {
    const { action, prompt, resolution, task_id } = req.body || {};

    const headers = {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json"
    };

    // 1. GENERATE VIDEO
    if (action === "generate") {
      if (!prompt || !prompt.trim()) {
        return res.status(400).json({
          error: "Sila masukkan prompt video."
        });
      }

      const upstream = await fetch(
        `${baseURL}/v1/media/generate`,
        {
          method: "POST",
          headers,
          body: JSON.stringify({
            model: "seedance-2-5",
            prompt: prompt.trim(),
            params: {
              resolution: resolution || "720p"
            }
          })
        }
      );

      const data = await upstream.json();

      if (!upstream.ok) {
        return res.status(upstream.status).json({
          error: data?.msg || data?.message ||
            data?.error?.message || "Video generation gagal."
        });
      }

      const result = data?.data || data;
      const id = result?.task_id;

      if (!id) {
        return res.status(502).json({
          error: "Task ID tidak diterima.",
          details: data
        });
      }

      return res.status(200).json({
        success: true,
        task_id: id,
        status: result.status || "processing"
      });
    }

    // 2. CHECK VIDEO STATUS
    if (action === "status") {
      if (!task_id) {
        return res.status(400).json({
          error: "Task ID diperlukan."
        });
      }

      const upstream = await fetch(
        `${baseURL}/v1/tasks/${encodeURIComponent(task_id)}`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${key}`
          }
        }
      );

      const data = await upstream.json();

      if (!upstream.ok) {
        return res.status(upstream.status).json({
          error: data?.msg || "Gagal menyemak status video."
        });
      }

      return res.status(200).json(data);
    }

    return res.status(400).json({
      error: "Action tidak sah."
    });

  } catch (error) {
    return res.status(500).json({
      error: "Sambungan video API gagal."
    });
  }
}
