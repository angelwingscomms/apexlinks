import { error } from '@sveltejs/kit';
import { posts } from '$lib/blog';

export const load = ({ params, url }) => {
	const post = posts.find((p) => p.slug === params.slug);
	if (!post) throw error(404, 'not found');
	// same-tag posts first, then the newest others: every guide is a crawlable path to the rest
	const others = posts.filter((p) => p.slug !== post.slug);
	const related = [
		...others.filter((p) => p.tags.some((t) => post.tags.includes(t))),
		...others.filter((p) => !p.tags.some((t) => post.tags.includes(t)))
	].slice(0, 3);
	return { post, origin: url.origin, related };
};
