const trimTrailingZero = (value) =>
  value % 1 === 0 ? String(Math.trunc(value)) : value.toFixed(1).replace(/\.0$/, "");

export const formatIndianShortCurrency = (amount) => {
  const value = Number(amount) || 0;

  if (value >= 10000000) {
    return `₹${trimTrailingZero(value / 10000000)}Cr`;
  }

  if (value >= 100000) {
    return `₹${trimTrailingZero(value / 100000)}L`;
  }

  if (value >= 1000) {
    return `₹${trimTrailingZero(value / 1000)}K`;
  }

  return `₹${Math.round(value)}`;
};
