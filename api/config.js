export default function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') return res.status(405).end();
  const pixelId = process.env.META_PIXEL_ID;
  if (!/^\d+$/.test(pixelId || '')) return res.status(503).end();
  return res.status(200).json({ pixelId });
}
