export const config = { maxDuration: 30 };

const MODELS = Array.from(
  new Set(
    [
      process.env.GEMINI_MODEL,
      'gemini-3.5-flash-lite',
      'gemini-3.8-flash',
      'gemini-flash-latest',
    ].filter((m): m is string => Boolean(m))
  )
);


export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    return res.status(503).json({ error: 'GEMINI_API_KEY is not set' });
  }

  const { image, timestamp, zone, history } = req.body ?? {};
  if (typeof image !== 'string' || image.length === 0 || image.length > 2_000_000) {
    return res.status(400).json({ error: 'Invalid or missing image' });
  }

  // Strip "data:image/jpeg;base64," prefix if sent from canvas.toDataURL()
  const base64Data = image.includes(',') ? image.split(',')[1] : image;

  const prompt = `You are a security analyst reviewing sequential CCTV frames. Zone: ${String(zone ?? 'Unknown').slice(0, 30)}. Time: ${String(timestamp ?? '00:00:00').slice(0, 8)}.
Earlier frames: ${String(history ?? 'none').slice(0, 1500)}
In one or two sentences, say who and what is visible and what they are doing, using the earlier frames to judge movement. Report only what is visible. Mention masks, forced entry or theft only if the frame supports it, and do not write negations such as "no mask".
Return JSON {"description":string,"objects":[{"type":"person"|"vehicle"|"animal"|"package","label":string,"color":string,"confidence":number,"count":number}],"riskScore":number}.`;

  let status = 502;
  let error = 'Gemini request failed';

  for (const model of MODELS) {
    try {
      const r = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': key,
          },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  { text: prompt },
                  {
                    inline_data: {
                      mime_type: 'image/jpeg',
                      data: base64Data,
                    },
                  },
                ],
              },
            ],
            generationConfig: {
              responseMimeType: 'application/json',
            },
          }),
          signal: AbortSignal.timeout(10_000),
        }
      );

      const body: any = await r.json();
      if (!r.ok) {
        status = r.status;
        error = body?.error?.message ?? error;
        continue;
      }

      const rawText: string | undefined =
        body?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) {
        error = 'Empty response from Gemini (possibly blocked)';
        continue;
      }

      const cleaned = rawText.replace(/^```json\s*|\s*```$/g, '').trim();
      return res.status(200).json(JSON.parse(cleaned));
    } catch (e: any) {
      status = 502;
      error = e?.message ?? 'Gemini request failed';
    }
  }

  return res.status(status).json({ error });
}
