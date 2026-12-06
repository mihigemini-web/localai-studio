import { handleUpload } from "@vercel/blob/client";

export default async function handler(request, response) {
  if (request.method !== "POST") {
    return response.status(405).json({ error: "Method not allowed" });
  }

  try {
    const body = request.body;
    const result = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        const kind = String(clientPayload || "");
        const limits = {
          image: {
            allowedContentTypes: ["image/jpeg", "image/png", "image/webp", "image/gif", "image/heic"],
            maximumSizeInBytes: 5 * 1024 * 1024
          },
          video: {
            allowedContentTypes: ["video/mp4", "video/quicktime"],
            maximumSizeInBytes: 200 * 1024 * 1024
          },
          audio: {
            allowedContentTypes: ["audio/mpeg", "audio/wav", "audio/x-wav"],
            maximumSizeInBytes: 50 * 1024 * 1024
          }
        };
        const limit = limits[kind];
        if (!limit) throw new Error("Jenis fail upload tidak sah.");

        return {
          ...limit,
          addRandomSuffix: true,
          validUntil: Date.now() + 10 * 60 * 1000,
          tokenPayload: JSON.stringify({ purpose: "izmi-seedance-reference", kind })
        };
      },
      onUploadCompleted: async ({ blob, tokenPayload }) => {
        console.log("Izmi reference uploaded:", blob.pathname, tokenPayload);
      }
    });
    return response.status(200).json(result);
  } catch (error) {
    return response.status(400).json({ error: error?.message || "Blob upload failed" });
  }
}
