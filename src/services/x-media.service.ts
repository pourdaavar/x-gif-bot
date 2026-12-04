import { z } from "zod";

const responseSchema = z.object({
  code: z.number(),
  status: z.object({
    type: z.literal("status"),
    media: z.object({
      videos: z.array(
        z.object({
          type: z.string(),
          url: z.url(),
        }),
      ).optional(),
    }).optional(),
  }).optional(),
});

/**
 * Extracts the post ID from a supported X or Twitter URL.
 *
 * @param text - Incoming message text.
 * @returns Post ID or null if no supported URL exists.
 */
export function extractPostId(text: string): string | null {
  const pattern =
    /https:\/\/(?:www\.|mobile\.)?(?:x|twitter)\.com\/(?:[\w]+|i\/web)\/status\/(\d{1,20})(?=$|[\s/?#),.!])/;

  return text.match(pattern)?.[1] ?? null;
}

/**
 * Resolves downloadable GIF animations from a public X post.
 *
 * @param postId - Numeric X post identifier.
 * @returns Validated MP4 animation URLs.
 * @throws Error if the upstream request or validation fails.
 */
export async function resolveGifs(
  postId: string,
): Promise<string[]> {
  if (!/^\d{1,20}$/.test(postId)) {
    throw new Error("Invalid post ID");
  }

  const response = await fetch(
    `https://api.fxtwitter.com/2/status/${postId}`,
    {
      signal: AbortSignal.timeout(8000),
      redirect: "error",
      headers: {
        Accept: "application/json",
      },
    },
  );

  if (!response.ok) {
    throw new Error("Media resolution failed");
  }

  const data = responseSchema.parse(await response.json());

  if (data.code !== 200 || !data.status) {
    throw new Error("Post unavailable");
  }

  return (data.status.media?.videos ?? [])
    .filter((media) => {
      if (media.type !== "gif") return false;

      const url = new URL(media.url);

      return (
        url.protocol === "https:" &&
        url.host === "video.twimg.com" &&
        !url.username &&
        !url.password &&
        url.pathname.endsWith(".mp4")
      );
    })
    .map((media) => media.url)
    .slice(0, 4);
}
