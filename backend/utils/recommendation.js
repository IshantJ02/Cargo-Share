/**
 * Haversine formula — calculates distance between two lat/lng points in km.
 * Used for AI container recommendations.
 */

function haversine(lat1, lng1, lat2, lng2) {
  const R = 6371; // Earth radius in km
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRad(deg) {
  return deg * (Math.PI / 180);
}

/**
 * AI Recommendation scoring
 * score = (0.4 × distanceScore) + (0.35 × priceScore) + (0.25 × timeScore)
 */
function scoreContainer(container, userLat, userLng, preferredDate, maxRadius = 2000) {
  // Distance score (source proximity)
  const [cLng, cLat] = container.route.source.coordinates.coordinates;
  const distance = haversine(userLat, userLng, cLat, cLng);
  const distanceScore = Math.max(0, 1 - (distance / maxRadius));

  // Price score (lower is better)
  // This gets normalized across results in the route handler
  const priceScore = container._priceScore || 0;

  // Time score (closer departure is better)
  const timeScore = container._timeScore || 0;

  return {
    score: (0.4 * distanceScore) + (0.35 * priceScore) + (0.25 * timeScore),
    distanceScore,
    priceScore,
    timeScore,
    distance: Math.round(distance),
    tags: generateTags(distanceScore, priceScore, timeScore)
  };
}

function generateTags(distanceScore, priceScore, timeScore) {
  const tags = [];
  if (distanceScore > 0.7) tags.push('Closest to you');
  if (priceScore > 0.7) tags.push('Best price');
  if (timeScore > 0.7) tags.push('Departing soon');
  return tags;
}

/**
 * Normalize scores across a set of containers for price and time
 */
function normalizeScores(containers, preferredDate) {
  if (containers.length === 0) return containers;

  const maxPrice = Math.max(...containers.map(c => c.pricePerUnit));
  const now = preferredDate ? new Date(preferredDate) : new Date();
  const timeDiffs = containers.map(c => Math.abs(new Date(c.departureTime) - now));
  const maxTimeDiff = Math.max(...timeDiffs) || 1;

  return containers.map((c, i) => {
    c._priceScore = maxPrice > 0 ? 1 - (c.pricePerUnit / maxPrice) : 1;
    c._timeScore = 1 - (timeDiffs[i] / maxTimeDiff);
    return c;
  });
}

module.exports = { haversine, scoreContainer, normalizeScores };
