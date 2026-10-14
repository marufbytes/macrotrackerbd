const CM_PER_INCH = 2.54;
const KG_PER_LB = 0.45359237;

export const ftInToCm = (ft: number, inches: number): number =>
  ((Number(ft) || 0) * 12 + (Number(inches) || 0)) * CM_PER_INCH;

export const cmToFtIn = (cm: number): { ft: number; inches: number } => {
  const totalInches = (Number(cm) || 0) / CM_PER_INCH;
  let ft = Math.floor(totalInches / 12);
  let inches = Math.round(totalInches - ft * 12);
  if (inches === 12) {
    ft += 1;
    inches = 0;
  }
  return { ft, inches };
};

export const lbsToKg = (lbs: number): number => (Number(lbs) || 0) * KG_PER_LB;
export const kgToLbs = (kg: number): number => (Number(kg) || 0) / KG_PER_LB;

