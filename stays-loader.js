const stayNames = {
  hotel: "Hotel",
  guest_house: "Guesthouse",
  hostel: "Hostel",
  chalet: "Chalet",
  camp_site: "Campsite"
};

export async function loadStays(catalogue) {
  try {
    const response = await fetch(new URL("./stays.json", import.meta.url));
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const data = await response.json();
    if (data.type !== "FeatureCollection" || !Array.isArray(data.features)) {
      throw new Error("Export the Overpass results as GeoJSON.");
    }

    const existingIds = new Set(catalogue.map(place => place.id));
    const stays = [];
    for (const feature of data.features) {
      if (feature?.geometry?.type !== "Point") continue;
      const [longitude, latitude] = feature.geometry.coordinates ?? [];
      if (!Number.isFinite(longitude) || !Number.isFinite(latitude) ||
          Math.abs(longitude) > 180 || Math.abs(latitude) > 90) continue;

      const properties = feature.properties ?? {};
      const sourceId = feature.id ?? properties["@id"];
      const id = sourceId == null ? `stay:${longitude},${latitude}` : String(sourceId);
      if (existingIds.has(id)) continue;

      const nativeName = properties.name ?? "";
      const name = properties["name:en"] || nativeName || properties["name:kk"] ||
        properties["name:ru"] || stayNames[properties.tourism] || "Accommodation";
      stays.push({
        id,
        name,
        nativeName,
        aliases: [properties["name:kk"], properties["name:ru"]].filter(Boolean).join(" "),
        category: "stay",
        address: properties["addr:full"] ||
          [properties["addr:street"], properties["addr:housenumber"]].filter(Boolean).join(" "),
        coordinates: [longitude, latitude]
      });
      existingIds.add(id);
    }
    return [...catalogue, ...stays];
  } catch (error) {
    console.warn("Could not load stays.json:", error.message);
    return catalogue;
  }
}
