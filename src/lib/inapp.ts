// google refuses sign-in inside another app's browser (disallowed_useragent), so those
// visitors get email sign-up and a way out to a real browser instead of google's error page
const APPS: [string, RegExp][] = [
	['instagram', /Instagram/],
	['facebook', /FBAN|FBAV|FB_IAB/],
	['tiktok', /musical_ly|BytedanceWebview|trill_/],
	['snapchat', /Snapchat/],
	['linkedin', /LinkedInApp/],
	['x', /Twitter/],
	['this app', /; wv\)|MicroMessenger|\bLine\//]
];

export const in_app = (ua: string | null | undefined) =>
	APPS.find(([, re]) => re.test(ua ?? ''))?.[0] ?? null;
