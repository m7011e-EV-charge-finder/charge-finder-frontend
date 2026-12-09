export async function reverseGeocodeCity(latitude, longitude) {
  const params = new URLSearchParams({
    format: 'jsonv2',
    lat: String(latitude),
    lon: String(longitude),
    zoom: '10',
  });

  const res = await fetch(`https://nominatim.openstreetmap.org/reverse?${params}`, {
    headers: { Accept: 'application/json' },
  });

  if (!res.ok) {
    throw new Error('Could not determine city from your location.');
  }

  const data = await res.json();
  const addr = data.address ?? {};
  return addr.city || addr.town || addr.municipality || addr.village || '';
}
