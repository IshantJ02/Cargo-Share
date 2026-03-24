/**
 * Dynamic pricing engine for CargoShare.
 * Price increases quadratically as container fills:
 * currentPrice = basePrice × (1 + (occupancyRatio² × 0.5))
 */

function calculateDynamicPrice(basePrice, totalCapacity, availableSpace) {
  if (totalCapacity === 0) return basePrice;
  const occupancyRatio = (totalCapacity - availableSpace) / totalCapacity;
  const multiplier = 1 + (Math.pow(occupancyRatio, 2) * 0.5);
  return Math.round(basePrice * multiplier * 100) / 100;
}

/**
 * Calculate total booking cost
 */
function calculateBookingCost(pricePerUnit, units) {
  return Math.round(pricePerUnit * units * 100) / 100;
}

module.exports = { calculateDynamicPrice, calculateBookingCost };
