import { countries } from 'countries-list';
import { getCountries, getCountryCallingCode, parsePhoneNumberFromString, type CountryCode } from 'libphonenumber-js';

type CountryName = { name: string };
const countryNames: Record<string, CountryName> = countries;

export const phoneCountries = getCountries().map(code => ({
  code,
  name: countryNames[code]?.name ?? code,
  callingCode: `+${getCountryCallingCode(code)}`,
})).sort((a, b) => a.name.localeCompare(b.name));

export function internationalPhoneNumber(value: string, country: CountryCode): string {
  const phone = value.trim();
  if (!phone || phone.length > 40 || !/^\+?[\d\s().-]+$/.test(phone)) {
    throw new Error('Enter a valid phone number.');
  }
  const parsed = parsePhoneNumberFromString(phone, { defaultCountry: country, extract: false });
  if (!parsed || !parsed.isPossible()) throw new Error('Enter a valid phone number for the selected country.');
  if (parsed.countryCallingCode !== getCountryCallingCode(country)) {
    throw new Error('The phone number does not match the selected country code.');
  }
  return parsed.number;
}
