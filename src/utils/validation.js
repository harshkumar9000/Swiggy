export function validateListingPayload(
  payload,
  { nowMs = Date.now(), isEdit = false, existingReservedTotal = 0 } = {},
) {
  const errors = {};

  if (!payload.title || payload.title.trim().length < 3) {
    errors.title = 'Enter a clear dish or surplus box title (at least 3 characters).';
  }
  if (!payload.description || payload.description.trim().length < 10) {
    errors.description = 'Describe portion size and items included (at least 10 characters).';
  }
  if (!payload.category) {
    errors.category = 'Select a category.';
  }
  if (!payload.cuisine || payload.cuisine.trim().length < 2) {
    errors.cuisine = 'Enter a cuisine label (e.g. North Indian, Bakery).';
  }
  if (payload.dietaryType !== 'veg' && payload.dietaryType !== 'non-veg') {
    errors.dietaryType = 'Select Veg or Non-veg.';
  }
  if (!payload.imageUrl) {
    errors.imageUrl = 'Select or upload a food image.';
  }

  const orig = Number(payload.originalPrice);
  const lc = Number(payload.lastCallPrice);
  if (!Number.isFinite(orig) || orig <= 0) {
    errors.originalPrice = 'Reference menu price must be greater than ₹0.';
  }
  if (!Number.isFinite(lc) || lc <= 0) {
    errors.lastCallPrice = 'LastCall price must be greater than ₹0.';
  } else if (Number.isFinite(orig) && lc >= orig) {
    errors.lastCallPrice = 'LastCall price must be strictly lower than the reference menu price.';
  }

  const qty = Number(payload.quantityAvailable);
  if (!Number.isInteger(qty) || qty < 1) {
    errors.quantityAvailable = 'Quantity must be a positive whole number (at least 1).';
  } else if (qty < existingReservedTotal) {
    errors.quantityAvailable = `Cannot reduce total quantity below ${existingReservedTotal} already reserved or handed-over portion(s).`;
  }

  const prepMs = Date.parse(payload.preparedAt);
  const packMs = Date.parse(payload.packedAt);
  const startMs = Date.parse(payload.pickupStart);
  const endMs = Date.parse(payload.pickupEnd);
  const consumeMs = Date.parse(payload.consumeBy);

  if (Number.isNaN(prepMs)) {
    errors.preparedAt = 'Partner-provided preparation time is required.';
  }
  if (Number.isNaN(packMs)) {
    errors.packedAt = 'Partner-provided packing time is required.';
  } else if (!Number.isNaN(prepMs) && packMs < prepMs) {
    errors.packedAt = 'Packing time cannot be earlier than preparation time.';
  }

  if (Number.isNaN(startMs)) {
    errors.pickupStart = 'Pickup start time is required.';
  } else if (!isEdit && startMs < nowMs - 5 * 60 * 1000) {
    errors.pickupStart = 'Pickup start cannot be set in the past.';
  }

  if (Number.isNaN(endMs)) {
    errors.pickupEnd = 'Pickup end time is required.';
  } else {
    if (!Number.isNaN(startMs) && endMs <= startMs) {
      errors.pickupEnd = 'Pickup end must be after pickup start.';
    }
    if (endMs <= nowMs) {
      errors.pickupEnd = 'Pickup end must be in the future.';
    }
  }

  if (Number.isNaN(consumeMs)) {
    errors.consumeBy = 'Partner-confirmed consume-by deadline is required.';
  } else if (!Number.isNaN(endMs) && consumeMs < endMs) {
    errors.consumeBy = 'Consume-by deadline must be at or after pickup window end.';
  }

  if (!payload.handlingInstructions || payload.handlingInstructions.trim().length < 6) {
    errors.handlingInstructions = 'Provide handling/storage instructions for the student.';
  }
  if (!payload.pickupInstructions || payload.pickupInstructions.trim().length < 4) {
    errors.pickupInstructions = 'Provide pickup counter/gate instructions.';
  }
  if (!isEdit && !payload.safetyConfirmed) {
    errors.safetyConfirmed =
      'You must confirm eligibility and food-safety compliance before publishing.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateSafetyReport(payload) {
  const errors = {};
  if (!payload.reason || !payload.reason.trim()) {
    errors.reason = 'Please select a reason for your report.';
  }
  if (!payload.description || payload.description.trim().length < 8) {
    errors.description = 'Please include a short description (at least 8 characters).';
  }
  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}
