export default function handler(req, res) {
  res.status(200).json({ mapsKey: process.env.GOOGLE_MAPS_BROWSER_KEY || "" });
}
