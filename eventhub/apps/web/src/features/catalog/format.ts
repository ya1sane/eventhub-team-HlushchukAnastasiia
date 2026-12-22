export const formatWhen = (iso: string): string => new Date(iso).toLocaleString("uk-UA");

// amount у копійках: ділимо на 100 лише для показу
export const formatPrice = (amountCents: number): string => `${(amountCents / 100).toFixed(2)} грн`;
