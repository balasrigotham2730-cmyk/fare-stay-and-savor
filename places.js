export default async function handler(req, res) {
  const lat = parseFloat(req.query.lat), lng = parseFloat(req.query.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return res.status(400).json({ error: "Invalid location" });
  const key = process.env.GOOGLE_MAPS_SERVER_KEY;
  if (!key) return res.status(500).json({ error: "GOOGLE_MAPS_SERVER_KEY is not set in Vercel" });
  const fields = ["id","displayName","formattedAddress","location","rating","userRatingCount","priceLevel","priceRange","googleMapsUri"];
  const r = await fetch("https://places.googleapis.com/v1/places:searchNearby", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Goog-Api-Key": key,
      "X-Goog-FieldMask": fields.map(f => "places." + f).join(",") },
    body: JSON.stringify({ includedTypes: ["restaurant", "cafe"], maxResultCount: 20, rankPreference: "POPULARITY",
      locationRestriction: { circle: { center: { latitude: lat, longitude: lng }, radius: 3000 } } })
  });
  const data = await r.json();
  if (!r.ok) return res.status(r.status).json({ error: data.error?.message || "Google Places request failed" });
  res.status(200).json({ places: data.places || [] });
}
