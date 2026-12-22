/* One question a day. All written for this app. The order inside each list is part of a prompt's id, so add new ones at the end. */
import { daysBetween, type Day } from "./day";
export type Theme = "self" | "thanks" | "people" | "courage" | "values" | "craft";
export const THEMES: Record<Theme, string> = { self: "Knowing yourself", thanks: "Gratitude", people: "People", courage: "Courage", values: "Values", craft: "Craft" };
const BANK: Record<Theme, string> = {
self: `What did you keep putting off today, and what were you doing instead?
When were you most awake today? What was going on around you?
What did you complain about this week that you could change by Friday?
Which part of today would you happily do again tomorrow?
What do people come to you for? Do you enjoy giving it?
What were you wrong about recently, and how did you find out?
Which small thing irritates you more than it should? What might be under it?
If today had a title, what would it be?
What do you know about yourself now that you did not know a year ago?
What were you thinking about in the shower or on the way home?
When did you last lose track of time? What were you doing?
What do you say yes to out of habit?
Which of your moods did other people notice before you did?
What did you want at fifteen that you still want?
What is taking up room in your head tonight? Put it down here.
How do you act when you are tired? Who sees it first?
What have you stopped enjoying but kept doing?
What would a stranger get wrong about you after one hour?
What does your room say about your week?
Which advice do you give often and rarely follow?
What made you laugh out loud most recently?
What are you quietly good at?
What did you avoid looking at today? A message, a mark, a balance, a mirror?
What kind of tired are you right now: body, head or people?
Which rule of yours has stopped being useful?
What does a good ordinary Tuesday look like for you?
What did you believe this morning that you doubt tonight?
Which worry from last month turned out to be nothing?
What do you do when nobody needs anything from you?
What are you pretending not to mind?
What would you like to be asked about more often?`,
thanks: `Who made your week easier, and do they know?
What worked today without you having to think about it?
Which meal this week was better than it needed to be?
What did your body let you do today?
Name something you own that has lasted longer than you expected.
Who taught you something you used today?
What did someone do right this week that usually goes unnoticed?
Which sound from today would you keep?
What problem do you no longer have?
What is within ten steps of you that you would miss if it were gone?
Who waited for you, saved you a seat or kept you some food?
Which place in your town are you glad exists?
What went wrong this week but could have gone much worse?
What did you get to choose today?
Which message did you smile at? Go back and read it again.
What is easier now than it was six months ago? Who helped?
What did the weather give you today?
Whose work did you depend on today without ever meeting them?
What did you learn for free this month?
What was the best minute of today?
Which song, page or scene has kept you company lately?
Who has forgiven you for something?
What is a chore you do not have to do because somebody else does it?
What did you nearly miss today?
Which habit are you glad an earlier you started?
What was the kindest thing you overheard recently?
What do you have today that you once hoped for?
Who makes you feel calmer just by being in the room?
What ended at the right time?
Which ordinary object made today work?
What would you put on a list called small luxuries?`,
people: `Who have you been meaning to call? What stops you?
What did someone tell you today between the words?
Who do you talk about more than you talk to?
When did you last change your mind because of a friend?
What does your family do that you only later found out was unusual?
Who did you interrupt today? What were they about to say?
Which friend would you call at two in the morning? Who would call you?
What do you owe someone: an answer, an apology, a visit?
Who knows how your week really went?
What would you like to thank a teacher for?
Which conversation from this week are you still having in your head?
Who brings out a version of you that you like?
What did you learn about somebody by watching, not asking?
Who did you help this week? Did they ask, or did you notice?
What do you and your closest friend disagree about?
Which question would you like to ask a grandparent?
Who have you outgrown, and how did you handle it?
What is one thing you could do tomorrow that would make somebody's day lighter?
When did you feel left out? Who else might have felt it too?
What joke would only one person understand?
Who did you judge too quickly this month?
What do you need from someone that you have not said aloud?
Whose good news did you find hard to hear? Why that one?
How do people know you care about them? Would they agree?
Which person would you like to know better, and what is the first step?
What did you copy from somebody you admire?
Who gave you honest advice you did not want?
What does home sound like when everyone is there?
What boundary did you keep, or wish you had kept, this week?
Who has changed the most since you met them?
What would the person who sat next to you today say about you?`,
courage: `What did you do today that you were unsure about?
What would you try this month if nobody would ever hear how it went?
Which conversation would take three minutes and save you three weeks?
What did you say no to? How did it feel an hour later?
When did you last speak first?
What are you waiting for permission to do?
Which failure of yours makes a good story now?
What is the smallest step toward the thing that scares you?
What did you not say in the room, and say later on the way home?
What would you do on Monday if you trusted yourself a little more?
When did you ask for help before you had to?
Which fear have you already outlived?
What have you been calling a plan that is really a wait?
What did you start before you felt ready? How did the first hour go?
Who saw you make a mistake this week? What happened next?
What is one thing you could finish badly instead of not at all?
Which opinion do you hold that your friends do not?
What would you apologise for if it cost you nothing?
When did being careful cost you something?
What did you admit you did not know?
What are you allowed to quit?
Which door did you not knock on? Is it still there?
What would you like to be brave about before the year ends?
When did you last stand up for someone who was not in the room?
What would you attempt again now that you know more?
What does your body do when you are nervous? What helped last time?
Which decision keeps coming back because you have not made it?
What risk did your parents take that you are living inside?
What did you let someone else do their own way?
What would you write if nobody were ever going to read this?
Where did you choose the harder honest thing over the easier polite one?`,
values: `What did you spend money on this week that you would buy again?
Where did your best hour go today? Who got it?
What would you refuse to do for any salary?
Which promise to yourself did you keep today?
What do you want to be known for by ten people, not ten thousand?
What did you walk past today that bothered you?
When did you act like the person you mean to be?
What are you optimising that does not matter much?
What does enough look like for you this year?
Which rule would you break for a friend?
What did you give your attention to that did not deserve it?
If you had to give up one weekly habit, which one would you defend?
What do you want your weekends to be for?
What was fair about today? What was not?
Which compliment would mean the most to you, and from whom?
What do you own too much of?
What would you teach a younger cousin about money?
What did you do today that nobody will ever know about?
Which value did you get from home and keep on purpose?
Which one did you leave behind?
What did success look like to you at ten years old? And now?
What are you saving for that is not a thing?
Where do your words and your calendar disagree?
What would you like to be doing on an ordinary afternoon at sixty?
What do you defend in arguments even when you are tired?
Which piece of news stayed with you, and why that one?
What would you do with one extra free hour every day? Be honest.
When did you choose comfort this week? Was it the right choice?
What did you borrow, and how did you return it?
What makes a day count for you?
What would you keep doing even if you never got better at it?`,
craft: `What did you make today, even if it was only a decision?
Which part of your work do you rush? What would slowing it down show you?
What did you understand today that was foggy yesterday?
What was the hardest ten minutes of work today? What made it hard?
Explain one thing you learnt this week as if to a twelve year old.
What would you do differently if you had to start that project again?
Which mistake keeps coming back? What usually happens just before it?
Whose work do you study? What exactly do they do well?
What did you leave unfinished on purpose?
Which tool or trick saved you time this week?
What are you practising, and what are you only repeating?
What does good look like for the thing you are working on?
Which feedback stung because it was right?
What did you remove that made something better?
Where did you get stuck, and what got you moving again?
What would you like to be able to do by next summer?
What did you finish this week? Did you stop to notice?
Which question should you have asked at the start?
What is the dullest part of what you do well? Why do you keep at it?
What did you do today with care that nobody asked for?
What could you explain only by drawing it? Try it in words.
When is your work at its best: early, late, alone, with others?
What is one thing worth doing more slowly tomorrow?
Which skill of yours is getting rusty?
What did you learn by watching someone work?
What would make tomorrow's first half hour easy to start?
What did you measure this week, and what did it miss?
Which old piece of work would you still sign your name to?
What are you making too complicated?
What did you try that did not work, and what did it rule out?
What is the next small piece, and when will you do it?`,
};
export interface Prompt { id: string; theme: Theme; text: string }
export const PROMPTS: Prompt[] = (Object.keys(BANK) as Theme[]).flatMap(theme => BANK[theme].split("\n").map((text, i) => ({ id: `${theme}${i + 1}`, theme, text })));
export const promptById = (id: string) => PROMPTS.find(p => p.id === id) ?? null;
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
/** The question for a day. Every day walks one step along a fixed shuffle, so none returns until all have been seen. `used` holds the ones answered lately, and `swaps` counts how often today's was changed. */
export function promptFor(day: Day, used: ReadonlySet<string>, swaps = 0): Prompt {
  const n = PROMPTS.length; let step = 71; while (gcd(step, n) !== 1) step++; const at = (i: number) => PROMPTS[(((i * step) % n) + n) % n], today = daysBetween("2026-01-01", day), half = Math.round(n / 2);
  const line = [today]; for (let k = 0; k < half; k++) { line.push(today + half + k); if (k) line.push(today + half - k); }      // a swap takes the one furthest from now, so it has not been seen lately and is not about to be
  const free = line.map(at).filter((p, i, a) => !used.has(p.id) && a.indexOf(p) === i); return free[swaps % free.length] ?? at(today);
}
