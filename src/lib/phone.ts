import {
	validatePhoneNumberLength,
	parsePhoneNumberFromString,
	getCountryCallingCode,
	type CountryCode
} from 'libphonenumber-js/min';

export function phone_length_error(phone: string, country: string | null): string | null {
	if (!country) return null;
	const result = validatePhoneNumberLength(phone, country as CountryCode);
	if (result === undefined) return null;
	if (result === 'INVALID_COUNTRY') return null;
	if (result === 'TOO_SHORT') return 'Number is too short for this country';
	if (result === 'TOO_LONG') return 'Number is too long for this country';
	if (result === 'NOT_A_NUMBER') return 'Not a valid phone number';
	return null;
}

/** the calling code for a country, like '234' for NG, or '' */
export function dial_for(country?: string | null): string {
	try {
		return country ? getCountryCallingCode(country as CountryCode) : '';
	} catch {
		return '';
	}
}

/**
 * A typed number as the international digits wa.me wants, or '' when it is not a real number.
 * "+234 803 123 4567" is taken as written; a local "0803 123 4567" is read for `country`.
 */
export function intl(raw: string, country?: string | null): string {
	const n = parsePhoneNumberFromString(
		raw.trim(),
		(country || undefined) as CountryCode | undefined
	);
	return n?.isValid() ? n.number.slice(1) : '';
}
