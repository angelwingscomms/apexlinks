// A small, dependency-free HTML to Markdown pass for content negotiation. It is not a general
// converter: it only has to turn the server-rendered pages of this app into something an agent
// can read, so it keeps the main text and drops the chrome.

const ENTITIES: Record<string, string> = {
	amp: '&',
	lt: '<',
	gt: '>',
	quot: '"',
	apos: "'",
	nbsp: ' ',
	hellip: '…',
	mdash: '—',
	ndash: '–',
	rsquo: '’',
	lsquo: '‘',
	rdquo: '”',
	ldquo: '“',
	middot: '·',
	bull: '•',
	copy: '©'
};

function decode(s: string): string {
	return s
		.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
		.replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
		.replace(/&([a-z]+);/gi, (m, name: string) => ENTITIES[name.toLowerCase()] ?? m);
}

function clean(s: string): string {
	return decode(s)
		.replace(/[ \t]+/g, ' ')
		.replace(/ *\n */g, '\n')
		.replace(/\n{3,}/g, '\n\n')
		.trim();
}

export function html_to_markdown(html: string, origin: string): string {
	const abs = (href: string): string => {
		try {
			return new URL(href, origin + '/').toString();
		} catch {
			return href;
		}
	};

	let h = html;
	// the page's real content lives in <main>; everything around it is navigation and banners
	const main = h.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i);
	if (main) h = main[1];
	h = h
		.replace(/<!--[\s\S]*?-->/g, '')
		.replace(/<(script|style|noscript|template|svg|iframe|canvas)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
		.replace(/<(script|style|noscript|template|svg|iframe|canvas)\b[^>]*\/?>/gi, '')
		.replace(/<pre\b[^>]*>([\s\S]*?)<\/pre>/gi, (_, code: string) => {
			const text = decode(code.replace(/<[^>]+>/g, ''));
			return `\n\n\`\`\`\n${text.replace(/^\n+|\n+$/g, '')}\n\`\`\`\n\n`;
		})
		.replace(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi, (_, n: string, text: string) => {
			return `\n\n${'#'.repeat(Number(n))} ${text.trim()}\n\n`;
		})
		.replace(/<li\b[^>]*>([\s\S]*?)<\/li>/gi, (_, text: string) => `\n- ${text.trim()}`)
		.replace(/<blockquote\b[^>]*>([\s\S]*?)<\/blockquote>/gi, (_, text: string) => {
			return `\n\n${text
				.trim()
				.split('\n')
				.map((l) => `> ${l}`)
				.join('\n')}\n\n`;
		})
		.replace(/<br\b[^>]*>/gi, '\n')
		.replace(/<hr\b[^>]*>/gi, '\n\n---\n\n')
		.replace(/<img\b[^>]*>/gi, (tag) => {
			const src = tag.match(/\bsrc="([^"]*)"/i)?.[1];
			const alt = tag.match(/\balt="([^"]*)"/i)?.[1] ?? '';
			return src ? `![${alt}](${abs(src)})` : '';
		})
		.replace(/<a\b[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi, (_, href: string, text: string) => {
			const label = text.replace(/<[^>]+>/g, '').trim();
			return label ? `[${label}](${abs(href)})` : '';
		})
		.replace(/<(strong|b)\b[^>]*>([\s\S]*?)<\/\1>/gi, '**$2**')
		.replace(/<(em|i)\b[^>]*>([\s\S]*?)<\/\1>/gi, '*$2*')
		.replace(/<code\b[^>]*>([\s\S]*?)<\/code>/gi, '`$1`')
		.replace(/<(p|div|section|article|header|footer|ul|ol|dl|dt|dd|table|tr|details|summary)\b[^>]*>/gi, '\n')
		.replace(/<\/(p|div|section|article|header|footer|ul|ol|dl|dt|dd|table|tr|details|summary)>/gi, '\n')
		.replace(/<[^>]+>/g, '');
	return clean(h);
}
