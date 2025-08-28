export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'decimal',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatPercentage(value: number): string {
  return `${value}%`;
}

export function formatCurrencyWithDollarSign(amount: number): string {
  return `$${formatCurrency(amount)}`;
}