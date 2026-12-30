import { price_from, type Options } from './options';

const BY_COUNTRY: Record<string, string> = Object.fromEntries(
	'NG:NGN GH:GHS KE:KES ZA:ZAR EG:EGP MA:MAD TZ:TZS UG:UGX RW:RWF ET:ETB ZM:ZMW BW:BWP NA:NAD MW:MWK MZ:MZN AO:AOA CD:CDF LR:LRD SL:SLE GM:GMD SN:XOF CI:XOF BJ:XOF TG:XOF BF:XOF ML:XOF NE:XOF CM:XAF GA:XAF US:USD CA:CAD MX:MXN BR:BRL AR:ARS CO:COP CL:CLP PE:PEN GB:GBP CH:CHF SE:SEK NO:NOK DK:DKK PL:PLN CZ:CZK HU:HUF RO:RON TR:TRY UA:UAH IN:INR PK:PKR BD:BDT LK:LKR NP:NPR CN:CNY HK:HKD TW:TWD JP:JPY KR:KRW SG:SGD MY:MYR ID:IDR PH:PHP TH:THB VN:VND AU:AUD NZ:NZD AE:AED SA:SAR QA:QAR KW:KWD IL:ILS JO:JOD'
		.split(' ')
		.map((p) => p.split(':'))
);
const EURO = 'AT BE HR CY EE FI FR DE GR IE IT LV LT LU MT NL PT SK SI ES';

/** the currency a seller most likely prices in, from the country their request came from */
export const currency_for = (country?: string | null): string =>
	(country && (BY_COUNTRY[country] ?? (EURO.includes(country) ? 'EUR' : undefined))) || 'USD';

export function money(pa: number, cu: string): string {
	try {
		return new Intl.NumberFormat('en', {
			style: 'currency',
			currency: cu,
			currencyDisplay: 'narrowSymbol',
			maximumFractionDigits: pa % 1 ? 2 : 0
		}).format(pa);
	} catch {
		return `${cu} ${pa}`;
	}
}

/** what a card says a listing costs, or '' when no price was given */
export function price_label(l: Options & { pa?: number; cu?: string }): string {
	const p = price_from(l);
	return p && l.cu ? `${p.from ? 'from ' : ''}${money(p.pa, l.cu)}` : '';
}
