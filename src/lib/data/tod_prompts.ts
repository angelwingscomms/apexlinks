import type { TodKind, TodPrompt } from '../tod';

export const tod_prompt_version = 1;
export const tod_prompts: readonly TodPrompt[] = [
	...make_prompts('t', 0, [
		'your comfort food',
		'your music taste',
		'your childhood games',
		'your small everyday annoyances',
		'your dream holiday',
		'your hidden talents',
		'your funniest mistakes',
		'your favorite fictional characters',
		'your ideal day off',
		'your shopping habits',
		'your unpopular opinions',
		'your friendship habits',
		'your texting style',
		'your favorite celebrations',
		'your silly fears',
		'your unfinished hobbies',
		'your taste in movies',
		'your morning routine',
		'your competitive streak',
		'your favorite memories',
		'your personal style',
		'your dream job',
		'your party personality',
		'your guilty pleasures',
		'your lucky coincidences',
		'your sense of humor',
		'your future ambitions'
	]),
	...make_prompts('t', 1, [
		'your sexual attraction',
		'your turn-ons',
		'your turn-offs',
		'your sexual curiosity',
		'your preferences about kissing',
		'your preferences about touching',
		'your desire to be physically close',
		'your experience of sexual chemistry',
		'your private fantasies',
		'your preferences about sexting',
		'your preferences about sexual teasing',
		'your preferences about initiating sex',
		'your preferences about a partner initiating sex',
		'your preferences about talking during intimacy',
		'your preferences about a slow buildup to sex',
		'your preferences about spontaneous intimacy',
		'your preferences about affectionate intimacy',
		'your preferences about playful intimacy',
		'your preferences about taking the lead in intimacy',
		'your preferences about sharing the lead in intimacy',
		'your preferences about setting the mood for sex',
		'your preferences about privacy during intimacy',
		'your preferences about cuddling after sex',
		'your changing sexual desires',
		'your sexual boundaries',
		'your preferences about discussing sexual desires',
		'your preferences about trying something new sexually'
	]),
	...make_prompts('d', 0, [
		'a disastrous cooking experiment',
		'a song stuck in your head',
		'a childhood playground rivalry',
		'an annoyingly cheerful alarm clock',
		'a holiday with no itinerary',
		'an unexpected hidden talent',
		'a harmless misunderstanding',
		'a fictional villain on a day off',
		'a lazy sunday',
		'an impulse purchase',
		'a deeply unpopular snack opinion',
		'a friendship between complete opposites',
		'a text sent to the wrong person',
		'a celebration with no budget',
		'a fear of something harmless',
		'a hobby abandoned after one day',
		'a movie with a terrible ending',
		'a morning before the first coffee',
		'a fiercely competitive board game',
		'a treasured ordinary memory',
		'a fashion choice from another decade',
		'a wildly unrealistic dream job',
		'an awkward party introduction',
		'a secret love of cheesy entertainment',
		'an unlikely lucky coincidence',
		'a joke that fell completely flat',
		'an ambitious plan for next year'
	]),
	...make_prompts('d', 1, [
		'sexual attraction between fictional adults',
		'a fictional adult admitting a turn-on',
		'a fictional adult admitting a turn-off',
		'sexual curiosity between consenting adults',
		'an invitation to kiss between consenting adults',
		'desired touch between consenting adults',
		'a request for physical closeness between consenting adults',
		'sexual chemistry between fictional adults',
		'an intimate fantasy shared by a fictional adult',
		'consensual sexting between fictional adults',
		'consensual sexual teasing between fictional adults',
		'a fictional adult respectfully initiating sex',
		'a fictional adult inviting a partner to initiate sex',
		'desired words during intimacy between consenting adults',
		'a slow buildup to intimacy between consenting adults',
		'spontaneous intimacy between consenting adults',
		'affection during intimacy between consenting adults',
		'playfulness during intimacy between consenting adults',
		'a consenting adult expressing a wish to take the lead',
		'consenting adults choosing to share the lead',
		'consenting adults setting the mood for sex',
		'consenting adults choosing privacy for intimacy',
		'consenting adults talking about cuddling after sex',
		'a fictional adult explaining a change in sexual desire',
		'a fictional adult expressing a sexual boundary',
		'consenting adults discussing their sexual desires',
		'consenting adults discussing a new sexual experience'
	])
];

export function tod_prompt_for(id: string): TodPrompt | null {
	return tod_prompts.find((prompt) => prompt.i === id) ?? null;
}

export function tod_prompts_for(kind: TodKind): readonly TodPrompt[] {
	return tod_prompts.filter((prompt) => prompt.k === kind);
}

function make_prompts(kind: TodKind, explicit: 0 | 1, topics: readonly string[]): TodPrompt[] {
	const frames =
		kind === 't'
			? [
					'what is the first thing that comes to mind when you think about {topic}?',
					'what would surprise me most about {topic}?',
					'what stands out most to you about {topic}?',
					'what is one story you could tell me about {topic}?',
					'what is something you dislike when it comes to {topic}?',
					'what is one detail about {topic} that usually goes unnoticed?',
					'what has changed most about {topic} over time?',
					'what is something you find funny about {topic}?',
					'what do people get wrong about {topic}?',
					'what is one thing you wish i knew about {topic}?'
				]
			: explicit
				? [
						'write a non-graphic opening line for a scene about {topic}.',
						'write a non-graphic six-word story about {topic}.',
						'invent a playful, non-graphic film title about {topic}.',
						'write a non-graphic two-line poem about {topic}.',
						'write a non-graphic text message about {topic}.',
						'write two non-graphic lines of dialogue about {topic}, one per speaker.',
						'write a non-graphic question that opens a conversation about {topic}.',
						'write a non-graphic compliment suitable for a scene about {topic}.',
						'write a non-graphic sentence beginning "i would like" about {topic}.',
						'write a non-graphic sentence beginning "only if we both want to" about {topic}.'
					]
				: [
						'write a fake news headline about {topic}.',
						'write a six-word story about {topic}.',
						'invent a terrible slogan for {topic}.',
						'write a two-line rhyming poem about {topic}.',
						'give {topic} a ridiculous movie title and a one-sentence plot.',
						'write two lines of dialogue about {topic}, one for each speaker.',
						'write a mock one-star review of {topic}.',
						'describe {topic} as if you were a sports commentator.',
						'write a playful excuse involving {topic}.',
						'write a text inviting me into a fictional story about {topic}.'
					];
	return topics.flatMap((topic, topic_index) =>
		frames.map((frame, frame_index) => ({
			i:
				kind +
				(explicit ? 'e' : 'p') +
				'-' +
				String(topic_index * frames.length + frame_index + 1).padStart(3, '0'),
			k: kind,
			x: frame.replace('{topic}', topic),
			e: explicit,
			a: 'a' as const
		}))
	);
}
