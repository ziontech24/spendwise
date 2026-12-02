// Convert backend minor units into ETB
export function minorToETB(amountMinor) {
  return amountMinor / 100;
}

// Format an amount as Ethiopian Birr
export function formatETB(amountMinor) {
  return new Intl.NumberFormat("en-ET", {
    style: "currency",
    currency: "ETB",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(minorToETB(amountMinor));
}