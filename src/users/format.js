const nf = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 2 });

// 22 -> "22 kW", 7.4 -> "7.4 kW"
export const formatKw = (kw) => `${nf.format(kw)} kW`;

// 50 -> "Min 50 kW", 0 -> "Any power"
export const formatMinPower = (kw) => (kw > 0 ? `Min ${formatKw(kw)}` : 'Any power');

// "Polestar 2 (CCS, min 150 kW)" – used in dropdowns
export const vehicleLabel = (v) =>
  `${v.name || 'Unnamed vehicle'} (${v.connectorType}, ${formatMinPower(v.minPowerKw).toLowerCase()})`;
