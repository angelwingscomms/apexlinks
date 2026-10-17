import type { TodCard, TodColor, TodKind } from '../tod';

// bump when cards are added, removed or reworded: stored pair decks reshuffle on a new version
export const tod_deck_version = 5;

export const tod_deck: readonly TodCard[] = [
	{
		i: '1bt01',
		l: 1,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what snack would you guess is always in my bag?'
	},
	{
		i: '1bt02',
		l: 1,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what hobby would you bet i'm secretly bad at, judging by my vibe?"
	},
	{
		i: '1bt03',
		l: 1,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's a food everyone loves that you secretly can't stand?"
	},
	{ i: '1bt04', l: 1, c: 'b', k: 't', y: 'a', x: "what's your most useless talent?" },
	{
		i: '1bt05',
		l: 1,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what were you doing right before you opened this?'
	},
	{
		i: '1bt06',
		l: 1,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what would you guess is on my home screen right now?'
	},
	{
		i: '1bt07',
		l: 1,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what do you picture me doing on a lazy saturday?'
	},
	{
		i: '1bt08',
		l: 1,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what song would you bet is secretly on my playlist?'
	},
	{ i: '1bt09', l: 1, c: 'b', k: 't', y: 'a', x: "what do you do when you can't sleep?" },
	{ i: '1bt10', l: 1, c: 'b', k: 't', y: 'a', x: 'what would you guess is my weirdest pet peeve?' },
	{
		i: '1bt11',
		l: 1,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's the worst haircut you've had, and whose fault was it?"
	},
	{
		i: '1bt12',
		l: 1,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's a small rule you made for yourself that you still follow?"
	},
	{
		i: '1bt13',
		l: 1,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's the most embarrassing thing you've searched this month?"
	},
	{ i: '1bt14', l: 1, c: 'b', k: 't', y: 'a', x: 'what show do you think is my comfort rewatch?' },
	{ i: '1bt15', l: 1, c: 'b', k: 't', y: 'a', x: 'which app eats most of your day, honestly?' },
	{ i: '1bt16', l: 1, c: 'b', k: 't', y: 'a', x: "what's the last lie you told, even a tiny one?" },
	{
		i: '1bt17',
		l: 1,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's a trend you mocked and then secretly joined?"
	},
	{
		i: '1bt18',
		l: 1,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's your go-to excuse for leaving something early?"
	},
	{
		i: '1bt19',
		l: 1,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's something small you're irrationally scared of?"
	},
	{
		i: '1bt20',
		l: 1,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's the worst gift you ever pretended to love?"
	},
	{
		i: '1bt21',
		l: 1,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what do you always order, and why can't you change?"
	},
	{
		i: '1bt22',
		l: 1,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what would your friends say is your most annoying habit?'
	},
	{
		i: '1bt23',
		l: 1,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's the last thing you were wrong about and wouldn't admit?"
	},
	{
		i: '1bt24',
		l: 1,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's a hill you'd die on that doesn't matter at all?"
	},
	{ i: '1bt25', l: 1, c: 'b', k: 't', y: 'a', x: "what's the most childish thing you still do?" },
	{
		i: '1bt26',
		l: 1,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's the phrase you overuse the most when you text?"
	},
	{
		i: '1bt27',
		l: 1,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's the weirdest compliment you've ever gotten?"
	},
	{
		i: '1bt28',
		l: 1,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's something you did just so you could say you did it?"
	},
	{
		i: '1bt29',
		l: 1,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's a word you can never spell, no matter how many times you try?"
	},
	{
		i: '1bt30',
		l: 1,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's your most irrational opinion about something normal?"
	},
	{ i: '1bd01', l: 1, c: 'b', k: 'd', y: 'a', x: 'paste your last emoji-only message. no edits.' },
	{
		i: '1bd02',
		l: 1,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'send a picture of the last thing you ate, or describe it in brutal detail.'
	},
	{
		i: '1bd03',
		l: 1,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'list the last three things you bought. no edits.'
	},
	{
		i: '1bd04',
		l: 1,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'describe your morning so far like a nature documentary.'
	},
	{
		i: '1bd05',
		l: 1,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'send a picture of your shoes right now, or describe them like a shop listing.'
	},
	{
		i: '1bd06',
		l: 1,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "write a two-line poem about the room you're in."
	},
	{
		i: '1bd07',
		l: 1,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'rank these from best to worst: mornings, mondays, group chats, small talk.'
	},
	{
		i: '1bd08',
		l: 1,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'tell me your screen time from yesterday. no rounding.'
	},
	{
		i: '1bd09',
		l: 1,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'describe your perfect lazy sunday in exactly three sentences.'
	},
	{
		i: '1bd10',
		l: 1,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'finish this sentence honestly: the thing people get wrong about me on day one is'
	},
	{
		i: '1bd11',
		l: 1,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "invent a fake holiday and tell me how we'd celebrate it."
	},
	{
		i: '1bd12',
		l: 1,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "write the text you'd send to get out of plans tonight."
	},
	{
		i: '1bd13',
		l: 1,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'list everything in your pockets or bag right now.'
	},
	{
		i: '1bd14',
		l: 1,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'send a picture of the messiest spot near you, or describe it without mercy.'
	},
	{
		i: '1bd15',
		l: 1,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'give me a ten-second sales pitch for yourself, infomercial style.'
	},
	{
		i: '1bd16',
		l: 1,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'tell me the last thing you said out loud, word for word.'
	},
	{ i: '1bd17', l: 1, c: 'b', k: 'd', y: 'a', x: 'write a one-star review of your own cooking.' },
	{
		i: '1bd18',
		l: 1,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'name three things near you and make up a story that uses all three.'
	},
	{
		i: '1bd19',
		l: 1,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "send a friend a compliment they didn't see coming, then paste what you sent."
	},
	{
		i: '1bd20',
		l: 1,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'describe your ideal pizza and defend every topping.'
	},
	{
		i: '1bd21',
		l: 1,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'pick an actor to play you in a movie about your life, and explain the casting.'
	},
	{
		i: '1bd22',
		l: 1,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'type what your keyboard suggests after "i really need to", three taps, no edits.'
	},
	{
		i: '1bd23',
		l: 1,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'describe yourself using only things in your kitchen.'
	},
	{
		i: '1bd24',
		l: 1,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'tell me the plot of the last dream you remember, like a movie trailer.'
	},
	{ i: '1bd25', l: 1, c: 'b', k: 'd', y: 'a', x: 'write a fake warning label for yourself.' },
	{
		i: '1bd26',
		l: 1,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'list your top three comfort foods in order, no ties.'
	},
	{
		i: '1bd27',
		l: 1,
		c: 'b',
		k: 'd',
		y: 'c',
		r: 'w',
		x: 'five words max, this answer and your next: describe your week.'
	},
	{
		i: '1bd28',
		l: 1,
		c: 'b',
		k: 'd',
		y: 'c',
		r: 'e',
		x: 'no letter e in this answer or your next: tell me what you ate today.'
	},
	{
		i: '1bd29',
		l: 1,
		c: 'b',
		k: 'd',
		y: 'c',
		r: 'u',
		x: "all caps, this answer and your next: what's your biggest pet peeve?"
	},
	{
		i: '1bd30',
		l: 1,
		c: 'b',
		k: 'd',
		y: 'c',
		r: 'q',
		x: "this answer and your next must end with a question mark: ask me what you're curious about."
	},
	{
		i: '1rt01',
		l: 1,
		c: 'r',
		k: 't',
		y: 'a',
		x: 'who was your first crush, and did they ever find out?'
	},
	{
		i: '1rt02',
		l: 1,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the first thing you notice when someone catches your eye?"
	},
	{
		i: '1rt03',
		l: 1,
		c: 'r',
		k: 't',
		y: 'a',
		x: 'which celebrity crush would you be embarrassed to admit?'
	},
	{
		i: '1rt04',
		l: 1,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the cheesiest line that ever actually worked on you?"
	},
	{
		i: '1rt05',
		l: 1,
		c: 'r',
		k: 't',
		y: 'a',
		x: 'how do you flirt when you actually like someone?'
	},
	{
		i: '1rt06',
		l: 1,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what do you think my type is, based on what you've seen so far?"
	},
	{
		i: '1rt07',
		l: 1,
		c: 'r',
		k: 't',
		y: 'a',
		x: 'what would you want us to do on a first date, honestly?'
	},
	{
		i: '1rt08',
		l: 1,
		c: 'r',
		k: 't',
		y: 'a',
		x: 'what small thing instantly makes someone more attractive to you?'
	},
	{
		i: '1rt09',
		l: 1,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the instant turn-off you can never get past?"
	},
	{ i: '1rt10', l: 1, c: 'r', k: 't', y: 'a', x: "what's the most awkward crush you've ever had?" },
	{
		i: '1rt11',
		l: 1,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the best compliment you've ever gotten about your looks?"
	},
	{
		i: '1rt12',
		l: 1,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what do you do when you realize you're blushing?"
	},
	{
		i: '1rt13',
		l: 1,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's your move when you want someone to notice you?"
	},
	{ i: '1rt14', l: 1, c: 'r', k: 't', y: 'a', x: "what's your worst date story in one sentence?" },
	{
		i: '1rt15',
		l: 1,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the longest you've liked someone without saying a word?"
	},
	{ i: '1rt16', l: 1, c: 'r', k: 't', y: 'a', x: 'what do you think your best feature is?' },
	{
		i: '1rt17',
		l: 1,
		c: 'r',
		k: 't',
		y: 'a',
		x: 'what kind of message makes you grin at your phone like an idiot?'
	},
	{
		i: '1rt18',
		l: 1,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the most obvious you've ever been about liking someone?"
	},
	{
		i: '1rt19',
		l: 1,
		c: 'r',
		k: 't',
		y: 'a',
		x: 'what flirting habit of yours is a little too much?'
	},
	{
		i: '1rt20',
		l: 1,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the fastest you've ever fallen for someone?"
	},
	{
		i: '1rt21',
		l: 1,
		c: 'r',
		k: 't',
		y: 'a',
		x: "describe someone you'd still say yes to if they asked you out tomorrow. no names."
	},
	{
		i: '1rt22',
		l: 1,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the sweetest thing you've said to someone at 2am?"
	},
	{ i: '1rt23', l: 1, c: 'r', k: 't', y: 'a', x: 'how do you like to be complimented?' },
	{
		i: '1rt24',
		l: 1,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the riskiest text you've ever sent a crush?"
	},
	{ i: '1rt25', l: 1, c: 'r', k: 't', y: 'a', x: 'what made you say yes to your last date?' },
	{ i: '1rt26', l: 1, c: 'r', k: 't', y: 'a', x: 'what song makes you think of someone specific?' },
	{
		i: '1rt27',
		l: 1,
		c: 'r',
		k: 't',
		y: 'a',
		x: 'what red flag have you ignored because they were cute?'
	},
	{
		i: '1rt28',
		l: 1,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the first thing you'd want to know about me?"
	},
	{ i: '1rt29', l: 1, c: 'r', k: 't', y: 'a', x: 'what would you never admit on a first date?' },
	{
		i: '1rt30',
		l: 1,
		c: 'r',
		k: 't',
		y: 'a',
		x: 'what was your first impression of me from my first message?'
	},
	{
		i: '1rd01',
		l: 1,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'write the flirtiest line you can in 20 seconds.'
	},
	{
		i: '1rd02',
		l: 1,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "compliment me in a way you've never complimented anyone."
	},
	{
		i: '1rd03',
		l: 1,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'describe your ideal first date with me in three sentences.'
	},
	{
		i: '1rd04',
		l: 1,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "pick the one emoji you'd flirt with me in, and explain it."
	},
	{ i: '1rd05', l: 1, c: 'r', k: 'd', y: 'a', x: 'write a pickup line based on my username.' },
	{
		i: '1rd06',
		l: 1,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "describe the outfit you'd wear on a first date you actually cared about."
	},
	{
		i: '1rd07',
		l: 1,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'rate your flirting from one to ten, then prove it in one line.'
	},
	{
		i: '1rd08',
		l: 1,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "write the first message you'd send a crush to start talking."
	},
	{ i: '1rd09', l: 1, c: 'r', k: 'd', y: 'a', x: 'guess three things about me from how i type.' },
	{
		i: '1rd10',
		l: 1,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'write a dating profile bio for me based on this game so far.'
	},
	{
		i: '1rd11',
		l: 1,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "write me a compliment that's only about my brain."
	},
	{ i: '1rd12', l: 1, c: 'r', k: 'd', y: 'a', x: 'tell me something cute about how i play.' },
	{
		i: '1rd13',
		l: 1,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "write a two-line love poem that's terrible on purpose."
	},
	{ i: '1rd14', l: 1, c: 'r', k: 'd', y: 'a', x: 'give me a nickname and explain why.' },
	{
		i: '1rd15',
		l: 1,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "name the first song on a playlist you'd make for a crush, and why."
	},
	{
		i: '1rd16',
		l: 1,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'describe your flirting style as a weather forecast.'
	},
	{
		i: '1rd17',
		l: 1,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "confess the most dramatic thing you've done to get someone's attention."
	},
	{
		i: '1rd18',
		l: 1,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "write the message you'd want to wake up to from someone you like."
	},
	{
		i: '1rd19',
		l: 1,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'finish this sentence: the fastest way to make me blush is'
	},
	{
		i: '1rd20',
		l: 1,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "type the compliment you'd most like to hear from me."
	},
	{ i: '1rd21', l: 1, c: 'r', k: 'd', y: 'a', x: 'describe me as a movie genre and explain.' },
	{
		i: '1rd22',
		l: 1,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "write your best good night text to someone you're into."
	},
	{
		i: '1rd23',
		l: 1,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "tell me the most romantic thing you've ever planned."
	},
	{
		i: '1rd24',
		l: 1,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'name your dream slow-dance song and paint the scene.'
	},
	{
		i: '1rd25',
		l: 1,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "write the first message you'd send me if we'd matched on a dating app."
	},
	{
		i: '1rd26',
		l: 1,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "tell me what you'd order for us on a first date, and why."
	},
	{
		i: '1rd27',
		l: 1,
		c: 'r',
		k: 'd',
		y: 'c',
		r: 'w',
		x: 'five words max, this answer and your next: describe your ideal kiss.'
	},
	{
		i: '1rd28',
		l: 1,
		c: 'r',
		k: 'd',
		y: 'c',
		r: 'q',
		x: 'end this answer and your next with a question mark: flirt with me using only questions.'
	},
	{
		i: '1rd29',
		l: 1,
		c: 'r',
		k: 'd',
		y: 'c',
		r: 'u',
		x: 'all caps, this answer and your next: what personality trait gets you every time?'
	},
	{
		i: '1rd30',
		l: 1,
		c: 'r',
		k: 'd',
		y: 'c',
		r: 'e',
		x: 'no letter e in this answer or your next: what do you find cute in a person?'
	},
	{
		i: '2bt01',
		l: 2,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what would you guess my childhood self got in trouble for most?'
	},
	{
		i: '2bt02',
		l: 2,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what guilty pleasure would you guess is my weakness?'
	},
	{
		i: '2bt03',
		l: 2,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what white lie would you bet i tell my friends almost every week?'
	},
	{ i: '2bt04', l: 2, c: 'b', k: 't', y: 'a', x: "what's your biggest pet peeve in other people?" },
	{
		i: '2bt05',
		l: 2,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's something you pretend to like to keep the peace?"
	},
	{
		i: '2bt06',
		l: 2,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's the weirdest family tradition you grew up with?"
	},
	{
		i: '2bt07',
		l: 2,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what did you want to be when you grew up, and what happened?'
	},
	{
		i: '2bt08',
		l: 2,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's the most trouble you got into without getting caught?"
	},
	{
		i: '2bt09',
		l: 2,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's a childhood fear you never fully outgrew?"
	},
	{ i: '2bt10', l: 2, c: 'b', k: 't', y: 'a', x: 'what do you think my bad mood looks like?' },
	{
		i: '2bt11',
		l: 2,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what would you bet is my most expensive weird habit?'
	},
	{
		i: '2bt12',
		l: 2,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what tiny thing would you bet i'd get dramatic about, based on my texts?"
	},
	{
		i: '2bt13',
		l: 2,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's a compliment you got as a kid that you still remember?"
	},
	{
		i: '2bt14',
		l: 2,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what does your family do that you thought everyone did?'
	},
	{
		i: '2bt15',
		l: 2,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what job would you guess i'd be worst at, based on my habits?"
	},
	{
		i: '2bt16',
		l: 2,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what do you do that you'd hate for anyone to see?"
	},
	{
		i: '2bt17',
		l: 2,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what habit are you trying to quit and keep failing at?'
	},
	{
		i: '2bt18',
		l: 2,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's the nicest thing you've done that nobody knows about?"
	},
	{
		i: '2bt19',
		l: 2,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's the stupidest way you've ever hurt yourself?"
	},
	{
		i: '2bt20',
		l: 2,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's the last thing you cried at that you'd be embarrassed to admit?"
	},
	{ i: '2bt21', l: 2, c: 'b', k: 't', y: 'a', x: "what's the most you thing you've ever done?" },
	{
		i: '2bt22',
		l: 2,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's an opinion you changed recently, and what changed it?"
	},
	{
		i: '2bt23',
		l: 2,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's the most impulsive purchase you don't regret?"
	},
	{
		i: '2bt24',
		l: 2,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's a nickname you had that you'd rather forget?"
	},
	{ i: '2bt25', l: 2, c: 'b', k: 't', y: 'a', x: 'what are you secretly competitive about?' },
	{
		i: '2bt26',
		l: 2,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's the longest you've held a grudge over something small?"
	},
	{ i: '2bt27', l: 2, c: 'b', k: 't', y: 'a', x: "what's the best advice you ignored?" },
	{ i: '2bt28', l: 2, c: 'b', k: 't', y: 'a', x: "what's a skill you lie about having?" },
	{
		i: '2bt29',
		l: 2,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what were you sure about at ten that turned out wrong?'
	},
	{
		i: '2bt30',
		l: 2,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what do you do alone that would surprise people?'
	},
	{
		i: '2bd01',
		l: 2,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'send a picture of the oldest thing you own, or describe it and how you got it.'
	},
	{
		i: '2bd02',
		l: 2,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'describe your childhood bedroom in three details.'
	},
	{
		i: '2bd03',
		l: 2,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'write your own fake obituary in one dramatic line.'
	},
	{
		i: '2bd04',
		l: 2,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'tell me your most used emoji and the story behind it.'
	},
	{
		i: '2bd05',
		l: 2,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "send a picture of what's on your desk or table, or list all of it."
	},
	{
		i: '2bd06',
		l: 2,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'write the most passive-aggressive note you could leave a roommate.'
	},
	{
		i: '2bd07',
		l: 2,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'type out a saying you grew up hearing at home, the exact words.'
	},
	{
		i: '2bd08',
		l: 2,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'describe your worst habit like a movie trailer narrator.'
	},
	{
		i: '2bd09',
		l: 2,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'list your three guilty-pleasure songs right now, no edits.'
	},
	{ i: '2bd10', l: 2, c: 'b', k: 'd', y: 'a', x: 'write a haiku about your last argument.' },
	{
		i: '2bd11',
		l: 2,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'describe the last meal you cooked as if you were on a cooking show.'
	},
	{
		i: '2bd12',
		l: 2,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'type out a real excuse you once used to cancel plans.'
	},
	{
		i: '2bd13',
		l: 2,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "tell me one thing you'd ban forever if you were in charge."
	},
	{
		i: '2bd14',
		l: 2,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'send a picture of the last thing you bought, or tell me what it was and why.'
	},
	{
		i: '2bd15',
		l: 2,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "tell me the most embarrassing thing on your phone that isn't private."
	},
	{
		i: '2bd16',
		l: 2,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'write a review of your own sense of humor, like a harsh critic.'
	},
	{
		i: '2bd17',
		l: 2,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'describe a family dinner at your house in five sentences.'
	},
	{
		i: '2bd18',
		l: 2,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "pitch your comfort show to me like i've never heard of it."
	},
	{
		i: '2bd19',
		l: 2,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'confess something you did as a kid that you never got caught for.'
	},
	{ i: '2bd20', l: 2, c: 'b', k: 'd', y: 'a', x: 'rank your top three childhood snacks.' },
	{
		i: '2bd21',
		l: 2,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'write a one-line text to your ten-year-old self.'
	},
	{
		i: '2bd22',
		l: 2,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'describe your last weekend using only song titles.'
	},
	{
		i: '2bd23',
		l: 2,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'tell me your weirdest food combination and defend it.'
	},
	{ i: '2bd24', l: 2, c: 'b', k: 'd', y: 'a', x: 'make up a new word and give it a definition.' },
	{
		i: '2bd25',
		l: 2,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'send a thank-you to someone who helped you recently, then paste what you sent.'
	},
	{
		i: '2bd26',
		l: 2,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'tell me what your open browser tabs say about you, top three.'
	},
	{
		i: '2bd27',
		l: 2,
		c: 'b',
		k: 'd',
		y: 'c',
		r: 'w',
		x: 'five words max, this answer and your next: describe your childhood.'
	},
	{
		i: '2bd28',
		l: 2,
		c: 'b',
		k: 'd',
		y: 'c',
		r: 'u',
		x: "all caps, this answer and your next: what's the most overrated thing ever?"
	},
	{
		i: '2bd29',
		l: 2,
		c: 'b',
		k: 'd',
		y: 'c',
		r: 'q',
		x: 'this answer and your next must end with a question mark: what would you ask your ten-year-old self?'
	},
	{
		i: '2bd30',
		l: 2,
		c: 'b',
		k: 'd',
		y: 'c',
		r: 'e',
		x: 'no letter e in this answer or your next: what was your first job like?'
	},
	{
		i: '2rt01',
		l: 2,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the first thing you'd want to know about my dating history?"
	},
	{
		i: '2rt02',
		l: 2,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's a dating app habit you'd never put in your bio?"
	},
	{
		i: '2rt03',
		l: 2,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the worst first date you've been on, and how did it end?"
	},
	{
		i: '2rt04',
		l: 2,
		c: 'r',
		k: 't',
		y: 'a',
		x: 'what flirty habit would you bet my friends say i have?'
	},
	{
		i: '2rt05',
		l: 2,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's a text from a crush you've reread too many times?"
	},
	{
		i: '2rt06',
		l: 2,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the longest you've waited to reply to a crush on purpose?"
	},
	{
		i: '2rt07',
		l: 2,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the first thing you'd notice about me if we matched?"
	},
	{
		i: '2rt08',
		l: 2,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the most out-of-character thing you've done for someone you liked?"
	},
	{
		i: '2rt09',
		l: 2,
		c: 'r',
		k: 't',
		y: 'a',
		x: 'what romantic movie moment do you secretly want for yourself?'
	},
	{
		i: '2rt10',
		l: 2,
		c: 'r',
		k: 't',
		y: 'a',
		x: "if you've had a first kiss, how bad was it? if not, how do you picture it?"
	},
	{ i: '2rt11', l: 2, c: 'r', k: 't', y: 'a', x: "what's a dating rule you swear by?" },
	{
		i: '2rt12',
		l: 2,
		c: 'r',
		k: 't',
		y: 'a',
		x: 'what would you order for us on a first date, and why?'
	},
	{
		i: '2rt13',
		l: 2,
		c: 'r',
		k: 't',
		y: 'a',
		x: 'how do you show someone you like them without saying it?'
	},
	{
		i: '2rt14',
		l: 2,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the cheesiest thing you've done for someone and loved?"
	},
	{ i: '2rt15', l: 2, c: 'r', k: 't', y: 'a', x: 'what kind of laugh gets you every time?' },
	{
		i: '2rt16',
		l: 2,
		c: 'r',
		k: 't',
		y: 'a',
		x: 'what do people only find out about you on the third date?'
	},
	{
		i: '2rt17',
		l: 2,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the strangest place you've caught a crush?"
	},
	{
		i: '2rt18',
		l: 2,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's a text you sent a crush that you'd unsend if you could?"
	},
	{
		i: '2rt19',
		l: 2,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what makes you think someone's out of your league?"
	},
	{
		i: '2rt20',
		l: 2,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the most embarrassing way you've tried to impress someone?"
	},
	{
		i: '2rt21',
		l: 2,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the best way someone has ever asked you out?"
	},
	{
		i: '2rt22',
		l: 2,
		c: 'r',
		k: 't',
		y: 'a',
		x: 'how long does it take you to know if you like someone?'
	},
	{
		i: '2rt23',
		l: 2,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the most attractive thing someone can say to you?"
	},
	{ i: '2rt24', l: 2, c: 'r', k: 't', y: 'a', x: "what's a crush you never told anyone about?" },
	{
		i: '2rt25',
		l: 2,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the cutest thing someone has done on a date with you?"
	},
	{ i: '2rt26', l: 2, c: 'r', k: 't', y: 'a', x: "what's your biggest first-date fear?" },
	{
		i: '2rt27',
		l: 2,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the most spontaneous romantic thing you've done?"
	},
	{
		i: '2rt28',
		l: 2,
		c: 'r',
		k: 't',
		y: 'a',
		x: 'what do you secretly hope people notice about you?'
	},
	{
		i: '2rt29',
		l: 2,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the worst way someone has ended things with you?"
	},
	{
		i: '2rt30',
		l: 2,
		c: 'r',
		k: 't',
		y: 'a',
		x: 'what would make you fall for someone in one night?'
	},
	{
		i: '2rd01',
		l: 2,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'write the perfect opening message for a dating app, right now.'
	},
	{
		i: '2rd02',
		l: 2,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'describe your dream date in five words, then in fifty.'
	},
	{
		i: '2rd03',
		l: 2,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'rewrite the worst pickup line you know so it actually works.'
	},
	{
		i: '2rd04',
		l: 2,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'write my dating app bio in one honest sentence.'
	},
	{
		i: '2rd05',
		l: 2,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "tell me the emoji you send a crush when you're nervous, and why that one."
	},
	{
		i: '2rd06',
		l: 2,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "describe what you'd want to hear from someone you like at midnight."
	},
	{
		i: '2rd07',
		l: 2,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'write a flirty text without using the words cute, hot or you.'
	},
	{
		i: '2rd08',
		l: 2,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'name three things that would make me a good date, based on this game.'
	},
	{
		i: '2rd09',
		l: 2,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'write a short love letter to your favorite food.'
	},
	{
		i: '2rd10',
		l: 2,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'describe the moment you knew a date was going well, in slow motion.'
	},
	{
		i: '2rd11',
		l: 2,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'give me the most flirtatious compliment you can, but make it about my taste.'
	},
	{
		i: '2rd12',
		l: 2,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'write a fake movie title about our game so far and a one-line plot.'
	},
	{
		i: '2rd13',
		l: 2,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "tell me the most charming thing you've ever said, word for word."
	},
	{
		i: '2rd14',
		l: 2,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "write the text you'd send after a first date that went perfectly."
	},
	{
		i: '2rd15',
		l: 2,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'describe your flirting in the style of a sports commentator.'
	},
	{
		i: '2rd16',
		l: 2,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "give me three conversation starters you'd use on me."
	},
	{
		i: '2rd17',
		l: 2,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'write a dramatic soap-opera line confessing your feelings for a sandwich.'
	},
	{
		i: '2rd18',
		l: 2,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'tell me the last thing that made you blush, and make it sound smooth.'
	},
	{ i: '2rd19', l: 2, c: 'r', k: 'd', y: 'a', x: 'describe the perfect date night as a recipe.' },
	{
		i: '2rd20',
		l: 2,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "confess the cringiest flirty text you've ever sent, as close to word for word as you can."
	},
	{
		i: '2rd21',
		l: 2,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'write a two-sentence romance novel starring you and me.'
	},
	{
		i: '2rd22',
		l: 2,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "tell me where you'd take me on a first date and what we'd do."
	},
	{ i: '2rd23', l: 2, c: 'r', k: 'd', y: 'a', x: 'describe your crush style as a horoscope.' },
	{
		i: '2rd24',
		l: 2,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'write a compliment for me that would work in a wedding speech.'
	},
	{
		i: '2rd25',
		l: 2,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'pick a song that sounds like flirting to you, and explain.'
	},
	{
		i: '2rd26',
		l: 2,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "list three things you'd want to learn about me on a date."
	},
	{
		i: '2rd27',
		l: 2,
		c: 'r',
		k: 'd',
		y: 'c',
		r: 'w',
		x: 'five words max, this answer and your next: what makes someone irresistible?'
	},
	{
		i: '2rd28',
		l: 2,
		c: 'r',
		k: 'd',
		y: 'c',
		r: 'u',
		x: "all caps, this answer and your next: what's the best date idea ever?"
	},
	{
		i: '2rd29',
		l: 2,
		c: 'r',
		k: 'd',
		y: 'c',
		r: 'q',
		x: 'end this answer and your next with a question mark: ask me out, badly.'
	},
	{
		i: '2rd30',
		l: 2,
		c: 'r',
		k: 'd',
		y: 'c',
		r: 'e',
		x: 'no letter e in this answer or your next: tell me your idea of a good date.'
	},
	{
		i: '3bt01',
		l: 3,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what do you hope your friends say about you when you're not there?"
	},
	{
		i: '3bt02',
		l: 3,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what do you hide from your friends about how you're actually doing?"
	},
	{
		i: '3bt03',
		l: 3,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'who do you act most differently around, and how?'
	},
	{
		i: '3bt04',
		l: 3,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what do you think living with me would be like?'
	},
	{
		i: '3bt05',
		l: 3,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what role would you guess i play in my friend group?'
	},
	{
		i: '3bt06',
		l: 3,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what habit of mine would you guess annoys people most?'
	},
	{
		i: '3bt07',
		l: 3,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what talent would you guess i'm hiding from my friends?"
	},
	{
		i: '3bt08',
		l: 3,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what do you do when you're completely alone that nobody knows?"
	},
	{
		i: '3bt09',
		l: 3,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's the most loyal thing you'd guess i'd do for someone i love?"
	},
	{
		i: '3bt10',
		l: 3,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'who do you text first when something good happens, and why them?'
	},
	{
		i: '3bt11',
		l: 3,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what are you afraid people would think if they really knew you?'
	},
	{
		i: '3bt12',
		l: 3,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'when did you last feel left out, and what did you do?'
	},
	{
		i: '3bt13',
		l: 3,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's the most loyal thing you've done for a friend?"
	},
	{
		i: '3bt14',
		l: 3,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'from my answers so far, what do you think i care about most?'
	},
	{
		i: '3bt15',
		l: 3,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's one question you'd be scared to have me ask you back?"
	},
	{
		i: '3bt16',
		l: 3,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what do you only do at the end of a really long day?'
	},
	{
		i: '3bt17',
		l: 3,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'who would you message at 3am, and what makes them the one?'
	},
	{
		i: '3bt18',
		l: 3,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'which group chat would you die if anyone else saw?'
	},
	{
		i: '3bt19',
		l: 3,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's the most awkward silence you've ever caused?"
	},
	{
		i: '3bt20',
		l: 3,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what compliment can you never accept without deflecting?'
	},
	{
		i: '3bt21',
		l: 3,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's something you've never said to the person who knows you best?"
	},
	{
		i: '3bt22',
		l: 3,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's the most embarrassing thing you've done to fit in?"
	},
	{ i: '3bt23', l: 3, c: 'b', k: 't', y: 'a', x: "what's your biggest social fear?" },
	{
		i: '3bt24',
		l: 3,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's a lie you told to get out of hanging out?"
	},
	{ i: '3bt25', l: 3, c: 'b', k: 't', y: 'a', x: 'when did you feel loneliest in a crowd?' },
	{
		i: '3bt26',
		l: 3,
		c: 'b',
		k: 't',
		y: 'a',
		x: "how do you act when you're jealous of a friend?"
	},
	{
		i: '3bt27',
		l: 3,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what do you do to seem more interesting than you are?'
	},
	{
		i: '3bt28',
		l: 3,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's the kindest thing a friend has done for you?"
	},
	{
		i: '3bt29',
		l: 3,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what do you miss about who you were five years ago?'
	},
	{
		i: '3bt30',
		l: 3,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what do you think your first impression is like?'
	},
	{
		i: '3bd01',
		l: 3,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "send a kind message to a friend you haven't talked to in a while, then paste what you sent."
	},
	{ i: '3bd02', l: 3, c: 'b', k: 'd', y: 'a', x: 'describe your friend group as a sitcom cast.' },
	{
		i: '3bd03',
		l: 3,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'send a picture of something a friend gave you, or describe it and who gave it.'
	},
	{
		i: '3bd04',
		l: 3,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "write the group chat message you'd send if you won the lottery."
	},
	{
		i: '3bd05',
		l: 3,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'tell me the last thing that made you laugh in a group chat, as close to word for word as you can.'
	},
	{
		i: '3bd06',
		l: 3,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'describe your perfect night in with nobody around.'
	},
	{
		i: '3bd07',
		l: 3,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "write a two-line toast for someone you'd want to see happy forever."
	},
	{
		i: '3bd08',
		l: 3,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "tell me which friend you'd want with you in a zombie apocalypse, and why."
	},
	{ i: '3bd09', l: 3, c: 'b', k: 'd', y: 'a', x: 'confess the last time you faked being busy.' },
	{
		i: '3bd10',
		l: 3,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'describe yourself the way the person who knows you best would, in their words.'
	},
	{
		i: '3bd11',
		l: 3,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "list three things you do when nobody's watching."
	},
	{
		i: '3bd12',
		l: 3,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'write the most dramatic we-need-to-talk text about something tiny.'
	},
	{
		i: '3bd13',
		l: 3,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'send a picture of the last thing that made you smile today, or describe it.'
	},
	{
		i: '3bd14',
		l: 3,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'describe your social battery right now as a weather report.'
	},
	{
		i: '3bd15',
		l: 3,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "tell me an inside joke, then try to explain why it's funny."
	},
	{
		i: '3bd16',
		l: 3,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'write a short apology to someone you were short with this week, and paste it here.'
	},
	{
		i: '3bd17',
		l: 3,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "tell me the best night out you've ever had in three sentences."
	},
	{
		i: '3bd18',
		l: 3,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'describe the kind of friend you are as a job listing.'
	},
	{
		i: '3bd19',
		l: 3,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'list the nicknames your friends have for you, and the story behind one.'
	},
	{
		i: '3bd20',
		l: 3,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'write a one-line review of your own texting habits.'
	},
	{
		i: '3bd21',
		l: 3,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'describe how you act at a party where you know nobody.'
	},
	{
		i: '3bd22',
		l: 3,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'tell me a story that gets funnier every time you tell it, in five lines.'
	},
	{
		i: '3bd23',
		l: 3,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "confess the most childish reason you've been mad at a friend."
	},
	{
		i: '3bd24',
		l: 3,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'write the rules of your friend group as if they were laws.'
	},
	{
		i: '3bd25',
		l: 3,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'send a picture of your favorite mug or cup, or describe it like a museum piece.'
	},
	{
		i: '3bd26',
		l: 3,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'describe your last argument as a news headline.'
	},
	{
		i: '3bd27',
		l: 3,
		c: 'b',
		k: 'd',
		y: 'c',
		r: 'w',
		x: 'five words max, this answer and your next: describe the person who knows you best.'
	},
	{
		i: '3bd28',
		l: 3,
		c: 'b',
		k: 'd',
		y: 'c',
		r: 'e',
		x: 'no letter e in this answer or your next: what do you do on a friday night?'
	},
	{
		i: '3bd29',
		l: 3,
		c: 'b',
		k: 'd',
		y: 'c',
		r: 'q',
		x: "this answer and your next must end with a question mark: what's something you're scared to ask your friends?"
	},
	{
		i: '3bd30',
		l: 3,
		c: 'b',
		k: 'd',
		y: 'c',
		r: 'u',
		x: "all caps, this answer and your next: what's your best quality as a friend?"
	},
	{
		i: '3rt01',
		l: 3,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the best kiss you've had or imagined, the full messy version?"
	},
	{
		i: '3rt02',
		l: 3,
		c: 'r',
		k: 't',
		y: 'a',
		x: 'what do you think my nervous tell is around someone i like?'
	},
	{
		i: '3rt03',
		l: 3,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what do you do with your hands when you're flirting?"
	},
	{
		i: '3rt04',
		l: 3,
		c: 'r',
		k: 't',
		y: 'a',
		x: 'when did you first feel real chemistry with someone?'
	},
	{
		i: '3rt05',
		l: 3,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the romantic gesture you've always wanted from someone?"
	},
	{ i: '3rt06', l: 3, c: 'r', k: 't', y: 'a', x: 'what do you think would make me blush fastest?' },
	{
		i: '3rt07',
		l: 3,
		c: 'r',
		k: 't',
		y: 'a',
		x: 'what was your first impression of me, honestly?'
	},
	{
		i: '3rt08',
		l: 3,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the closest you've come to kissing someone, then backed out?"
	},
	{
		i: '3rt09',
		l: 3,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's a look someone gave you that you still remember?"
	},
	{ i: '3rt10', l: 3, c: 'r', k: 't', y: 'a', x: "what's the most awkward kiss you've ever had?" },
	{ i: '3rt11', l: 3, c: 'r', k: 't', y: 'a', x: 'what makes a kiss good, in your opinion?' },
	{ i: '3rt12', l: 3, c: 'r', k: 't', y: 'a', x: 'how do you know when someone likes you back?' },
	{
		i: '3rt13',
		l: 3,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the most romantic place you've ever kissed someone?"
	},
	{
		i: '3rt14',
		l: 3,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's a crush that turned into something real?"
	},
	{
		i: '3rt15',
		l: 3,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the most someone has surprised you on a date?"
	},
	{
		i: '3rt16',
		l: 3,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the cutest thing that ever made you nervous?"
	},
	{
		i: '3rt17',
		l: 3,
		c: 'r',
		k: 't',
		y: 'a',
		x: 'what romantic moment do you replay in your head?'
	},
	{
		i: '3rt18',
		l: 3,
		c: 'r',
		k: 't',
		y: 'a',
		x: 'who gave you butterflies most recently? no names, just describe them.'
	},
	{ i: '3rt19', l: 3, c: 'r', k: 't', y: 'a', x: 'what small thing makes you feel wanted?' },
	{
		i: '3rt20',
		l: 3,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the most daring thing you've done to get a kiss?"
	},
	{
		i: '3rt21',
		l: 3,
		c: 'r',
		k: 't',
		y: 'a',
		x: 'what makes you want to kiss someone in the middle of a conversation?'
	},
	{
		i: '3rt22',
		l: 3,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the best slow moment you've had with someone?"
	},
	{ i: '3rt23', l: 3, c: 'r', k: 't', y: 'a', x: 'what about me would you want to know better?' },
	{ i: '3rt24', l: 3, c: 'r', k: 't', y: 'a', x: "what's your favorite kind of tension?" },
	{
		i: '3rt25',
		l: 3,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the cheesiest romantic thing you secretly love?"
	},
	{ i: '3rt26', l: 3, c: 'r', k: 't', y: 'a', x: 'what makes you shy around someone?' },
	{
		i: '3rt27',
		l: 3,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the best thing someone said to you right before kissing you?"
	},
	{ i: '3rt28', l: 3, c: 'r', k: 't', y: 'a', x: 'when did you last feel really wanted?' },
	{ i: '3rt29', l: 3, c: 'r', k: 't', y: 'a', x: "what's your idea of a perfect almost-kiss?" },
	{
		i: '3rt30',
		l: 3,
		c: 'r',
		k: 't',
		y: 'a',
		x: 'what in this game so far has made you smile the most?'
	},
	{
		i: '3rd01',
		l: 3,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'describe a first kiss like a slow movie scene, real or imagined.'
	},
	{
		i: '3rd02',
		l: 3,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "write the line you'd say right before a first kiss."
	},
	{
		i: '3rd03',
		l: 3,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "tell me what you'd do if you knew i was nervous too."
	},
	{
		i: '3rd04',
		l: 3,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "describe how you'd flirt with me at a party, step by step."
	},
	{
		i: '3rd05',
		l: 3,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "write the message you'd send so i'd know you like me, without saying it."
	},
	{
		i: '3rd06',
		l: 3,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'rate our chemistry in this game and explain the score.'
	},
	{
		i: '3rd07',
		l: 3,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'describe the moment before a perfect kiss in three sentences.'
	},
	{
		i: '3rd08',
		l: 3,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'write a compliment about my answers so far that would make me blush.'
	},
	{
		i: '3rd09',
		l: 3,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "tell me the most romantic thing you'd do for someone you're into."
	},
	{
		i: '3rd10',
		l: 3,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'describe your ideal slow dance, music included.'
	},
	{ i: '3rd11', l: 3, c: 'r', k: 'd', y: 'a', x: "write the text you'd send me if you missed me." },
	{
		i: '3rd12',
		l: 3,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "confess the most nervous text you've ever sent, as close to word for word as you can."
	},
	{ i: '3rd13', l: 3, c: 'r', k: 'd', y: 'a', x: 'describe the kind of hug you like best.' },
	{
		i: '3rd14',
		l: 3,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'write a two-line poem about the first time we talked.'
	},
	{
		i: '3rd15',
		l: 3,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "tell me what you'd whisper if we were in the back row of a cinema."
	},
	{
		i: '3rd16',
		l: 3,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'describe what makes you nervous about me, if anything.'
	},
	{
		i: '3rd17',
		l: 3,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'write the most romantic sentence you can that includes the word pancakes.'
	},
	{
		i: '3rd18',
		l: 3,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "describe me using only nice things you've guessed so far."
	},
	{
		i: '3rd19',
		l: 3,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'tell me the most romantic thing a song lyric has made you feel.'
	},
	{
		i: '3rd20',
		l: 3,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'write the trailer for our first date, if we ever had one.'
	},
	{
		i: '3rd21',
		l: 3,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "tell me what you'd do if i held your hand right now."
	},
	{
		i: '3rd22',
		l: 3,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'describe your perfect rainy day with someone you like.'
	},
	{
		i: '3rd23',
		l: 3,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'write the flirtiest sentence you can without being explicit.'
	},
	{
		i: '3rd24',
		l: 3,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "tell me the first thing you'd want to do on a date with me."
	},
	{
		i: '3rd25',
		l: 3,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'describe your almost-kiss story, the one that still annoys you.'
	},
	{ i: '3rd26', l: 3, c: 'r', k: 'd', y: 'a', x: "write a note you'd leave on someone's pillow." },
	{
		i: '3rd27',
		l: 3,
		c: 'r',
		k: 'd',
		y: 'c',
		r: 'w',
		x: 'five words max, this answer and your next: describe our chemistry.'
	},
	{
		i: '3rd28',
		l: 3,
		c: 'r',
		k: 'd',
		y: 'c',
		r: 'q',
		x: 'end this answer and your next with a question mark: ask me something that would make me blush.'
	},
	{
		i: '3rd29',
		l: 3,
		c: 'r',
		k: 'd',
		y: 'c',
		r: 'u',
		x: "all caps, this answer and your next: what's the most romantic thing ever?"
	},
	{
		i: '3rd30',
		l: 3,
		c: 'r',
		k: 'd',
		y: 'c',
		r: 'e',
		x: 'no letter e in this answer or your next: what would you plan if we had a night out?'
	},
	{
		i: '4bt01',
		l: 4,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's an opinion you keep quiet because of the reaction you'd get?"
	},
	{ i: '4bt02', l: 4, c: 'b', k: 't', y: 'a', x: "what's a small regret you still think about?" },
	{
		i: '4bt03',
		l: 4,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'who are you most jealous of, and what exactly do they have?'
	},
	{ i: '4bt04', l: 4, c: 'b', k: 't', y: 'a', x: 'how do you act in a fight, honestly?' },
	{
		i: '4bt05',
		l: 4,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what are you insecure about that most people never notice?'
	},
	{
		i: '4bt06',
		l: 4,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'from my answers so far, what would i never compromise on?'
	},
	{ i: '4bt07', l: 4, c: 'b', k: 't', y: 'a', x: "what's a mistake you keep making the same way?" },
	{
		i: '4bt08',
		l: 4,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'judging by my texts, what would i never admit to you?'
	},
	{
		i: '4bt09',
		l: 4,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's something you said that you wish you could take back?"
	},
	{
		i: '4bt10',
		l: 4,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what argument do you still win in your head, years later?'
	},
	{ i: '4bt11', l: 4, c: 'b', k: 't', y: 'a', x: 'what do you judge people for that you also do?' },
	{
		i: '4bt12',
		l: 4,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's the hardest thing you've had to forgive?"
	},
	{
		i: '4bt13',
		l: 4,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what makes you lose respect for someone instantly?'
	},
	{ i: '4bt14', l: 4, c: 'b', k: 't', y: 'a', x: 'when were you last truly angry, and why?' },
	{
		i: '4bt15',
		l: 4,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's a belief you had until someone changed your mind?"
	},
	{
		i: '4bt16',
		l: 4,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what are you proud of that you never get to talk about?'
	},
	{
		i: '4bt17',
		l: 4,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's your biggest flaw in any kind of relationship?"
	},
	{
		i: '4bt18',
		l: 4,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what compliment would i brush off, from how we've talked so far?"
	},
	{
		i: '4bt19',
		l: 4,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'how do i come across over text, and what about me surprised you?'
	},
	{ i: '4bt20', l: 4, c: 'b', k: 't', y: 'a', x: 'what do you pretend not to care about?' },
	{
		i: '4bt21',
		l: 4,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's the worst decision you made that worked out anyway?"
	},
	{
		i: '4bt22',
		l: 4,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'which of my answers so far do you doubt the most?'
	},
	{
		i: '4bt23',
		l: 4,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'if i went quiet on you tonight, what would you guess about me?'
	},
	{
		i: '4bt24',
		l: 4,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what would you trust me with after this chat, if anything?'
	},
	{ i: '4bt25', l: 4, c: 'b', k: 't', y: 'a', x: 'when do you feel most like yourself?' },
	{
		i: '4bt26',
		l: 4,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what part of your personality are you still working on?'
	},
	{
		i: '4bt27',
		l: 4,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what have you apologized for that you didn't mean?"
	},
	{
		i: '4bt28',
		l: 4,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's the last thing that made you feel small?"
	},
	{
		i: '4bt29',
		l: 4,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's the most honest thing you've told someone that hurt them?"
	},
	{ i: '4bt30', l: 4, c: 'b', k: 't', y: 'a', x: 'what do you wish people asked you about?' },
	{
		i: '4bd01',
		l: 4,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "write a text you've drafted and never sent, or one like it, names removed."
	},
	{
		i: '4bd02',
		l: 4,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'rank these for yourself: honesty, loyalty, kindness, ambition. one line on the top one.'
	},
	{
		i: '4bd03',
		l: 4,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'tell me the last thing you argued about, then argue the other side.'
	},
	{
		i: '4bd04',
		l: 4,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "send a picture of something you're proud of making, or describe it."
	},
	{
		i: '4bd05',
		l: 4,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'write a short apology you owe someone, names removed.'
	},
	{ i: '4bd06', l: 4, c: 'b', k: 'd', y: 'a', x: 'describe your temper as a weather forecast.' },
	{
		i: '4bd07',
		l: 4,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "list three things you'd change about yourself and one you never would."
	},
	{
		i: '4bd08',
		l: 4,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'write a one-sentence review of how you handle conflict.'
	},
	{
		i: '4bd09',
		l: 4,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "confess the pettiest thing you've done out of jealousy."
	},
	{
		i: '4bd10',
		l: 4,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "describe the version of you that shows up when you're stressed."
	},
	{
		i: '4bd11',
		l: 4,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'write two lines to your past self about one thing you regret.'
	},
	{
		i: '4bd12',
		l: 4,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'tell me a quiet opinion you hold, and defend it in three sentences.'
	},
	{
		i: '4bd13',
		l: 4,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'describe your biggest insecurity as if it were a character in a play.'
	},
	{
		i: '4bd14',
		l: 4,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "send a kind message to someone you've drifted from, and paste what you sent."
	},
	{
		i: '4bd15',
		l: 4,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "write the speech you'd give at your own trial for your worst habit."
	},
	{
		i: '4bd16',
		l: 4,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'tell me the best and the worst thing about being you, one line each.'
	},
	{ i: '4bd17', l: 4, c: 'b', k: 'd', y: 'a', x: 'describe a moment you felt really respected.' },
	{
		i: '4bd18',
		l: 4,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'write the terms and conditions for being your friend.'
	},
	{
		i: '4bd19',
		l: 4,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'send a picture of a note, card or letter you kept, or describe why you kept it.'
	},
	{
		i: '4bd20',
		l: 4,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'describe the last time you were wrong, as a news report.'
	},
	{
		i: '4bd21',
		l: 4,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'write three sentences your future self would want you to read.'
	},
	{
		i: '4bd22',
		l: 4,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'confess a time you were jealous and hid it well.'
	},
	{ i: '4bd23', l: 4, c: 'b', k: 'd', y: 'a', x: "describe what you look like when you're lying." },
	{
		i: '4bd24',
		l: 4,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "tell me what you'd say to someone you've wronged, if they were reading this."
	},
	{
		i: '4bd25',
		l: 4,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'write your own reference letter, flaws first, like a former boss would.'
	},
	{ i: '4bd26', l: 4, c: 'b', k: 'd', y: 'a', x: 'describe a moment you stood up for yourself.' },
	{
		i: '4bd27',
		l: 4,
		c: 'b',
		k: 'd',
		y: 'c',
		r: 'w',
		x: "five words max, this answer and your next: what's your biggest regret?"
	},
	{
		i: '4bd28',
		l: 4,
		c: 'b',
		k: 'd',
		y: 'c',
		r: 'e',
		x: "no letter e in this answer or your next: what's a fight you still think about?"
	},
	{
		i: '4bd29',
		l: 4,
		c: 'b',
		k: 'd',
		y: 'c',
		r: 'u',
		x: 'all caps, this answer and your next: what will you never forgive?'
	},
	{
		i: '4bd30',
		l: 4,
		c: 'b',
		k: 'd',
		y: 'c',
		r: 'q',
		x: "this answer and your next must end with a question mark: what's a question you always avoid?"
	},
	{
		i: '4rt01',
		l: 4,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the best kiss you've ever had, and what made it?"
	},
	{
		i: '4rt02',
		l: 4,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what physical feature do you notice first and can't stop noticing?"
	},
	{
		i: '4rt03',
		l: 4,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the longest relationship you've had, and why did it end?"
	},
	{
		i: '4rt04',
		l: 4,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the most attractive thing someone can wear?"
	},
	{
		i: '4rt05',
		l: 4,
		c: 'r',
		k: 't',
		y: 'a',
		x: 'what do you want most from being with someone, and what would you never accept?'
	},
	{
		i: '4rt06',
		l: 4,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the most tension you've felt with someone you never kissed?"
	},
	{ i: '4rt07', l: 4, c: 'r', k: 't', y: 'a', x: "what's your favorite kind of kiss?" },
	{ i: '4rt08', l: 4, c: 'r', k: 't', y: 'a', x: "what's a romantic mistake you'd make again?" },
	{ i: '4rt09', l: 4, c: 'r', k: 't', y: 'a', x: 'what makes someone irresistible to you?' },
	{
		i: '4rt10',
		l: 4,
		c: 'r',
		k: 't',
		y: 'a',
		x: 'what would make you jealous of me, even a little?'
	},
	{
		i: '4rt11',
		l: 4,
		c: 'r',
		k: 't',
		y: 'a',
		x: 'what did an ex do that you still compare people to?'
	},
	{
		i: '4rt12',
		l: 4,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the boldest move you'd want me to make, right now?"
	},
	{
		i: '4rt13',
		l: 4,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what does confidence look like when it's attractive to you?"
	},
	{
		i: '4rt14',
		l: 4,
		c: 'r',
		k: 't',
		y: 'a',
		x: 'where do you love being kissed, other than your lips?'
	},
	{
		i: '4rt15',
		l: 4,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the strongest attraction you've felt to someone you didn't even like?"
	},
	{
		i: '4rt16',
		l: 4,
		c: 'r',
		k: 't',
		y: 'a',
		x: "when did you almost say i love you, and didn't?"
	},
	{
		i: '4rt17',
		l: 4,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what do you find attractive that most people don't?"
	},
	{ i: '4rt18', l: 4, c: 'r', k: 't', y: 'a', x: 'when did you last make the first move?' },
	{
		i: '4rt19',
		l: 4,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's a thing about me you'd like to find out slowly?"
	},
	{
		i: '4rt20',
		l: 4,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's your weakness when someone flirts with you?"
	},
	{
		i: '4rt21',
		l: 4,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the worst breakup line you've heard or used?"
	},
	{
		i: '4rt22',
		l: 4,
		c: 'r',
		k: 't',
		y: 'a',
		x: "how do you act when you're really into someone?"
	},
	{
		i: '4rt23',
		l: 4,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the most someone has surprised you physically, in a good way?"
	},
	{ i: '4rt24', l: 4, c: 'r', k: 't', y: 'a', x: "what's a kiss you regret?" },
	{ i: '4rt25', l: 4, c: 'r', k: 't', y: 'a', x: "what's the best way to end a date?" },
	{
		i: '4rt26',
		l: 4,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what do you find hot that you're a bit embarrassed about?"
	},
	{
		i: '4rt27',
		l: 4,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the most intense eye contact you've had with someone?"
	},
	{
		i: '4rt28',
		l: 4,
		c: 'r',
		k: 't',
		y: 'a',
		x: 'what relationship pattern do you keep repeating?'
	},
	{
		i: '4rt29',
		l: 4,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the most attractive thing about me so far?"
	},
	{
		i: '4rt30',
		l: 4,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the closest you've been to falling for someone you shouldn't?"
	},
	{
		i: '4rd01',
		l: 4,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'describe your best kiss ever in three sentences, no names.'
	},
	{
		i: '4rd02',
		l: 4,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "tell me what you'd do if we were alone on a long drive."
	},
	{
		i: '4rd03',
		l: 4,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "describe the most attractive person you've seen this week, no names."
	},
	{
		i: '4rd04',
		l: 4,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "write the text you'd send a crush you can't stop thinking about."
	},
	{
		i: '4rd05',
		l: 4,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'describe what tension feels like to you, in detail.'
	},
	{
		i: '4rd06',
		l: 4,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'tell me the most romantic thing an ex did, no names.'
	},
	{
		i: '4rd07',
		l: 4,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'describe your ideal kiss: where, when, and how long.'
	},
	{
		i: '4rd08',
		l: 4,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'write a line that would make me want to kiss you.'
	},
	{
		i: '4rd09',
		l: 4,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "describe what you'd wear if you wanted to drive someone crazy."
	},
	{
		i: '4rd10',
		l: 4,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'tell me what someone could do with their eyes to get you.'
	},
	{
		i: '4rd11',
		l: 4,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'write the slowest, most romantic sentence you can.'
	},
	{
		i: '4rd12',
		l: 4,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'describe the moment you knew someone wanted you.'
	},
	{
		i: '4rd13',
		l: 4,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'tell me the hottest thing someone has said to you, as close to word for word as you can.'
	},
	{ i: '4rd14', l: 4, c: 'r', k: 'd', y: 'a', x: "describe how you'd want me to flirt with you." },
	{
		i: '4rd15',
		l: 4,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "write what you'd say if you wanted me to come closer."
	},
	{
		i: '4rd16',
		l: 4,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'describe your favorite kind of touch, no explicit details.'
	},
	{
		i: '4rd17',
		l: 4,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "tell me the most charged moment you've had in public."
	},
	{
		i: '4rd18',
		l: 4,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'describe the perfect end to a first date, step by step.'
	},
	{
		i: '4rd19',
		l: 4,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'write a confession of attraction to me, as dramatic as you can.'
	},
	{ i: '4rd20', l: 4, c: 'r', k: 'd', y: 'a', x: 'tell me what makes you want to stay the night.' },
	{ i: '4rd21', l: 4, c: 'r', k: 'd', y: 'a', x: 'describe your type as a wanted poster.' },
	{
		i: '4rd22',
		l: 4,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "write the opening of a romance novel where we're the leads."
	},
	{
		i: '4rd23',
		l: 4,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "describe the best movie kiss you've seen, then how you'd improve it."
	},
	{
		i: '4rd24',
		l: 4,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "tell me what you'd whisper to make me forget what i was saying."
	},
	{
		i: '4rd25',
		l: 4,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'describe what you find attractive about how i write.'
	},
	{
		i: '4rd26',
		l: 4,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "write the love note you'd keep forever if someone sent it to you."
	},
	{
		i: '4rd27',
		l: 4,
		c: 'r',
		k: 'd',
		y: 'c',
		r: 'w',
		x: "five words max, this answer and your next: what's your type, physically?"
	},
	{
		i: '4rd28',
		l: 4,
		c: 'r',
		k: 'd',
		y: 'c',
		r: 'q',
		x: 'end this answer and your next with a question mark: ask me something about my type.'
	},
	{
		i: '4rd29',
		l: 4,
		c: 'r',
		k: 'd',
		y: 'c',
		r: 'u',
		x: 'all caps, this answer and your next: what instantly makes you want someone?'
	},
	{
		i: '4rd30',
		l: 4,
		c: 'r',
		k: 'd',
		y: 'c',
		r: 'e',
		x: 'no letter e in this answer or your next: what do you want right now?'
	},
	{ i: '5bt01', l: 5, c: 'b', k: 't', y: 'a', x: 'what do you think people get wrong about me?' },
	{
		i: '5bt02',
		l: 5,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what version of you has only one person ever seen?'
	},
	{
		i: '5bt03',
		l: 5,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'who saw you cry last, and what was it really about?'
	},
	{
		i: '5bt04',
		l: 5,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what compliment do you brush off every time but secretly want to believe?'
	},
	{
		i: '5bt05',
		l: 5,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what are you most afraid people will find out about you?'
	},
	{
		i: '5bt06',
		l: 5,
		c: 'b',
		k: 't',
		y: 'a',
		x: "when do you feel lonely even when you're not alone?"
	},
	{
		i: '5bt07',
		l: 5,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what do you think i see in you that you can't see yourself?"
	},
	{
		i: '5bt08',
		l: 5,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's the gap you'd guess between my real self and what i show you?"
	},
	{
		i: '5bt09',
		l: 5,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what would i never ask you for, judging by my answers?'
	},
	{
		i: '5bt10',
		l: 5,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what part of your body or face have you made peace with?'
	},
	{
		i: '5bt11',
		l: 5,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what do you do when you feel like you're not enough?"
	},
	{
		i: '5bt12',
		l: 5,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what have you never told anyone because it sounds silly?'
	},
	{
		i: '5bt13',
		l: 5,
		c: 'b',
		k: 't',
		y: 'a',
		x: "who knows you best, and what do they know that others don't?"
	},
	{
		i: '5bt14',
		l: 5,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what fear do you think i hide from you, judging by my answers?'
	},
	{
		i: '5bt15',
		l: 5,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's the most misunderstood thing about me, judging by this chat?"
	},
	{ i: '5bt16', l: 5, c: 'b', k: 't', y: 'a', x: 'what are you still angry about but act over?' },
	{
		i: '5bt17',
		l: 5,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what do you think people say about you when you leave the room?'
	},
	{
		i: '5bt18',
		l: 5,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what would i change for you, and what would you change for me?'
	},
	{
		i: '5bt19',
		l: 5,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'when did you last feel truly proud of yourself?'
	},
	{
		i: '5bt20',
		l: 5,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what would you say to me if you knew what i need to hear?'
	},
	{
		i: '5bt21',
		l: 5,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's the hardest part of being you that nobody sees?"
	},
	{ i: '5bt22', l: 5, c: 'b', k: 't', y: 'a', x: 'what do you overthink the most?' },
	{
		i: '5bt23',
		l: 5,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's a sacrifice you made that nobody noticed?"
	},
	{
		i: '5bt24',
		l: 5,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what would surprise people most about your inner life?'
	},
	{ i: '5bt25', l: 5, c: 'b', k: 't', y: 'a', x: 'when do you feel most invisible?' },
	{
		i: '5bt26',
		l: 5,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's a promise you made to yourself and broke?"
	},
	{
		i: '5bt27',
		l: 5,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's the biggest thing you're pretending is fine?"
	},
	{ i: '5bt28', l: 5, c: 'b', k: 't', y: 'a', x: 'what makes you feel safe with someone?' },
	{
		i: '5bt29',
		l: 5,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what habit of yours comes from something that hurt you?'
	},
	{ i: '5bt30', l: 5, c: 'b', k: 't', y: 'a', x: 'what would you most like to be forgiven for?' },
	{
		i: '5bd01',
		l: 5,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'send a picture of the room you feel safest in, no faces, or describe it like a listing.'
	},
	{
		i: '5bd02',
		l: 5,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "write the text you'd send someone you miss, then tell me if you'll send it."
	},
	{
		i: '5bd03',
		l: 5,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'describe yourself the way someone who loves you would.'
	},
	{
		i: '5bd04',
		l: 5,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "list three things you're proud of that you never say out loud."
	},
	{
		i: '5bd05',
		l: 5,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "write a short letter to the part of you that's tired."
	},
	{
		i: '5bd06',
		l: 5,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "send a picture of something you can't throw away, or describe it and why."
	},
	{
		i: '5bd07',
		l: 5,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'tell me the moment you felt most understood, in five sentences.'
	},
	{
		i: '5bd08',
		l: 5,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'describe your inner critic and the thing it says most.'
	},
	{
		i: '5bd09',
		l: 5,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "confess the last time you said you were fine and weren't."
	},
	{
		i: '5bd10',
		l: 5,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'write the compliment you most need to hear, as if someone else wrote it.'
	},
	{
		i: '5bd11',
		l: 5,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'describe what lonely feels like for you, in one paragraph.'
	},
	{
		i: '5bd12',
		l: 5,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'tell me the last time you asked for help, word for word if you can.'
	},
	{
		i: '5bd13',
		l: 5,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'list five things that make you feel like yourself.'
	},
	{
		i: '5bd14',
		l: 5,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'describe a day in your life that nobody would guess.'
	},
	{
		i: '5bd15',
		l: 5,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'tell me about a moment you were braver than anyone knew.'
	},
	{
		i: '5bd16',
		l: 5,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'write three honest sentences about what you need right now.'
	},
	{
		i: '5bd17',
		l: 5,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'describe your mask: the version of you that goes out into the world.'
	},
	{
		i: '5bd18',
		l: 5,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "send a kind message to someone who doesn't hear it enough, and paste what you sent."
	},
	{
		i: '5bd19',
		l: 5,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'describe the person you were at your lowest, kindly.'
	},
	{
		i: '5bd20',
		l: 5,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'write a thank-you to someone who saw you when you felt invisible, names removed.'
	},
	{
		i: '5bd21',
		l: 5,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "tell me what you'd do with a whole day where nobody needed anything from you."
	},
	{
		i: '5bd22',
		l: 5,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'describe the last time you felt completely at peace.'
	},
	{
		i: '5bd23',
		l: 5,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "confess something you've been avoiding this week."
	},
	{
		i: '5bd24',
		l: 5,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "write the most honest status update you'd never post."
	},
	{
		i: '5bd25',
		l: 5,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "tell me one thing you'd want me to remember about you after this game."
	},
	{ i: '5bd26', l: 5, c: 'b', k: 'd', y: 'a', x: "describe what you're like at 3am versus 3pm." },
	{
		i: '5bd27',
		l: 5,
		c: 'b',
		k: 'd',
		y: 'c',
		r: 'w',
		x: 'five words max, this answer and your next: what are you hiding right now?'
	},
	{
		i: '5bd28',
		l: 5,
		c: 'b',
		k: 'd',
		y: 'c',
		r: 'u',
		x: 'all caps, this answer and your next: what do you need to hear today?'
	},
	{
		i: '5bd29',
		l: 5,
		c: 'b',
		k: 'd',
		y: 'c',
		r: 'q',
		x: 'this answer and your next must end with a question mark: what question do you wish people asked you?'
	},
	{
		i: '5bd30',
		l: 5,
		c: 'b',
		k: 'd',
		y: 'c',
		r: 'e',
		x: 'no letter e in this answer or your next: what scares you about getting close to people?'
	},
	{ i: '5rt01', l: 5, c: 'r', k: 't', y: 'a', x: 'what was the first thing you noticed about me?' },
	{
		i: '5rt02',
		l: 5,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's a kiss you still think about, and why that one?"
	},
	{
		i: '5rt03',
		l: 5,
		c: 'r',
		k: 't',
		y: 'a',
		x: 'how would you let me know you wanted to kiss me, without words?'
	},
	{
		i: '5rt04',
		l: 5,
		c: 'r',
		k: 't',
		y: 'a',
		x: 'if you planned a first date for us, what would it look like?'
	},
	{
		i: '5rt05',
		l: 5,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the most attractive thing i've said in this game?"
	},
	{
		i: '5rt06',
		l: 5,
		c: 'r',
		k: 't',
		y: 'a',
		x: "where do you like to be touched when someone's flirting with you?"
	},
	{
		i: '5rt07',
		l: 5,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what are you curious about me that you haven't asked yet?"
	},
	{ i: '5rt08', l: 5, c: 'r', k: 't', y: 'a', x: 'what would make you nervous about kissing me?' },
	{
		i: '5rt09',
		l: 5,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the most intimate moment you've had that had nothing to do with sex?"
	},
	{ i: '5rt10', l: 5, c: 'r', k: 't', y: 'a', x: "what do you think i'd be like on a date?" },
	{
		i: '5rt11',
		l: 5,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the most romantic thing you'd want me to do for you?"
	},
	{
		i: '5rt12',
		l: 5,
		c: 'r',
		k: 't',
		y: 'a',
		x: 'what would you want to do on a lazy morning with someone you like?'
	},
	{
		i: '5rt13',
		l: 5,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the closest you've come to falling for someone online?"
	},
	{
		i: '5rt14',
		l: 5,
		c: 'r',
		k: 't',
		y: 'a',
		x: 'what part of this game made you feel something?'
	},
	{
		i: '5rt15',
		l: 5,
		c: 'r',
		k: 't',
		y: 'a',
		x: 'what do you find attractive about the way i answer?'
	},
	{ i: '5rt16', l: 5, c: 'r', k: 't', y: 'a', x: 'how do you like to be held?' },
	{
		i: '5rt17',
		l: 5,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's a romantic fantasy you've never told anyone?"
	},
	{
		i: '5rt18',
		l: 5,
		c: 'r',
		k: 't',
		y: 'a',
		x: 'what would make you want to see me again after a first date?'
	},
	{ i: '5rt19', l: 5, c: 'r', k: 't', y: 'a', x: "what's the longest kiss you've ever had?" },
	{
		i: '5rt20',
		l: 5,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the most tension you've ever felt over text?"
	},
	{
		i: '5rt21',
		l: 5,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the boldest thing you'd do if you knew i'd say yes?"
	},
	{
		i: '5rt22',
		l: 5,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what do you do with your hands when you're close to someone?"
	},
	{
		i: '5rt23',
		l: 5,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the sweetest way someone has touched you?"
	},
	{
		i: '5rt24',
		l: 5,
		c: 'r',
		k: 't',
		y: 'a',
		x: 'what would you want me to notice about you first?'
	},
	{
		i: '5rt25',
		l: 5,
		c: 'r',
		k: 't',
		y: 'a',
		x: 'how do you act when you want someone to kiss you?'
	},
	{ i: '5rt26', l: 5, c: 'r', k: 't', y: 'a', x: "what's something you'd want to hear me say?" },
	{
		i: '5rt27',
		l: 5,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the most romantic message you've ever received?"
	},
	{
		i: '5rt28',
		l: 5,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the most romantic thing you've done that the other person never knew about?"
	},
	{ i: '5rt29', l: 5, c: 'r', k: 't', y: 'a', x: "what's your favorite kind of closeness?" },
	{ i: '5rt30', l: 5, c: 'r', k: 't', y: 'a', x: "what's one thing that would make you trust me?" },
	{
		i: '5rd01',
		l: 5,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "tell me what you'd do if i were next to you right now."
	},
	{ i: '5rd02', l: 5, c: 'r', k: 'd', y: 'a', x: "describe how you'd kiss me for the first time." },
	{
		i: '5rd03',
		l: 5,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "write the message you'd send me the morning after a great date."
	},
	{
		i: '5rd04',
		l: 5,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'describe the perfect slow evening with me, hour by hour.'
	},
	{
		i: '5rd05',
		l: 5,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "tell me where you'd want my hands if we were dancing."
	},
	{
		i: '5rd06',
		l: 5,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'write the most romantic thing you can say in eight words.'
	},
	{
		i: '5rd07',
		l: 5,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "describe the moment you'd want to kiss me, in detail."
	},
	{
		i: '5rd08',
		l: 5,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'tell me what you find attractive about me from this game alone.'
	},
	{
		i: '5rd09',
		l: 5,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "write the boldest thing you'd say on a first date, but keep it clean."
	},
	{ i: '5rd10', l: 5, c: 'r', k: 'd', y: 'a', x: "describe how you'd want me to touch your face." },
	{ i: '5rd11', l: 5, c: 'r', k: 'd', y: 'a', x: "tell me what you'd want to hear me whisper." },
	{
		i: '5rd12',
		l: 5,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'write a short love scene between us, nothing explicit.'
	},
	{
		i: '5rd13',
		l: 5,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "describe what you'd do if we got caught in the rain together."
	},
	{
		i: '5rd14',
		l: 5,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "tell me how you'd flirt with me in a quiet bookshop."
	},
	{
		i: '5rd15',
		l: 5,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'describe the kiss you still think about, in slow motion.'
	},
	{ i: '5rd16', l: 5, c: 'r', k: 'd', y: 'a', x: "write what you'd say if you wanted me to stay." },
	{ i: '5rd17', l: 5, c: 'r', k: 'd', y: 'a', x: 'describe your perfect hug from me.' },
	{
		i: '5rd18',
		l: 5,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "tell me the most romantic thing you'd want to do in the dark."
	},
	{
		i: '5rd19',
		l: 5,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "describe how you'd get my attention across a room."
	},
	{
		i: '5rd20',
		l: 5,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "write the text you'd send me if you were thinking about me at night."
	},
	{
		i: '5rd21',
		l: 5,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "tell me what you'd do with an hour alone with me, keep it suggestive."
	},
	{
		i: '5rd22',
		l: 5,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "describe how close you'd want to sit to me on a couch."
	},
	{
		i: '5rd23',
		l: 5,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "write the opening line you'd use to tell me you like me."
	},
	{
		i: '5rd24',
		l: 5,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'describe what the tension between us would look like.'
	},
	{
		i: '5rd25',
		l: 5,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'tell me what i could do to make you blush right now.'
	},
	{
		i: '5rd26',
		l: 5,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "describe the date you'd plan for us if we went on one, ending included."
	},
	{
		i: '5rd27',
		l: 5,
		c: 'r',
		k: 'd',
		y: 'c',
		r: 'w',
		x: 'five words max, this answer and your next: how would you kiss me?'
	},
	{
		i: '5rd28',
		l: 5,
		c: 'r',
		k: 'd',
		y: 'c',
		r: 'q',
		x: "end this answer and your next with a question mark: ask me something you'd only ask a crush."
	},
	{
		i: '5rd29',
		l: 5,
		c: 'r',
		k: 'd',
		y: 'c',
		r: 'u',
		x: 'all caps, this answer and your next: what do you want from me right now?'
	},
	{
		i: '5rd30',
		l: 5,
		c: 'r',
		k: 'd',
		y: 'c',
		r: 'e',
		x: "no letter e in this answer or your next: tell me what you'd do on a night with me."
	},
	{
		i: '6bt01',
		l: 6,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what did the people who raised you get right that you only appreciated later?'
	},
	{
		i: '6bt02',
		l: 6,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'from how i answer, what have i probably never told anyone about me?'
	},
	{ i: '6bt03', l: 6, c: 'b', k: 't', y: 'a', x: "what's a failure that changed who you are?" },
	{
		i: '6bt04',
		l: 6,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what do you think i'm secretly envious of in my life?"
	},
	{
		i: '6bt05',
		l: 6,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'if i let you down, would i fix it, or let us drift?'
	},
	{
		i: '6bt06',
		l: 6,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what have you never forgiven, even though you said you did?'
	},
	{
		i: '6bt07',
		l: 6,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what do you think scares me most about getting close to someone right now?'
	},
	{ i: '6bt08', l: 6, c: 'b', k: 't', y: 'a', x: 'what family argument do you still replay?' },
	{
		i: '6bt09',
		l: 6,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what did you need as a kid that you didn't get?"
	},
	{
		i: '6bt10',
		l: 6,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's the biggest way you're like someone who raised you?"
	},
	{ i: '6bt11', l: 6, c: 'b', k: 't', y: 'a', x: 'what dream did you give up on, and why?' },
	{
		i: '6bt12',
		l: 6,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what did someone in your family teach you without meaning to?'
	},
	{
		i: '6bt13',
		l: 6,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what conversation do you need to have but keep avoiding?'
	},
	{
		i: '6bt14',
		l: 6,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'when did you realize the people who raised you were just people?'
	},
	{ i: '6bt15', l: 6, c: 'b', k: 't', y: 'a', x: 'what failure do you hide from people?' },
	{ i: '6bt16', l: 6, c: 'b', k: 't', y: 'a', x: 'who do you compare yourself to most?' },
	{
		i: '6bt17',
		l: 6,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what part of me do you think nobody sees, judging by this chat?'
	},
	{
		i: '6bt18',
		l: 6,
		c: 'b',
		k: 't',
		y: 'a',
		x: "if you read me closely, what do you think i'm still trying to say?"
	},
	{
		i: '6bt19',
		l: 6,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'how has your read on me changed since round one?'
	},
	{
		i: '6bt20',
		l: 6,
		c: 'b',
		k: 't',
		y: 'a',
		x: "is there a pattern from home you've decided not to repeat?"
	},
	{
		i: '6bt21',
		l: 6,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what are you ashamed you're still bitter about?"
	},
	{ i: '6bt22', l: 6, c: 'b', k: 't', y: 'a', x: 'who did you outgrow, and do you miss them?' },
	{
		i: '6bt23',
		l: 6,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what decision did you make that hurt someone you love?'
	},
	{ i: '6bt24', l: 6, c: 'b', k: 't', y: 'a', x: "what are you afraid you'll never have?" },
	{
		i: '6bt25',
		l: 6,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what was the hardest part of growing up for you?'
	},
	{ i: '6bt26', l: 6, c: 'b', k: 't', y: 'a', x: 'when did you feel like a disappointment?' },
	{
		i: '6bt27',
		l: 6,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what part of your past are you still trying to make up for?'
	},
	{ i: '6bt28', l: 6, c: 'b', k: 't', y: 'a', x: 'who are you afraid of becoming?' },
	{ i: '6bt29', l: 6, c: 'b', k: 't', y: 'a', x: "what's the biggest risk you didn't take?" },
	{ i: '6bt30', l: 6, c: 'b', k: 't', y: 'a', x: "what do you think you'll regret not doing?" },
	{
		i: '6bd01',
		l: 6,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "write the text you'd send someone you need to forgive, names removed."
	},
	{
		i: '6bd02',
		l: 6,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'send a picture of something from your childhood, or describe it and what it meant.'
	},
	{
		i: '6bd03',
		l: 6,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'describe a meal from growing up in five details.'
	},
	{ i: '6bd04', l: 6, c: 'b', k: 'd', y: 'a', x: "write two lines to someone who's gone." },
	{
		i: '6bd05',
		l: 6,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'tell me the moment you grew up, in three sentences.'
	},
	{
		i: '6bd06',
		l: 6,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'describe your biggest failure as a fairy tale, ending included.'
	},
	{
		i: '6bd07',
		l: 6,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'write a thank-you to someone in your family you never properly thanked.'
	},
	{
		i: '6bd08',
		l: 6,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "tell me the hardest thing you've done that nobody saw."
	},
	{
		i: '6bd09',
		l: 6,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "describe the future you're afraid of in one paragraph."
	},
	{
		i: '6bd10',
		l: 6,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "confess something you've envied in a sibling, cousin or old friend."
	},
	{
		i: '6bd11',
		l: 6,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "write the apology you've been waiting for someone else to say."
	},
	{
		i: '6bd12',
		l: 6,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'send a picture of something you inherited or were given, or tell me its story.'
	},
	{
		i: '6bd13',
		l: 6,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'describe your relationship with one parent in three words, then explain them.'
	},
	{
		i: '6bd14',
		l: 6,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'tell me a goal you quietly abandoned, and how it felt to let it go.'
	},
	{
		i: '6bd15',
		l: 6,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'write a message to your future self to open in five years.'
	},
	{
		i: '6bd16',
		l: 6,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'describe a moment you felt like you failed someone.'
	},
	{
		i: '6bd17',
		l: 6,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'tell me the best advice your family gave you, and whether you follow it.'
	},
	{
		i: '6bd18',
		l: 6,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "list three things you got from your family and one you're leaving behind."
	},
	{
		i: '6bd19',
		l: 6,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "describe a time you forgave someone who didn't deserve it."
	},
	{
		i: '6bd20',
		l: 6,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "confess the one thing you'd change about your past."
	},
	{
		i: '6bd21',
		l: 6,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'tell me the story of a scar, on the skin or not.'
	},
	{
		i: '6bd22',
		l: 6,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'write two honest sentences about the person you envy most.'
	},
	{
		i: '6bd23',
		l: 6,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "describe your hometown without naming it: what's it like to go back?"
	},
	{
		i: '6bd24',
		l: 6,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "tell me what you'd say to your younger self on their worst day."
	},
	{
		i: '6bd25',
		l: 6,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'send a family member a message just to say you love them, and paste what you sent.'
	},
	{
		i: '6bd26',
		l: 6,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "describe the kind of parent or mentor you'd want to be."
	},
	{
		i: '6bd27',
		l: 6,
		c: 'b',
		k: 'd',
		y: 'c',
		r: 'w',
		x: 'five words max, this answer and your next: describe your family.'
	},
	{
		i: '6bd28',
		l: 6,
		c: 'b',
		k: 'd',
		y: 'c',
		r: 'e',
		x: 'no letter e in this answer or your next: what do you wish your family knew?'
	},
	{
		i: '6bd29',
		l: 6,
		c: 'b',
		k: 'd',
		y: 'c',
		r: 'q',
		x: 'this answer and your next must end with a question mark: what would you ask the people who raised you if they had to answer?'
	},
	{
		i: '6bd30',
		l: 6,
		c: 'b',
		k: 'd',
		y: 'c',
		r: 'u',
		x: "all caps, this answer and your next: what's your biggest fear for the future?"
	},
	{ i: '6rt01', l: 6, c: 'r', k: 't', y: 'a', x: 'what makes you weak in the knees?' },
	{ i: '6rt02', l: 6, c: 'r', k: 't', y: 'a', x: 'where do you love to be kissed most?' },
	{
		i: '6rt03',
		l: 6,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the most sensual moment you've had that wasn't sex?"
	},
	{
		i: '6rt04',
		l: 6,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's a fantasy you've had that's more romantic than physical?"
	},
	{
		i: '6rt05',
		l: 6,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the most intense moment you've shared with someone?"
	},
	{
		i: '6rt06',
		l: 6,
		c: 'r',
		k: 't',
		y: 'a',
		x: 'what makes you lose your train of thought around someone?'
	},
	{
		i: '6rt07',
		l: 6,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the most someone has turned you on with words alone?"
	},
	{
		i: '6rt08',
		l: 6,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the slowest, most charged moment you've ever had with someone?"
	},
	{
		i: '6rt09',
		l: 6,
		c: 'r',
		k: 't',
		y: 'a',
		x: 'what does wanting someone feel like in your body?'
	},
	{
		i: '6rt10',
		l: 6,
		c: 'r',
		k: 't',
		y: 'a',
		x: 'what kind of touch do you crave more than people would guess?'
	},
	{
		i: '6rt11',
		l: 6,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the most tempted you've been by someone you shouldn't want?"
	},
	{
		i: '6rt12',
		l: 6,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's your favorite thing to feel on your skin?"
	},
	{
		i: '6rt13',
		l: 6,
		c: 'r',
		k: 't',
		y: 'a',
		x: 'what scent instantly makes you think of someone?'
	},
	{
		i: '6rt14',
		l: 6,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's a romantic night that went further than you planned?"
	},
	{
		i: '6rt15',
		l: 6,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the sexiest thing someone can do without touching you?"
	},
	{
		i: '6rt16',
		l: 6,
		c: 'r',
		k: 't',
		y: 'a',
		x: 'how long can you hold eye contact before you crack?'
	},
	{
		i: '6rt17',
		l: 6,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the most intimate thing you've done with someone that wasn't sex?"
	},
	{
		i: '6rt18',
		l: 6,
		c: 'r',
		k: 't',
		y: 'a',
		x: 'what fantasy have you thought about more than once?'
	},
	{ i: '6rt19', l: 6, c: 'r', k: 't', y: 'a', x: 'what makes you feel desired?' },
	{
		i: '6rt20',
		l: 6,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the most daring place you've kissed someone?"
	},
	{ i: '6rt21', l: 6, c: 'r', k: 't', y: 'a', x: 'what kind of whisper gets to you?' },
	{ i: '6rt22', l: 6, c: 'r', k: 't', y: 'a', x: "what's the best morning after you've had?" },
	{
		i: '6rt23',
		l: 6,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the most nervous you've been before getting intimate?"
	},
	{ i: '6rt24', l: 6, c: 'r', k: 't', y: 'a', x: 'what sensation can you never resist?' },
	{
		i: '6rt25',
		l: 6,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the moment in a kiss when you know it's going somewhere?"
	},
	{ i: '6rt26', l: 6, c: 'r', k: 't', y: 'a', x: "what's your favorite part of slow kissing?" },
	{
		i: '6rt27',
		l: 6,
		c: 'r',
		k: 't',
		y: 'a',
		x: "when couldn't you stop thinking about someone's hands?"
	},
	{
		i: '6rt28',
		l: 6,
		c: 'r',
		k: 't',
		y: 'a',
		x: 'what turns a sweet moment into a heated one for you?'
	},
	{
		i: '6rt29',
		l: 6,
		c: 'r',
		k: 't',
		y: 'a',
		x: 'what would you want me to know about how you like to be touched?'
	},
	{ i: '6rt30', l: 6, c: 'r', k: 't', y: 'a', x: 'what do you want to feel more often?' },
	{
		i: '6rd01',
		l: 6,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "describe what you'd want to hear in the dark from someone you want."
	},
	{
		i: '6rd02',
		l: 6,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "tell me where you'd kiss me first if it wasn't my lips."
	},
	{
		i: '6rd03',
		l: 6,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'describe a slow, sensual evening with me, no explicit details.'
	},
	{
		i: '6rd04',
		l: 6,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'write a text that would make me weak at the knees.'
	},
	{
		i: '6rd05',
		l: 6,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "describe how you'd want me to run my hands through your hair."
	},
	{
		i: '6rd06',
		l: 6,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "tell me a romantic fantasy you'd want to live with me."
	},
	{
		i: '6rd07',
		l: 6,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "describe the most intense kiss you've had, slowly."
	},
	{
		i: '6rd08',
		l: 6,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "write what you'd want me to whisper in your ear."
	},
	{
		i: '6rd09',
		l: 6,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "describe the perfect massage, starting with where you'd begin."
	},
	{
		i: '6rd10',
		l: 6,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "tell me what you'd do if we had a hotel room and no plans."
	},
	{
		i: '6rd11',
		l: 6,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "describe how you'd tease me without touching me."
	},
	{
		i: '6rd12',
		l: 6,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'write a sensual description of your perfect morning with someone.'
	},
	{
		i: '6rd13',
		l: 6,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "tell me the sexiest small detail you've ever noticed in someone."
	},
	{ i: '6rd14', l: 6, c: 'r', k: 'd', y: 'a', x: "describe how you'd want me to pull you closer." },
	{
		i: '6rd15',
		l: 6,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "write a fantasy that's nothing but a hotel window and the sound of rain."
	},
	{
		i: '6rd16',
		l: 6,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "tell me what you'd do with your hands if we were kissing."
	},
	{
		i: '6rd17',
		l: 6,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "describe the moment you'd want me to stop holding back."
	},
	{
		i: '6rd18',
		l: 6,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'write the most suggestive sentence you can without a single explicit word.'
	},
	{
		i: '6rd19',
		l: 6,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "describe how you'd want a first night with me to start, if we ever had one."
	},
	{
		i: '6rd20',
		l: 6,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "tell me what you'd want me wearing on a night you planned."
	},
	{
		i: '6rd21',
		l: 6,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'describe the slowest kiss you can imagine with me.'
	},
	{
		i: '6rd22',
		l: 6,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "write what you'd say to make me blush in public."
	},
	{
		i: '6rd23',
		l: 6,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "describe where your mind goes when you can't sleep and think of someone."
	},
	{
		i: '6rd24',
		l: 6,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'tell me the hottest thing about anticipation, for you.'
	},
	{ i: '6rd25', l: 6, c: 'r', k: 'd', y: 'a', x: "describe how you'd like to wake up next to me." },
	{
		i: '6rd26',
		l: 6,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "write the note you'd leave for me after a night together."
	},
	{
		i: '6rd27',
		l: 6,
		c: 'r',
		k: 'd',
		y: 'c',
		r: 'w',
		x: 'five words max, this answer and your next: what makes you weak?'
	},
	{
		i: '6rd28',
		l: 6,
		c: 'r',
		k: 'd',
		y: 'c',
		r: 'u',
		x: 'all caps, this answer and your next: where do you want to be kissed?'
	},
	{
		i: '6rd29',
		l: 6,
		c: 'r',
		k: 'd',
		y: 'c',
		r: 'q',
		x: "end this answer and your next with a question mark: ask me what i'm thinking about right now."
	},
	{
		i: '6rd30',
		l: 6,
		c: 'r',
		k: 'd',
		y: 'c',
		r: 'e',
		x: 'no letter e in this answer or your next: what would you do to tease me?'
	},
	{
		i: '7bt01',
		l: 7,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's a secret you've kept for more than five years?"
	},
	{
		i: '7bt02',
		l: 7,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'when were you genuinely not a good person, and who paid for it?'
	},
	{
		i: '7bt03',
		l: 7,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what lie are you still keeping up, and who would the truth hurt?'
	},
	{
		i: '7bt04',
		l: 7,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's the regret that wakes you at 3am, the exact moment?"
	},
	{
		i: '7bt05',
		l: 7,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what have you done that you'd hate your family to find out?"
	},
	{
		i: '7bt06',
		l: 7,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's the cruelest thing you've ever said to someone?"
	},
	{
		i: '7bt07',
		l: 7,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what do you think i'm afraid you'll see when you look at me?"
	},
	{
		i: '7bt08',
		l: 7,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's the worst thing you've done for money or status?"
	},
	{
		i: '7bt09',
		l: 7,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what did you get away with that still bothers you?'
	},
	{ i: '7bt10', l: 7, c: 'b', k: 't', y: 'a', x: 'who did you hurt that never got an apology?' },
	{
		i: '7bt11',
		l: 7,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's the biggest lie you've told someone who loved you?"
	},
	{
		i: '7bt12',
		l: 7,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's the bravest answer you've seen from me tonight?"
	},
	{
		i: '7bt13',
		l: 7,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's one small thing about me you'd quietly keep for yourself?"
	},
	{
		i: '7bt14',
		l: 7,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's a betrayal you committed that nobody knows about?"
	},
	{
		i: '7bt15',
		l: 7,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's your darkest guess about me that you haven't said yet?"
	},
	{
		i: '7bt16',
		l: 7,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's the worst way you've ended something with someone?"
	},
	{
		i: '7bt17',
		l: 7,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what do you know about yourself that would change how people see you?'
	},
	{
		i: '7bt18',
		l: 7,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'when did you last do something you swore you never would?'
	},
	{
		i: '7bt19',
		l: 7,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what do you think i'd be ashamed for you to see in me?"
	},
	{
		i: '7bt20',
		l: 7,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's the most manipulative thing you've done?"
	},
	{ i: '7bt21', l: 7, c: 'b', k: 't', y: 'a', x: 'when did you abandon someone who needed you?' },
	{
		i: '7bt22',
		l: 7,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what do you think i pretend not to care about, judging by this chat?'
	},
	{
		i: '7bt23',
		l: 7,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's the most you've hurt yourself to please someone?"
	},
	{ i: '7bt24', l: 7, c: 'b', k: 't', y: 'a', x: 'what relationship did you ruin, and how?' },
	{
		i: '7bt25',
		l: 7,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's the hardest truth you've learned about yourself?"
	},
	{ i: '7bt26', l: 7, c: 'b', k: 't', y: 'a', x: 'what would you never want written about you?' },
	{
		i: '7bt27',
		l: 7,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what have you done that you'd judge someone else for?"
	},
	{
		i: '7bt28',
		l: 7,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'when did you choose yourself and someone else got hurt?'
	},
	{
		i: '7bt29',
		l: 7,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what promise did you break that still costs you something?'
	},
	{
		i: '7bt30',
		l: 7,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what do you think we're both still hiding from ourselves?"
	},
	{
		i: '7bd01',
		l: 7,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'write the apology you owe someone you hurt badly, names removed.'
	},
	{
		i: '7bd02',
		l: 7,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'confess a lie you told this year, and why you told it.'
	},
	{
		i: '7bd03',
		l: 7,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'describe the worst version of yourself as a film character.'
	},
	{
		i: '7bd04',
		l: 7,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'write two lines to someone you betrayed, names removed.'
	},
	{
		i: '7bd05',
		l: 7,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'tell me about a time you were not a good person, in five sentences.'
	},
	{
		i: '7bd06',
		l: 7,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "describe the one moment you'd undo if you could."
	},
	{
		i: '7bd07',
		l: 7,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "write the truth you've been avoiding, in one sentence."
	},
	{
		i: '7bd08',
		l: 7,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'send a picture of something you kept from a relationship that ended, or describe it.'
	},
	{
		i: '7bd09',
		l: 7,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "confess the worst thing you've done when you were angry."
	},
	{
		i: '7bd10',
		l: 7,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "write the secret you'd tell a stranger but never a friend."
	},
	{
		i: '7bd11',
		l: 7,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'describe your biggest regret as an obituary for that version of you.'
	},
	{
		i: '7bd12',
		l: 7,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "tell me the worst thing you've thought about someone you love."
	},
	{
		i: '7bd13',
		l: 7,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'write one line to yourself at your worst moment.'
	},
	{
		i: '7bd14',
		l: 7,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "confess something you've never said out loud, in as few words as you can."
	},
	{
		i: '7bd15',
		l: 7,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "describe how you act when you're hiding something."
	},
	{
		i: '7bd16',
		l: 7,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "write the message you wish you'd sent before something ended."
	},
	{
		i: '7bd17',
		l: 7,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "tell me about a time you were the villain in someone's story."
	},
	{
		i: '7bd18',
		l: 7,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'describe a moment you felt real shame, and what you did next.'
	},
	{
		i: '7bd19',
		l: 7,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'write the truth behind a rumor about you, if there is one, names removed.'
	},
	{
		i: '7bd20',
		l: 7,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'confess a time you were jealous enough to act on it.'
	},
	{
		i: '7bd21',
		l: 7,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'describe the fear that drives most of your decisions.'
	},
	{
		i: '7bd22',
		l: 7,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "tell me the story you've never told anyone, the short version."
	},
	{
		i: '7bd23',
		l: 7,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "write three things you've never forgiven yourself for."
	},
	{
		i: '7bd24',
		l: 7,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'confess a time you lied to get out of a relationship.'
	},
	{
		i: '7bd25',
		l: 7,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "describe what you'd do if your biggest secret came out tomorrow."
	},
	{
		i: '7bd26',
		l: 7,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'write the hardest sentence you can say about yourself, and mean it.'
	},
	{
		i: '7bd27',
		l: 7,
		c: 'b',
		k: 'd',
		y: 'c',
		r: 'w',
		x: "five words max, this answer and your next: what's your darkest secret?"
	},
	{
		i: '7bd28',
		l: 7,
		c: 'b',
		k: 'd',
		y: 'c',
		r: 'q',
		x: "this answer and your next must end with a question mark: what's a question you're afraid i'll ask?"
	},
	{
		i: '7bd29',
		l: 7,
		c: 'b',
		k: 'd',
		y: 'c',
		r: 'e',
		x: "no letter e in this answer or your next: what's a lie you told this month?"
	},
	{
		i: '7bd30',
		l: 7,
		c: 'b',
		k: 'd',
		y: 'c',
		r: 'u',
		x: 'all caps, this answer and your next: what do you regret most?'
	},
	{
		i: '7rt01',
		l: 7,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the best sex you've ever had, and what made it the best?"
	},
	{
		i: '7rt02',
		l: 7,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's a turn-on you've never admitted to anyone?"
	},
	{
		i: '7rt03',
		l: 7,
		c: 'r',
		k: 't',
		y: 'a',
		x: 'what do you like done to you that most people never figure out?'
	},
	{
		i: '7rt04',
		l: 7,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the most explicit thing you've ever said during sex?"
	},
	{
		i: '7rt05',
		l: 7,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's your favorite position, and why that one?"
	},
	{
		i: '7rt06',
		l: 7,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the worst sex you've ever had, and what went wrong?"
	},
	{
		i: '7rt07',
		l: 7,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's a kink you tried once and secretly loved?"
	},
	{
		i: '7rt08',
		l: 7,
		c: 'r',
		k: 't',
		y: 'a',
		x: 'where on your body do you want touched that people always skip?'
	},
	{
		i: '7rt09',
		l: 7,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the fastest you've gone from talking to undressing?"
	},
	{
		i: '7rt10',
		l: 7,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the most adventurous place you've had sex?"
	},
	{ i: '7rt11', l: 7, c: 'r', k: 't', y: 'a', x: 'what are you surprisingly good at in bed?' },
	{
		i: '7rt12',
		l: 7,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the sexiest thing someone can say to you halfway through?"
	},
	{ i: '7rt13', l: 7, c: 'r', k: 't', y: 'a', x: 'how do you like to be undressed?' },
	{ i: '7rt14', l: 7, c: 'r', k: 't', y: 'a', x: "what's a fantasy you've acted out?" },
	{ i: '7rt15', l: 7, c: 'r', k: 't', y: 'a', x: "what's a fantasy you've never acted out?" },
	{
		i: '7rt16',
		l: 7,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the most turned on you've been in public?"
	},
	{ i: '7rt17', l: 7, c: 'r', k: 't', y: 'a', x: 'what would you try with the right person?' },
	{ i: '7rt18', l: 7, c: 'r', k: 't', y: 'a', x: "what's your biggest turn-off in bed?" },
	{
		i: '7rt19',
		l: 7,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the longest you've ever spent in bed with someone?"
	},
	{
		i: '7rt20',
		l: 7,
		c: 'r',
		k: 't',
		y: 'a',
		x: 'do you like being in control more, or giving it up, and why?'
	},
	{
		i: '7rt21',
		l: 7,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the most unexpected thing that ever turned you on?"
	},
	{
		i: '7rt22',
		l: 7,
		c: 'r',
		k: 't',
		y: 'a',
		x: 'what sound did someone make that you still think about?'
	},
	{ i: '7rt23', l: 7, c: 'r', k: 't', y: 'a', x: "what's your favorite way to be woken up?" },
	{
		i: '7rt24',
		l: 7,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the best thing someone has done to you with their mouth?"
	},
	{
		i: '7rt25',
		l: 7,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what have you wanted to ask for in bed but didn't?"
	},
	{
		i: '7rt26',
		l: 7,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the most someone has surprised you sexually?"
	},
	{
		i: '7rt27',
		l: 7,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the hottest message you've ever received?"
	},
	{ i: '7rt28', l: 7, c: 'r', k: 't', y: 'a', x: "what's your favorite kind of foreplay?" },
	{
		i: '7rt29',
		l: 7,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the boldest thing you've done to seduce someone?"
	},
	{ i: '7rt30', l: 7, c: 'r', k: 't', y: 'a', x: 'what makes you instantly want someone?' },
	{
		i: '7rd01',
		l: 7,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "describe the best sex you've had in three sentences, no names."
	},
	{
		i: '7rd02',
		l: 7,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "tell me exactly how you like to be kissed when it's heading somewhere."
	},
	{
		i: '7rd03',
		l: 7,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'describe your biggest turn-on in as much detail as you dare.'
	},
	{
		i: '7rd04',
		l: 7,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "write the filthiest text you've ever sent, as close to word for word as you're willing."
	},
	{ i: '7rd05', l: 7, c: 'r', k: 'd', y: 'a', x: "describe how you'd want me to undress you." },
	{
		i: '7rd06',
		l: 7,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "tell me what you'd do to me in the first five minutes alone."
	},
	{
		i: '7rd07',
		l: 7,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "describe your favorite position like you're teaching it."
	},
	{ i: '7rd08', l: 7, c: 'r', k: 'd', y: 'a', x: "write what you'd want me to say to you in bed." },
	{
		i: '7rd09',
		l: 7,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "describe the most adventurous night you've had, no names."
	},
	{
		i: '7rd10',
		l: 7,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'tell me what you like done to you that you never ask for.'
	},
	{
		i: '7rd11',
		l: 7,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "describe how you'd seduce me if you only had words."
	},
	{
		i: '7rd12',
		l: 7,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'write a sexy scene between us in four sentences.'
	},
	{
		i: '7rd13',
		l: 7,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'tell me what you imagine would make me lose control.'
	},
	{ i: '7rd14', l: 7, c: 'r', k: 'd', y: 'a', x: 'describe your ideal foreplay, start to finish.' },
	{ i: '7rd15', l: 7, c: 'r', k: 'd', y: 'a', x: "tell me where you'd want my hands first." },
	{
		i: '7rd16',
		l: 7,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "describe the hottest moment you've had in a car, or invent one."
	},
	{
		i: '7rd17',
		l: 7,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "write how you sound when you're really turned on."
	},
	{
		i: '7rd18',
		l: 7,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "tell me the fantasy you've thought about most this month."
	},
	{ i: '7rd19', l: 7, c: 'r', k: 'd', y: 'a', x: 'describe perfect morning sex, slowly.' },
	{
		i: '7rd20',
		l: 7,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "tell me what you'd want to be wearing for me, or not wearing."
	},
	{ i: '7rd21', l: 7, c: 'r', k: 'd', y: 'a', x: "describe a kink you'd want to try with me." },
	{
		i: '7rd22',
		l: 7,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'write the most explicit compliment you can give me.'
	},
	{ i: '7rd23', l: 7, c: 'r', k: 'd', y: 'a', x: "tell me what you'd do if i said don't stop." },
	{
		i: '7rd24',
		l: 7,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "describe exactly how you'd tease me until i begged."
	},
	{
		i: '7rd25',
		l: 7,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "tell me the one thing you'd want to try tonight."
	},
	{ i: '7rd26', l: 7, c: 'r', k: 'd', y: 'a', x: "describe how you'd want me to wake you up." },
	{
		i: '7rd27',
		l: 7,
		c: 'r',
		k: 'd',
		y: 'c',
		r: 'w',
		x: 'five words max, this answer and your next: what do you want in bed?'
	},
	{
		i: '7rd28',
		l: 7,
		c: 'r',
		k: 'd',
		y: 'c',
		r: 'q',
		x: 'end this answer and your next with a question mark: ask me the dirtiest question you can.'
	},
	{
		i: '7rd29',
		l: 7,
		c: 'r',
		k: 'd',
		y: 'c',
		r: 'u',
		x: "all caps, this answer and your next: what's your biggest turn-on?"
	},
	{
		i: '7rd30',
		l: 7,
		c: 'r',
		k: 'd',
		y: 'c',
		r: 'e',
		x: 'no letter e in this answer or your next: what would you do to my body?'
	},
	{
		i: '8bt01',
		l: 8,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's the thing about yourself you're most afraid is true?"
	},
	{
		i: '8bt02',
		l: 8,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'when were you cruel to someone who loved you, and what did you say?'
	},
	{
		i: '8bt03',
		l: 8,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what do you need from people that you're too proud to ask for?"
	},
	{
		i: '8bt04',
		l: 8,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what would you change about the way you love people?'
	},
	{ i: '8bt05', l: 8, c: 'b', k: 't', y: 'a', x: "when were you the loneliest you've ever been?" },
	{ i: '8bt06', l: 8, c: 'b', k: 't', y: 'a', x: 'when did you feel completely unlovable?' },
	{ i: '8bt07', l: 8, c: 'b', k: 't', y: 'a', x: 'what wound have you never shown anyone?' },
	{
		i: '8bt08',
		l: 8,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what do you think is the worst thing about you?'
	},
	{
		i: '8bt09',
		l: 8,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's the hardest true thing anyone has said to you?"
	},
	{ i: '8bt10', l: 8, c: 'b', k: 't', y: 'a', x: 'what are you most afraid of losing?' },
	{ i: '8bt11', l: 8, c: 'b', k: 't', y: 'a', x: 'when did you last feel truly seen?' },
	{
		i: '8bt12',
		l: 8,
		c: 'b',
		k: 't',
		y: 'a',
		x: "when do you think i'd push you away, if we got close?"
	},
	{ i: '8bt13', l: 8, c: 'b', k: 't', y: 'a', x: 'what have you only ever admitted to yourself?' },
	{
		i: '8bt14',
		l: 8,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what do you think you deserve that you don't have?"
	},
	{ i: '8bt15', l: 8, c: 'b', k: 't', y: 'a', x: 'when have you needed someone the most?' },
	{ i: '8bt16', l: 8, c: 'b', k: 't', y: 'a', x: "what's the hardest you've ever cried, and why?" },
	{ i: '8bt17', l: 8, c: 'b', k: 't', y: 'a', x: 'what do you think scares me most, honestly?' },
	{
		i: '8bt18',
		l: 8,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what do you do that you know is self-destructive?'
	},
	{
		i: '8bt19',
		l: 8,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what part of you do you think nobody could love?'
	},
	{
		i: '8bt20',
		l: 8,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what would make you give up on someone you cared about?'
	},
	{ i: '8bt21', l: 8, c: 'b', k: 't', y: 'a', x: 'how have you been unfair to someone you love?' },
	{ i: '8bt22', l: 8, c: 'b', k: 't', y: 'a', x: 'is it me you still owe the truth to?' },
	{
		i: '8bt23',
		l: 8,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what need have you been ashamed of that you'd only admit to me?"
	},
	{
		i: '8bt24',
		l: 8,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what do you think love actually is, from what you've lived?"
	},
	{
		i: '8bt25',
		l: 8,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what fear, if any, keeps you from being fully yourself with people?'
	},
	{
		i: '8bt26',
		l: 8,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what would make you trust me more than you do right now?'
	},
	{ i: '8bt27', l: 8, c: 'b', k: 't', y: 'a', x: "what do you want but think you don't deserve?" },
	{ i: '8bt28', l: 8, c: 'b', k: 't', y: 'a', x: 'what do you protect most about yourself?' },
	{
		i: '8bt29',
		l: 8,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's the most honest thing you could tell me right now?"
	},
	{ i: '8bt30', l: 8, c: 'b', k: 't', y: 'a', x: 'what version of your life do you mourn?' },
	{
		i: '8bd01',
		l: 8,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "write what you'd say to the person who hurt you most, names removed."
	},
	{
		i: '8bd02',
		l: 8,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'describe your biggest fear about yourself as a monster in a story.'
	},
	{
		i: '8bd03',
		l: 8,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "write the message you'd send if you could only send one more, ever, names removed."
	},
	{
		i: '8bd04',
		l: 8,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "confess the cruelest thing you've done to someone who loved you."
	},
	{
		i: '8bd05',
		l: 8,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'tell me what you need right now, in one honest sentence.'
	},
	{
		i: '8bd06',
		l: 8,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'describe how you love someone, the good parts and the ugly ones.'
	},
	{
		i: '8bd07',
		l: 8,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'write a letter to the version of you that felt unlovable.'
	},
	{
		i: '8bd08',
		l: 8,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "send a picture of something that comforts you when it's bad, or describe it."
	},
	{
		i: '8bd09',
		l: 8,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'tell me the hardest truth anyone has told you, and what it changed.'
	},
	{ i: '8bd10', l: 8, c: 'b', k: 'd', y: 'a', x: 'describe the walls you put up, brick by brick.' },
	{
		i: '8bd11',
		l: 8,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "write what you'd want someone to say at your funeral."
	},
	{ i: '8bd12', l: 8, c: 'b', k: 'd', y: 'a', x: "confess a way you've sabotaged something good." },
	{ i: '8bd13', l: 8, c: 'b', k: 'd', y: 'a', x: 'describe the loneliest night you can remember.' },
	{
		i: '8bd14',
		l: 8,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'write a promise to yourself that you intend to keep.'
	},
	{
		i: '8bd15',
		l: 8,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "tell me what you're most afraid i'd think of you."
	},
	{
		i: '8bd16',
		l: 8,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'describe the moment you realized you were worth something.'
	},
	{
		i: '8bd17',
		l: 8,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'write the honest version of your answer to how are you.'
	},
	{ i: '8bd18', l: 8, c: 'b', k: 'd', y: 'a', x: 'confess something you need forgiveness for.' },
	{
		i: '8bd19',
		l: 8,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'describe what being loved well looks like to you.'
	},
	{ i: '8bd20', l: 8, c: 'b', k: 'd', y: 'a', x: "tell me what you'd do if you weren't afraid." },
	{
		i: '8bd21',
		l: 8,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'give your biggest fear a name, and tell me why that name.'
	},
	{
		i: '8bd22',
		l: 8,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'describe a moment you felt completely safe with someone.'
	},
	{
		i: '8bd23',
		l: 8,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'confess a time you made someone feel small so you could feel bigger.'
	},
	{
		i: '8bd24',
		l: 8,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "write two sentences about the person you're becoming."
	},
	{
		i: '8bd25',
		l: 8,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "tell me what you'd say to someone who's where you were at your worst."
	},
	{
		i: '8bd26',
		l: 8,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "describe what you hope people feel when they're around you."
	},
	{
		i: '8bd27',
		l: 8,
		c: 'b',
		k: 'd',
		y: 'c',
		r: 'w',
		x: 'five words max, this answer and your next: what are you afraid of?'
	},
	{
		i: '8bd28',
		l: 8,
		c: 'b',
		k: 'd',
		y: 'c',
		r: 'u',
		x: 'all caps, this answer and your next: what do you need from me right now?'
	},
	{
		i: '8bd29',
		l: 8,
		c: 'b',
		k: 'd',
		y: 'c',
		r: 'q',
		x: 'this answer and your next must end with a question mark: what are you afraid to want?'
	},
	{
		i: '8bd30',
		l: 8,
		c: 'b',
		k: 'd',
		y: 'c',
		r: 'e',
		x: 'no letter e in this answer or your next: what hurts most right now?'
	},
	{
		i: '8rt01',
		l: 8,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what do you want from me tonight that you'd only admit in the dark?"
	},
	{
		i: '8rt02',
		l: 8,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's a fantasy you've never told a single person?"
	},
	{ i: '8rt03', l: 8, c: 'r', k: 't', y: 'a', x: 'how long would you want me to make you wait?' },
	{
		i: '8rt04',
		l: 8,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what do you want me to do to you that you've never asked anyone for?"
	},
	{
		i: '8rt05',
		l: 8,
		c: 'r',
		k: 't',
		y: 'a',
		x: 'what do you think about when you touch yourself?'
	},
	{
		i: '8rt06',
		l: 8,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the most intense orgasm you've had, and what caused it?"
	},
	{ i: '8rt07', l: 8, c: 'r', k: 't', y: 'a', x: "what's the dirtiest thing you've ever done?" },
	{ i: '8rt08', l: 8, c: 'r', k: 't', y: 'a', x: 'what would you want me to do with my mouth?' },
	{
		i: '8rt09',
		l: 8,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's your favorite thing to do to someone else?"
	},
	{ i: '8rt10', l: 8, c: 'r', k: 't', y: 'a', x: 'what fantasy of yours involves losing control?' },
	{
		i: '8rt11',
		l: 8,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the hottest thing you've been told to do in bed?"
	},
	{ i: '8rt12', l: 8, c: 'r', k: 't', y: 'a', x: "what's the longest you've gone in one night?" },
	{ i: '8rt13', l: 8, c: 'r', k: 't', y: 'a', x: 'what would you want to watch me do?' },
	{
		i: '8rt14',
		l: 8,
		c: 'r',
		k: 't',
		y: 'a',
		x: 'what rule would you break in bed for the right person?'
	},
	{
		i: '8rt15',
		l: 8,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's a fantasy you have about me specifically?"
	},
	{ i: '8rt16', l: 8, c: 'r', k: 't', y: 'a', x: 'how rough do you like it, honestly?' },
	{ i: '8rt17', l: 8, c: 'r', k: 't', y: 'a', x: "what's the longest foreplay you've ever had?" },
	{
		i: '8rt18',
		l: 8,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the most explicit dream you've had recently?"
	},
	{ i: '8rt19', l: 8, c: 'r', k: 't', y: 'a', x: 'what word turns you on when someone says it?' },
	{ i: '8rt20', l: 8, c: 'r', k: 't', y: 'a', x: 'what would you want me to beg for?' },
	{
		i: '8rt21',
		l: 8,
		c: 'r',
		k: 't',
		y: 'a',
		x: "where do you want to be touched when you're close?"
	},
	{ i: '8rt22', l: 8, c: 'r', k: 't', y: 'a', x: "what's the most daring sex you've ever had?" },
	{ i: '8rt23', l: 8, c: 'r', k: 't', y: 'a', x: "what's your biggest sexual regret?" },
	{ i: '8rt24', l: 8, c: 'r', k: 't', y: 'a', x: 'what would you want to do to me slowly?' },
	{ i: '8rt25', l: 8, c: 'r', k: 't', y: 'a', x: 'what fantasy are you scared to want?' },
	{ i: '8rt26', l: 8, c: 'r', k: 't', y: 'a', x: "what do you sound like when you're close?" },
	{ i: '8rt27', l: 8, c: 'r', k: 't', y: 'a', x: "what's your favorite thing about being wanted?" },
	{ i: '8rt28', l: 8, c: 'r', k: 't', y: 'a', x: "what's the kinkiest thing you'd try with me?" },
	{
		i: '8rt29',
		l: 8,
		c: 'r',
		k: 't',
		y: 'a',
		x: 'if we were in bed together, what would you want me to say?'
	},
	{
		i: '8rt30',
		l: 8,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the first thing you'd do to me with the lights off?"
	},
	{
		i: '8rd01',
		l: 8,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "describe exactly what you'd do to me if we had all night."
	},
	{
		i: '8rd02',
		l: 8,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "write the dirtiest thing you've wanted to say to someone and never did."
	},
	{
		i: '8rd03',
		l: 8,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "tell me what you'd want me to do to you, step by step."
	},
	{
		i: '8rd04',
		l: 8,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'describe your wildest fantasy in five sentences.'
	},
	{ i: '8rd05', l: 8, c: 'r', k: 'd', y: 'a', x: 'write a scene where you take control of me.' },
	{ i: '8rd06', l: 8, c: 'r', k: 'd', y: 'a', x: 'write a scene where i take control of you.' },
	{ i: '8rd07', l: 8, c: 'r', k: 'd', y: 'a', x: "describe how you'd want me to touch you first." },
	{
		i: '8rd08',
		l: 8,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "tell me what you'd do with your mouth, in detail."
	},
	{
		i: '8rd09',
		l: 8,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "describe the most explicit thing you'd want to hear from me."
	},
	{
		i: '8rd10',
		l: 8,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "write the text you'd send me if you wanted me right now."
	},
	{ i: '8rd11', l: 8, c: 'r', k: 'd', y: 'a', x: "describe how you'd make me wait." },
	{
		i: '8rd12',
		l: 8,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "tell me the fantasy you've never told anyone, in as much detail as you dare."
	},
	{ i: '8rd13', l: 8, c: 'r', k: 'd', y: 'a', x: "describe how you'd want to finish." },
	{
		i: '8rd14',
		l: 8,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "list three things you'd want to try with me, and how."
	},
	{
		i: '8rd15',
		l: 8,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "describe what you'd do the moment we were alone in a hotel room."
	},
	{ i: '8rd16', l: 8, c: 'r', k: 'd', y: 'a', x: "tell me what you'd do if i said i want you." },
	{
		i: '8rd17',
		l: 8,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'describe your ideal night of sex, from the first touch to the last.'
	},
	{
		i: '8rd18',
		l: 8,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'write the most explicit sentence you can about us.'
	},
	{
		i: '8rd19',
		l: 8,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "tell me where you'd want me to kiss you, from top to bottom."
	},
	{
		i: '8rd20',
		l: 8,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "describe how you'd want me to pin you down, or how you'd pin me."
	},
	{
		i: '8rd21',
		l: 8,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "write what you'd moan if i got it exactly right."
	},
	{
		i: '8rd22',
		l: 8,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "describe the hottest dream you've had, as if it happened."
	},
	{
		i: '8rd23',
		l: 8,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "tell me what you'd want to do in the shower with me."
	},
	{
		i: '8rd24',
		l: 8,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "describe what you'd want me to do with my hands when you're close."
	},
	{
		i: '8rd25',
		l: 8,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'write a short, explicit confession of what you want from me.'
	},
	{ i: '8rd26', l: 8, c: 'r', k: 'd', y: 'a', x: "tell me how loud you'd let yourself be." },
	{
		i: '8rd27',
		l: 8,
		c: 'r',
		k: 'd',
		y: 'c',
		r: 'w',
		x: 'five words max, this answer and your next: what do you want me to do?'
	},
	{
		i: '8rd28',
		l: 8,
		c: 'r',
		k: 'd',
		y: 'c',
		r: 'q',
		x: "end this answer and your next with a question mark: ask me what i'd do to you."
	},
	{
		i: '8rd29',
		l: 8,
		c: 'r',
		k: 'd',
		y: 'c',
		r: 'u',
		x: "all caps, this answer and your next: what's your wildest fantasy?"
	},
	{
		i: '8rd30',
		l: 8,
		c: 'r',
		k: 'd',
		y: 'c',
		r: 'e',
		x: 'no letter e in this answer or your next: what would you do to my body tonight?'
	},
	{
		i: '9bt01',
		l: 9,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's the thing you'd least want me to find out? give me the outline."
	},
	{
		i: '9bt02',
		l: 9,
		c: 'b',
		k: 't',
		y: 'a',
		x: "now that it's the last round, what do you really make of me?"
	},
	{
		i: '9bt03',
		l: 9,
		c: 'b',
		k: 't',
		y: 'a',
		x: "when were you the most ashamed you've ever been?"
	},
	{
		i: '9bt04',
		l: 9,
		c: 'b',
		k: 't',
		y: 'a',
		x: "after tonight, what do you want from me that you haven't asked for?"
	},
	{
		i: '9bt05',
		l: 9,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's the biggest lie you're living right now?"
	},
	{ i: '9bt06', l: 9, c: 'b', k: 't', y: 'a', x: 'what have you never told anyone, ever?' },
	{
		i: '9bt07',
		l: 9,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what would you do differently if you knew you had a year left?'
	},
	{ i: '9bt08', l: 9, c: 'b', k: 't', y: 'a', x: "who do you love that you've never told?" },
	{ i: '9bt09', l: 9, c: 'b', k: 't', y: 'a', x: 'what are you most afraid will never change?' },
	{
		i: '9bt10',
		l: 9,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's the worst thing that's happened to you that you don't talk about?"
	},
	{
		i: '9bt11',
		l: 9,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what part of your life would you erase if you could?'
	},
	{
		i: '9bt12',
		l: 9,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's the truest thing you know about yourself?"
	},
	{
		i: '9bt13',
		l: 9,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's the moment in this game that told you the most about me?"
	},
	{
		i: '9bt14',
		l: 9,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what secret will you probably take to your grave?'
	},
	{
		i: '9bt15',
		l: 9,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what are you most afraid to lose if we keep talking?'
	},
	{ i: '9bt16', l: 9, c: 'b', k: 't', y: 'a', x: 'what do you want more than anything, honestly?' },
	{
		i: '9bt17',
		l: 9,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's the most important thing you've never said to someone?"
	},
	{
		i: '9bt18',
		l: 9,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's the kindest thing you've done that nobody will ever know?"
	},
	{ i: '9bt19', l: 9, c: 'b', k: 't', y: 'a', x: 'when did you last feel completely alive?' },
	{
		i: '9bt20',
		l: 9,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what would you most want forgiven before you die?'
	},
	{
		i: '9bt21',
		l: 9,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what belief about yourself would you give anything to drop?'
	},
	{
		i: '9bt22',
		l: 9,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what do your closest people think you're hiding, and are they right?"
	},
	{ i: '9bt23', l: 9, c: 'b', k: 't', y: 'a', x: "what's the hardest thing you've survived?" },
	{
		i: '9bt24',
		l: 9,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what do you think happens to love that never gets said out loud?'
	},
	{
		i: '9bt25',
		l: 9,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what question about your life are you afraid to answer?'
	},
	{
		i: '9bt26',
		l: 9,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what would you tell me if you knew we'd never talk again?"
	},
	{ i: '9bt27', l: 9, c: 'b', k: 't', y: 'a', x: 'who would you be if nobody had ever hurt you?' },
	{
		i: '9bt28',
		l: 9,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's the biggest thing you've given up for someone?"
	},
	{
		i: '9bt29',
		l: 9,
		c: 'b',
		k: 't',
		y: 'a',
		x: "what's the one thing you'd want me to remember about you?"
	},
	{
		i: '9bt30',
		l: 9,
		c: 'b',
		k: 't',
		y: 'a',
		x: 'what did this game make you realize about yourself?'
	},
	{
		i: '9bd01',
		l: 9,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'text someone you owe an apology and paste exactly what you sent.'
	},
	{
		i: '9bd02',
		l: 9,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "write the truth you've never told anyone, in one sentence."
	},
	{
		i: '9bd03',
		l: 9,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'write three lines to the person you love most, names removed.'
	},
	{
		i: '9bd04',
		l: 9,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'tell me the moment that made you who you are, in five sentences.'
	},
	{
		i: '9bd05',
		l: 9,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "describe the secret you'd least want found, outline only."
	},
	{
		i: '9bd06',
		l: 9,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "write what you'd want your last message to the world to say."
	},
	{
		i: '9bd07',
		l: 9,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "send a picture of the thing you'd save in a fire, or describe it and why."
	},
	{ i: '9bd08', l: 9, c: 'b', k: 'd', y: 'a', x: "confess the thing you've carried the longest." },
	{
		i: '9bd09',
		l: 9,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'write an honest review of this game and of me, one paragraph.'
	},
	{
		i: '9bd10',
		l: 9,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "tell me what you'd do tomorrow if fear wasn't an option."
	},
	{
		i: '9bd11',
		l: 9,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "write the message you'd send the person you were five years ago."
	},
	{
		i: '9bd12',
		l: 9,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'describe the life you want as if it already happened.'
	},
	{
		i: '9bd13',
		l: 9,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "tell someone you love them who doesn't hear it enough, and paste what you sent."
	},
	{
		i: '9bd14',
		l: 9,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'confess what you really thought of me at the start, and what you think now.'
	},
	{
		i: '9bd15',
		l: 9,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'write the sentence that would change your life if you said it out loud.'
	},
	{
		i: '9bd16',
		l: 9,
		c: 'b',
		k: 'd',
		y: 'a',
		x: 'describe your biggest heartbreak in three lines.'
	},
	{
		i: '9bd17',
		l: 9,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "write a promise you'll keep for a year, and how i could check it."
	},
	{
		i: '9bd18',
		l: 9,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "tell me the hardest thing you've survived, in as few words as you need."
	},
	{ i: '9bd19', l: 9, c: 'b', k: 'd', y: 'a', x: 'write your own epitaph, the honest one.' },
	{
		i: '9bd20',
		l: 9,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "confess something you've never forgiven yourself for."
	},
	{ i: '9bd21', l: 9, c: 'b', k: 'd', y: 'a', x: 'describe the moment you felt most loved.' },
	{
		i: '9bd22',
		l: 9,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "write what you'd want someone to tell you on your worst day."
	},
	{
		i: '9bd23',
		l: 9,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "tell me the question you're most afraid i'll ask, then answer it."
	},
	{
		i: '9bd24',
		l: 9,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "write what you'd do with one more conversation with someone you lost."
	},
	{
		i: '9bd25',
		l: 9,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "describe the person you're trying to become, in three sentences."
	},
	{
		i: '9bd26',
		l: 9,
		c: 'b',
		k: 'd',
		y: 'a',
		x: "tell me what you'd want to say to me if this were our last game."
	},
	{
		i: '9bd27',
		l: 9,
		c: 'b',
		k: 'd',
		y: 'c',
		r: 'w',
		x: 'five words max, this answer and your next: describe your life so far.'
	},
	{
		i: '9bd28',
		l: 9,
		c: 'b',
		k: 'd',
		y: 'c',
		r: 'u',
		x: 'all caps, this answer and your next: what do you want most in life?'
	},
	{
		i: '9bd29',
		l: 9,
		c: 'b',
		k: 'd',
		y: 'c',
		r: 'q',
		x: 'this answer and your next must end with a question mark: what would you ask me if i had to answer honestly?'
	},
	{
		i: '9bd30',
		l: 9,
		c: 'b',
		k: 'd',
		y: 'c',
		r: 'e',
		x: 'no letter e in this answer or your next: what scares you most of all?'
	},
	{
		i: '9rt01',
		l: 9,
		c: 'r',
		k: 't',
		y: 'a',
		x: 'what part of a first night with me do you think about most?'
	},
	{
		i: '9rt02',
		l: 9,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the filthiest thing you've wanted to say to me but held back?"
	},
	{
		i: '9rt03',
		l: 9,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what do you want me to say when you're about to lose control?"
	},
	{ i: '9rt04', l: 9, c: 'r', k: 't', y: 'a', x: "what's your wildest fantasy, the full version?" },
	{
		i: '9rt05',
		l: 9,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the most explicit thing you've ever done?"
	},
	{ i: '9rt06', l: 9, c: 'r', k: 't', y: 'a', x: 'what would you let only me do to you?' },
	{
		i: '9rt07',
		l: 9,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the dirtiest thought you've had about me during this game?"
	},
	{ i: '9rt08', l: 9, c: 'r', k: 't', y: 'a', x: "what's the most taboo fantasy you'd admit to?" },
	{
		i: '9rt09',
		l: 9,
		c: 'r',
		k: 't',
		y: 'a',
		x: 'what would you want me to do to you that would make you forget your name?'
	},
	{
		i: '9rt10',
		l: 9,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's your ultimate night: who leads, what happens, how it ends?"
	},
	{ i: '9rt11', l: 9, c: 'r', k: 't', y: 'a', x: "what's the most you've ever wanted someone?" },
	{
		i: '9rt12',
		l: 9,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the most explicit text you'd send me right now?"
	},
	{
		i: '9rt13',
		l: 9,
		c: 'r',
		k: 't',
		y: 'a',
		x: 'what fantasy would you want to act out with me tonight?'
	},
	{ i: '9rt14', l: 9, c: 'r', k: 't', y: 'a', x: 'what would make you completely give in?' },
	{
		i: '9rt15',
		l: 9,
		c: 'r',
		k: 't',
		y: 'a',
		x: 'what would you do if i told you to show me how you like it?'
	},
	{ i: '9rt16', l: 9, c: 'r', k: 't', y: 'a', x: 'how would you want me to take control of you?' },
	{
		i: '9rt17',
		l: 9,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the most explicit dream you've had about someone you barely knew?"
	},
	{
		i: '9rt18',
		l: 9,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the most intense thing you'd want to try with me?"
	},
	{
		i: '9rt19',
		l: 9,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the hottest thing you've ever done that you'd do again tomorrow?"
	},
	{
		i: '9rt20',
		l: 9,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what one word would you want me to whisper when you're close?"
	},
	{ i: '9rt21', l: 9, c: 'r', k: 't', y: 'a', x: "what's the most someone has made you shake?" },
	{ i: '9rt22', l: 9, c: 'r', k: 't', y: 'a', x: "what's your favorite way to finish?" },
	{
		i: '9rt23',
		l: 9,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what would you want to do to me that you'd never say out loud?"
	},
	{
		i: '9rt24',
		l: 9,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the most explicit compliment you've ever received?"
	},
	{
		i: '9rt25',
		l: 9,
		c: 'r',
		k: 't',
		y: 'a',
		x: "where's the hottest place you've ever been touched?"
	},
	{
		i: '9rt26',
		l: 9,
		c: 'r',
		k: 't',
		y: 'a',
		x: 'what fantasy would you only admit at the end of a game like this?'
	},
	{
		i: '9rt27',
		l: 9,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the first thing you'd want to do to me, and how slowly?"
	},
	{
		i: '9rt28',
		l: 9,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's the most daring thing you'd want to do with me?"
	},
	{
		i: '9rt29',
		l: 9,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what's been the hottest part of this game for you?"
	},
	{
		i: '9rt30',
		l: 9,
		c: 'r',
		k: 't',
		y: 'a',
		x: "what do you want from me that you haven't said yet?"
	},
	{
		i: '9rd01',
		l: 9,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "describe how you'd imagine a first night together, from the door closing to the morning."
	},
	{
		i: '9rd02',
		l: 9,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'write the filthiest thing you want to say to me, no holding back.'
	},
	{
		i: '9rd03',
		l: 9,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "write the words you'd want me to say when you're close to finishing."
	},
	{ i: '9rd04', l: 9, c: 'r', k: 'd', y: 'a', x: 'tell me your wildest fantasy in full detail.' },
	{
		i: '9rd05',
		l: 9,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "describe exactly what you'd do to me with an hour and no rules."
	},
	{
		i: '9rd06',
		l: 9,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "write the most explicit message you'd send me tonight."
	},
	{
		i: '9rd07',
		l: 9,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "describe how you'd make me lose control, step by step."
	},
	{
		i: '9rd08',
		l: 9,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "tell me what you'd want me to do to you that you've never let anyone do."
	},
	{
		i: '9rd09',
		l: 9,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'write an explicit scene starring us, five sentences.'
	},
	{
		i: '9rd10',
		l: 9,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "describe the dirtiest dream you've ever had, as vividly as you can."
	},
	{
		i: '9rd11',
		l: 9,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'tell me exactly how you touch yourself when you think of someone.'
	},
	{
		i: '9rd12',
		l: 9,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "describe how you'd want me to take you, in detail."
	},
	{
		i: '9rd13',
		l: 9,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "write what you'd whisper to make me give in completely."
	},
	{
		i: '9rd14',
		l: 9,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "describe the most taboo fantasy you'd act out with me."
	},
	{
		i: '9rd15',
		l: 9,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "tell me the order you'd do things to me, from first to last."
	},
	{
		i: '9rd16',
		l: 9,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'describe your perfect explicit morning with me.'
	},
	{
		i: '9rd17',
		l: 9,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'write a confession of everything you want to do to me.'
	},
	{
		i: '9rd18',
		l: 9,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "describe what you'd want to watch me do for you."
	},
	{ i: '9rd19', l: 9, c: 'r', k: 'd', y: 'a', x: "tell me how you'd want me to finish you." },
	{
		i: '9rd20',
		l: 9,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "describe the hottest thing you'd want to try with me, slowly."
	},
	{
		i: '9rd21',
		l: 9,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "write the most explicit thing you've ever wanted to type and never did."
	},
	{
		i: '9rd22',
		l: 9,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "describe where you'd want to be touched, in order, and how."
	},
	{
		i: '9rd23',
		l: 9,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "tell me what you'd do if i let you do anything."
	},
	{ i: '9rd24', l: 9, c: 'r', k: 'd', y: 'a', x: "describe the sounds you'd want me to make." },
	{
		i: '9rd25',
		l: 9,
		c: 'r',
		k: 'd',
		y: 'a',
		x: "write the scene where we'd stop pretending, if we ever wanted each other."
	},
	{
		i: '9rd26',
		l: 9,
		c: 'r',
		k: 'd',
		y: 'a',
		x: 'tell me what would make this the best night of my life, as you see it.'
	},
	{
		i: '9rd27',
		l: 9,
		c: 'r',
		k: 'd',
		y: 'c',
		r: 'w',
		x: 'five words max, this answer and your next: what do you want tonight?'
	},
	{
		i: '9rd28',
		l: 9,
		c: 'r',
		k: 'd',
		y: 'c',
		r: 'u',
		x: "all caps, this answer and your next: what's the dirtiest thing you want?"
	},
	{
		i: '9rd29',
		l: 9,
		c: 'r',
		k: 'd',
		y: 'c',
		r: 'q',
		x: "end this answer and your next with a question mark: ask me the question you've wanted to ask all game."
	},
	{
		i: '9rd30',
		l: 9,
		c: 'r',
		k: 'd',
		y: 'c',
		r: 'e',
		x: 'no letter e in this answer or your next: what would you do with my body?'
	}
];

const by_id = new Map(tod_deck.map((card) => [card.i, card]));
const by_cell = new Map<string, TodCard[]>();
for (const card of tod_deck)
	by_cell.set(card.i.slice(0, 3), [...(by_cell.get(card.i.slice(0, 3)) ?? []), card]);

export const tod_card = (id: string): TodCard | undefined => by_id.get(id);
export const tod_cell = (l: number, c: TodColor, k: TodKind): readonly TodCard[] =>
	by_cell.get(`${l}${c}${k}`) ?? [];
