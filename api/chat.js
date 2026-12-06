
export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const key = process.env.AI_API_KEY;
  if (!key) {
    return res.status(500).json({
      error: "API key belum ditetapkan dalam Vercel."
    });
  }

  try {
    const messages = req.body?.messages;

    if (!Array.isArray(messages) || !messages.length || messages.length > 30) {
      return res.status(400).json({ error: "Mesej tidak sah." });
    }

    const upstream = await fetch(
      process.env.AI_API_URL || "https://buming.token6688.com/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${key}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: process.env.AI_MODEL || "qwen3.8-flash",
          messages,
          stream: false
        })
      }
    );

    const data = await upstream.json();

    if (!upstream.ok) {
      return res.status(upstream.status).json({
        error: data?.error?.message || "AI API error"
      });
    }

    const answer = data?.choices?.[0]?.message?.content;

    if (!answer) {
      return res.status(502).json({ error: "Jawapan AI kosong." });
    }

    return res.status(200).json({ answer });

  } catch (error) {
    return res.status(500).json({
      error: "Sambungan AI gagal."
    });
  }
}
