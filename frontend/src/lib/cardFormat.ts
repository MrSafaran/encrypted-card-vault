export const SUGGESTED_BANKS = [
  'بانک ملی',
  'بانک ملت',
  'بانک سامان',
  'بانک پاسارگاد',
  'بانک پارسیان',
  'بانک تجارت',
  'بانک صادرات',
  'بانک کشاورزی',
  'بانک سپه',
  'بلوبانک',
  'بانک شهر',
  'بانک آینده',
];

export function digitsOnly(value: string): string {
  return value.replace(/\D/g, '');
}

export function formatCardNumber(raw: string): string {
  const digits = digitsOnly(raw).slice(0, 19);
  return digits.replace(/(.{4})/g, '$1 ').trim();
}

export function maskCardNumber(raw: string): string {
  const digits = digitsOnly(raw);
  if (digits.length < 4) {
    return '•••• •••• •••• ••••';
  }
  const last4 = digits.slice(-4);
  return `•••• •••• •••• ${last4}`;
}

export function formatExpiryInput(raw: string): string {
  const digits = digitsOnly(raw).slice(0, 4);
  if (digits.length <= 2) {
    return digits;
  }
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}
