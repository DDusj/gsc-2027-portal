export interface ReadingBlock {
  kind: 'question' | 'paragraph' | 'callout' | 'list';
  heading?: string;
  text?: string;
  items?: { title?: string; body: string }[];
}

export interface ReadingChapter {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  pageRef: string;
  audioUrl: string;
  durationSec: number;
  blocks: ReadingBlock[];
}

export const READING_ASSIGNMENT_META = {
  id: 'integrity-without-it-nothing-works',
  title: 'Integrity: Without It, Nothing Works',
  subtitle: 'Integrity is a matter of a person’s word — nothing more and nothing less.',
  author: 'Michael C. Jensen (Interview by Karen Christensen)',
  publication: 'Rotman Magazine, Fall 2009 (pp. 16–20) · Revised March 28, 2014 · ROT088',
  authorBio:
    'Michael Jensen is the Jesse Isidor Straus Professor of Business Administration, Emeritus at Harvard Business School and founder/chairman of the Social Science Research Network (SSRN). Based on the paper "Integrity: A Positive Model that Incorporates the Normative Phenomena of Morality, Ethics and Legality", co-written with Werner Erhard and Steve Zaffron (ssrn.com/abstract=920625).',
  decemberDeadline: '2026-12-31',
  januaryDeadline: '2027-01-15',
};

export const READING_CHAPTERS: ReadingChapter[] = [
  {
    id: 'ch1',
    number: 1,
    title: 'Integrity vs. Morality & Ethics — And Honouring Your Word',
    subtitle: 'Distinguishing integrity as a positive law (like gravity) and what it looks like in daily life',
    pageRef: 'Pages 1–2',
    audioUrl: '/audio/integrity-ch01.m4a?v=2',
    durationSec: 191,
    blocks: [
      {
        kind: 'question',
        text: 'There is some confusion between the terms integrity, morality and ethics. How do you differentiate them?',
      },
      {
        kind: 'paragraph',
        text: 'These three phenomena are widely understood to provide standards of "correct" behaviour, but people generally get them mixed up. The primary differentiation I make between them is to distinguish integrity from morality and ethics. Integrity is a purely positive proposition. It has nothing to do with good vs. bad. Think for a moment about the Law of Gravity: there is no such thing as "good" or "bad" gravity; like integrity, it just "is". Morality and ethics, on the other hand, are normative concepts in that they deal with matters of good or bad, right vs. wrong. Morality refers to a society’s standards of right and wrong behaviour for individuals and groups within that society, while ethics refers to the normative set of values that apply to all members of a group or organization. Thus, both morality and ethics relate to desirable vs. undesirable behaviour.',
      },
      {
        kind: 'question',
        text: 'You define integrity as “what it takes for a person to be whole and complete.” What does this look like in daily life?',
      },
      {
        kind: 'paragraph',
        text: 'An individual is whole and complete when their word is whole and complete, and their word is whole and complete when they honour their word. We can honour our word in one of two ways: first, by keeping our word, and on time; or second, as soon as we know that we won’t keep our word, we inform all parties counting on us to keep our word and clean up any mess that we’ve caused in their lives. When we do this, we are honouring our word despite having not kept it, and we have maintained our integrity.',
      },
      {
        kind: 'paragraph',
        text: 'If you are serious about being a person of integrity, you will think very carefully before giving your word to anyone or anything, and you will never give your word to two or more things that are mutually inconsistent. As they should, many people focus on the importance of keeping their word; however, if one does not consider how to maintain integrity when one cannot or will not keep one’s word, this is sure to lead to out-of-integrity behaviour at some point. If you’re up to anything important in life, you will not always be able to keep your word, and that’s alright, but if you are a person of integrity, you will always honour your word.',
      },
      {
        kind: 'paragraph',
        text: 'Integrity is important to individuals, groups, organizations and society because it creates workability. Without integrity, the workability of any object, system, person, group or organization declines; and as workability declines, the opportunity for performance declines. Therefore, integrity is a necessary condition for maximum performance. As an added benefit, honouring one’s word is also an actionable pathway to being trusted by others.',
      },
    ],
  },
  {
    id: 'ch2',
    number: 2,
    title: 'Your Word to Yourself & The Ontological Law of Integrity',
    subtitle: 'Self-discipline, personal workability, and 100%–500% gains in performance',
    pageRef: 'Pages 2–3',
    audioUrl: '/audio/integrity-ch02.m4a?v=2',
    durationSec: 289,
    blocks: [
      {
        kind: 'question',
        text: 'You believe that a key aspect of integrity involves the relationship one has with oneself. Please explain the importance of this.',
      },
      {
        kind: 'paragraph',
        text: 'One’s word to one’s self is a critical part of integrity. The foundation for being a person of integrity is giving your word to yourself (or declaring to yourself) the following. First, “Who I am is my word”, and second, “I give my word to myself that I am a person of integrity.” Without this foundation you will never be a person of integrity.',
      },
      {
        kind: 'paragraph',
        text: 'By not being serious when we give our word to ourselves, we forfeit the opportunity to maintain our integrity by honouring our word to ourselves. For example, think of occasions when the issue of self-discipline comes up, and the ease with which we often dismiss it. It may be something trivial like, “I’m going to work out tomorrow at nine o’clock”, or something serious like, “I will never cheat on my wife”. By failing to honour our word to ourselves, not only do we undermine ourselves as persons of integrity, but we diminish who we are as a person — we are less than whole and complete as a person. If we aren’t serious about this aspect of integrity, it will create "unworkability" in our life: we will appear to others as inconsistent, unreliable and unpredictable. You simply cannot be a whole and complete person if you do not honour your word to yourself. Unfortunately, people almost universally justify or rationalize the mess in their lives resulting from their personal out-of-integrity behavior. They point to external causes of the mess in their lives and never acknowledge that the mess arises from their own personal out-of-integrity behavior.',
      },
      {
        kind: 'question',
        text: 'Your Ontological Law of Integrity says that integrity has a critical effect on business: increased performance. How does integrity translate into performance?',
      },
      {
        kind: 'paragraph',
        text: 'As I’ve said, integrity is a necessary condition for maximum performance. That is, if something is in integrity — is whole, complete, unbroken — it has maximum workability. But because it takes more than workability (a product of integrity) alone to realize maximum performance, integrity is not a sufficient condition for maximum performance. The proposition is that if you violate the Law of Integrity, the opportunity-set for your performance will shrink and therefore your actual performance is likely to suffer. As with the gravity analogy, this is just a plain fact: if you attempt to violate the Law of Gravity without a parachute, you will suffer severe consequences. We argue that if you respect the Law of Integrity you will experience enormous increases in performance, both in your organization and in your life.',
      },
      {
        kind: 'question',
        text: 'You believe that the effects of out-of-integrity behaviour are significantly more damaging than most people believe. Please discuss.',
      },
      {
        kind: 'paragraph',
        text: 'People tend to view integrity as a virtue that is "nice to have", but not as something that is directly related to performance. They fail to link the difficulties in their lives or in their organizations to out-of-integrity behaviour. But the increases in performance that are possible by focusing on integrity are huge: I’m not talking about a 10 per cent increase in output or productivity — it’s more like 100 to 500 per cent. At my organization, the Social Science Research Network (SSRN), after three years of implementing these notions, our CEO Gregg Gordon will tell you that we’ve seen in excess of a 300 per cent increase in output, with essentially no increase in inputs. And our people are happier.',
      },
      {
        kind: 'callout',
        heading: 'Integrity, Morality and Ethics, Defined',
        items: [
          {
            title: 'Integrity',
            body: 'A state or condition of being whole, complete, unbroken, unimpaired, sound, in perfect condition.',
          },
          {
            title: 'Morality',
            body: 'In a given society, in a given era of that society, morality is the generally-accepted standards of what is desirable and undesirable; of right and wrong conduct, and what is considered by that society as good or bad behaviour of a person, group or entity.',
          },
          {
            title: 'Ethics',
            body: 'In a given group, ethics is the agreed upon standards of what is desirable and undesirable; of right and wrong conduct; of what is considered by that group as good and bad behaviour of a person, group or entity that is a member of the group, and may include defined bases for discipline, including exclusion.',
          },
        ],
      },
    ],
  },
  {
    id: 'ch3',
    number: 3,
    title: 'Objects, Systems & The Cost-Benefit Trap',
    subtitle: 'Integrity of design, implementation, and use — and why cost-benefit analysis destroys integrity',
    pageRef: 'Pages 3–4',
    audioUrl: '/audio/integrity-ch03.m4a?v=2',
    durationSec: 239,
    blocks: [
      {
        kind: 'question',
        text: 'Objects and systems can also have integrity. Please explain.',
      },
      {
        kind: 'paragraph',
        text: 'Integrity for objects and systems is a matter of the components that make up the object or system and the relationship between those components. Three critical aspects are their design, the implementation of the design and the use to which the object or system is put. If an object or system is to have maximum opportunity for performance, it must have integrity in each of these aspects. The design must be capable of fulfilling the purpose for which it was designed — for example, to provide transportation or flotation. In addition, to have integrity the implementation of the design must be whole and complete; and finally the use of the object or system must have integrity. If any of these three aspects is not present, the object or system will be "out-of-integrity", its workability will be compromised and its opportunity for performance will be reduced. For example, if a 300-pound man attempts to use a life preserver designed for a 50-pound child, he is in big trouble.',
      },
      {
        kind: 'paragraph',
        text: 'This distinction — between the integrity of design, the integrity of implementation and the integrity of use — has proven to be of enormous value to me and my colleagues in running SSRN. Of course, any large computer system is going to have issues, and thinking about the source of problems as due to potential failures of integrity of design, integrity of implementation or integrity of use has resulted in enormous insights for us.',
      },
      {
        kind: 'question',
        text: 'What are the costs of dealing with an object, person or entity that is out-of-integrity?',
      },
      {
        kind: 'paragraph',
        text: 'Consider the experience of dealing with an object that lacks integrity, such as a car. When one or more of its components is missing or malfunctioning, it becomes unreliable and unpredictable, and it creates those same characteristics in our lives: the car fails in traffic; we inadvertently create a traffic jam; we are late for our appointment; and we disappoint our colleagues. In effect, the out-of-integrity car has created a lack of integrity in our life, with all sorts of fallout and repercussions that reduce workability. The same thing is true of our associations with persons, groups or organizations that are out-of-integrity. These effects generally go unrecognized, but they are significant.',
      },
      {
        kind: 'question',
        text: 'How does “cost-benefit analysis” affect integrity?',
      },
      {
        kind: 'paragraph',
        text: 'This is a great failure of the curriculum of every business school I know: we teach our students the importance of conducting a cost/benefit analysis in everything they do. In most cases, this is useful — but not when it comes to behaving with integrity. In fact, treating integrity (i.e. honouring your word) as a matter of cost/benefit analysis virtually guarantees that you will not be a person of integrity. When not keeping my word, if I apply a cost/benefit analysis to honouring my word, I am either out-of-integrity to start with — because I have not stated the cost/benefit contingency that is in fact part of my word when I give it, or to have integrity I must say something like the following: “I will honour my word when it comes time to do so if the costs of doing so are less than the benefits.” Such a statement, while technically leaving me with integrity, is unlikely to engender trust. Indeed, I have just told you that my word means nothing.',
      },
      {
        kind: 'paragraph',
        text: 'If I had one recommendation for improvement to the curriculum of every business school, it would be to make it very clear to students that cost/benefit analysis is very important almost everywhere in life — but not with respect to honouring one’s word. In my view, this is a major root cause of the current economic crisis.',
      },
    ],
  },
  {
    id: 'ch4',
    number: 4,
    title: 'Restoring Trust & Turning Service Failures Around',
    subtitle: 'Why honouring your word when you fail to keep it builds trust faster than anything else',
    pageRef: 'Pages 4–5',
    audioUrl: '/audio/integrity-ch04.m4a?v=2',
    durationSec: 203,
    blocks: [
      {
        kind: 'question',
        text: 'Trust in the business community has plummeted in recent months. What has to happen for it to be restored?',
      },
      {
        kind: 'paragraph',
        text: 'Out-of-integrity behaviour has been pervasive, both on an organizational and an individual basis. Recall that the integrity of an object or system depends on the integrity of the design of that object or system, the integrity of the implementation of that design and the integrity of the use of that object or system. Looking at the subprime mortgage crisis, each element of the system evolved in a way that left it out-of-integrity: the system ended up such that people were rewarded for creating and selling mortgages and mortgage-backed securities, but not mortgages and mortgage-backed securities that would be paid. Obviously such a system lacked integrity, and we are paying a very steep price. Moreover, the politics of the situation is now encouraging homeowners (who gave their word to paying back the money they borrowed to purchase their homes) that it is OK to quit paying one’s mortgage in the case where the homeowner is "under water" — that is, where the value of the home is now less than the mortgage on the home.',
      },
      {
        kind: 'paragraph',
        text: 'Putting the system back in order is deceptively simple: people have to start honouring their word. If they do, trust will materialize almost instantly. The interesting thing about it is that you actually create trust more rapidly if you fail to keep your word but you honour it, because this is always so surprising to people. If you’re straight with people — “I told you that I’d have this report done a month from now, but I know now that I’m not going to be able to and I apologize, but I’ll get it to you in a month and a half. Let’s have a talk about what I can do to clean up the mess I have caused for you.” If I then get the report to you in a month and a half, our relationship will be strengthened; but if I simply don’t keep my original word, trust will be lost.',
      },
      {
        kind: 'paragraph',
        text: 'There are great examples of service failures that have turned out positive. Bitner, Booms and Tetrault in their study “The Service Encounter: Diagnosing Favorable and Unfavorable Incidents” (Journal of Marketing, 1990, pp. 80–81) found that 23.3% of the “memorable satisfactory encounters” involve difficulties attributable to failures in core service delivery. From a management perspective, this finding is striking. It suggests that even service delivery system failures can be remembered as highly satisfactory encounters if they are handled properly.',
      },
      {
        kind: 'paragraph',
        text: 'They give the following example: a husband and wife had a reservation for a hotel room. They arrived at the hotel, it was completely filled through no fault of the hotel — people just hadn’t checked out as planned. Unfortunately, the front desk staff wasn’t able to find the couple another room in the city, so they failed to keep their word. But they did honour it: they took a small dining room in the hotel, put in some cots and pillows and bedding and made a bedroom out of it. In the end, the family rated this as one of their outstanding service experiences. Honouring one’s word is truly an amazing phenomenon, and my colleagues and I are eager for people to implement it in their lives and in their organizations. As with the Law of Gravity, the end result is guaranteed.',
      },
    ],
  },
  {
    id: 'ch5',
    number: 5,
    title: '“One’s Word” Defined (1–6) & Integrity of an Organization',
    subtitle: 'The six distinct forms of a person’s word and what makes an organization whole and complete',
    pageRef: 'Page 4',
    audioUrl: '/audio/integrity-ch05.m4a?v=2',
    durationSec: 154,
    blocks: [
      {
        kind: 'callout',
        heading: '“One’s Word”, Defined — A person’s word consists of each of the following:',
        items: [
          {
            title: '1. What you said',
            body: 'Whatever you have said you will do or will not do, and in the case of do, doing it on time.',
          },
          {
            title: '2. What you know',
            body: 'Whatever you know to do or know not to do, and in the case of do, doing it as you know it is meant to be done and doing it on time, unless you have explicitly said to the contrary.',
          },
          {
            title: '3. What is expected',
            body: 'Whatever you are expected to do or not do (even when not explicitly expressed), and in the case of do, doing it on time, unless you have explicitly said to the contrary.',
          },
          {
            title: '4. What you say is so',
            body: 'Whenever you have given your word to others as to the existence of some thing or some state of the world, your word includes being willing to be held accountable that the others would find your evidence for what you have asserted also makes what you have asserted valid for themselves.',
          },
          {
            title: '5. What you say you stand for',
            body: 'What you stand for, whether expressed in the form of a declaration made to one or more people, or even to yourself, as well as what you hold yourself out to others as standing for (formally declared or not), is a part of your word.',
          },
          {
            title: '6. Social, Ethical & Legal Standards',
            body: 'The social moral standards, the group ethical standards and the governmental legal standards of right and wrong, good and bad behaviour in the society, groups and state in which one enjoys the benefits of membership are also part of one’s word unless (a) one has explicitly and publicly expressed an intention to not keep one or more of these standards, and (b) one is willing to bear the costs of refusing to conform to these standards.',
          },
        ],
      },
      {
        kind: 'callout',
        heading: 'Integrity of an Organization, Defined',
        items: [
          {
            title: '1. Whole and complete with respect to its word',
            body: 'This includes that nothing is hidden, no deception, no untruths, no violation of contracts or property rights, etc.',
          },
          {
            title: '2. Honours its word internally and externally',
            body: 'Internally, between members of the organization; and externally, between the organization and those it deals with — including what is said by or on behalf of the organization to its members as well as outsiders.',
          },
        ],
      },
    ],
  },
  {
    id: 'ch6',
    number: 6,
    title: 'The Veil of Invisibility (Factors 1–4)',
    subtitle: 'Why people fail to see the real costs of out-of-integrity behaviour',
    pageRef: 'Page 5',
    audioUrl: '/audio/integrity-ch06.m4a?v=2',
    durationSec: 205,
    blocks: [
      {
        kind: 'callout',
        heading: 'The Eleven Factors of the “Veil of Invisibility” (Part 1: Factors 1–4)',
        items: [
          {
            title: '1. Not seeing that who you are as a person is your word',
            body: 'That is, thinking that who you are as a person is anything other than your word. For example, thinking that who you are is your body, or what is going on with you internally (your mental/emotional state, your thoughts/thought processes and your bodily sensations), or anything else you identify with such as your title or position in life, or your possessions, leaves you unable to see that when your word is less than whole and complete you are diminished as a person. A person is constituted in language. As such, when a person’s word is less than whole and complete they are diminished as a person.',
          },
          {
            title: '2. Living as if my Word is only What I Said (Word 1) and What I Assert Is True (Word 4)',
            body: 'Even if we are clear that in the matter of integrity our word exists in six distinct ways, most of us actually function as if our word consists only of what I said or what I assert is true. This guarantees that we cannot be men or women of integrity. For us, Words 2 (What You Know), 3 (What Is Expected), 5 (What You Stand For), and 6 (Moral, Ethical and Legal Standards) are invisible as our word. In our lives, all the instances of our Words 2, 3, 5 and 6 simply do not show up (occur) for us as our having given our word.',
          },
          {
            title: '3. “Integrity is a virtue”',
            body: 'For most people and organizations, integrity exists as a virtue rather than as a necessary condition for performance. When held as a virtue rather than as a factor of production, integrity is easily sacrificed when it appears that a person or organization must do so to succeed. For many people, virtue is valued only to the degree that it engenders the admiration of others, and as such it is easily sacrificed especially when it would not be noticed or can be rationalized. Sacrificing integrity as a virtue seems no different than sacrificing courteousness, or new sinks in the men’s room.',
          },
          {
            title: '4. Self Deception about being out-of-integrity',
            body: 'People are mostly unaware that they have not kept their word. All they see is the "reason", rationalization or excuse for not keeping their word. In fact, people systematically deceive (lie to) themselves about who they have been and what they have done. As Chris Argyris concludes: “Put simply, people consistently act inconsistently, unaware of the contradiction between their espoused theory and their theory-in-use, between the way they think they are acting and the way they really act.” And if you think this is not you, you are fooling yourself about fooling yourself. Because people cannot see their out-of-integrity behavior, it is impossible for them to see the cause of the unworkability in their lives and organizations — the direct result of their own attempts to violate the Law of Integrity.',
          },
        ],
      },
    ],
  },
  {
    id: 'ch7',
    number: 7,
    title: 'The Veil of Invisibility (Factors 5–11)',
    subtitle: 'Mountain with no top, cost-benefit errors, and keeping your word present when it counts',
    pageRef: 'Page 6',
    audioUrl: '/audio/integrity-ch07.m4a?v=2',
    durationSec: 304,
    blocks: [
      {
        kind: 'callout',
        heading: 'The Eleven Factors of the “Veil of Invisibility” (Part 2: Factors 5–11)',
        items: [
          {
            title: '5. Integrity is keeping one’s Word',
            body: 'The belief that integrity is keeping one’s word — period — leaves no way to maintain integrity when this is not possible, or when it is inappropriate, or when one simply chooses not to keep one’s word. This leads to concealing not keeping one’s word, which adds to the veil of invisibility about the impact of violations of the Law of Integrity.',
          },
          {
            title: '6. Fear of acknowledging you are not going to keep your Word',
            body: 'When maintaining your integrity (i.e., acknowledging that you are not going to keep your word and cleaning up the mess that results) appears to you as a threat to be avoided (like it was when you were a child) rather than simply a challenge to be dealt with, you will find it difficult to maintain your integrity. When not keeping their word, most people choose the apparent short-term gain of hiding that they will not keep their word. Thus out of fear we are blinded to (and therefore mistakenly forfeit) the power and respect that accrues from acknowledging that one will not keep one’s word or that one has not kept one’s word.',
          },
          {
            title: '7. Integrity is not seen as a factor of production',
            body: 'This leads people to make up false causes and unfounded rationalizations as the source(s) of failure, which in turn conceals the violations of the Law of Integrity as the source of the reduction of the opportunity for performance that results in failure.',
          },
          {
            title: '8. Not doing a cost/benefit analysis on giving one’s word',
            body: 'When giving their word, most people do not consider fully what it will take to keep that word. In effect, when giving their word, most people are merely sincere (well-meaning) or placating someone, and don’t even think about what it will take to keep their word. Simply put, this failure to do a cost/benefit analysis on giving one’s word is irresponsible. People generally do not see the giving of their word as: “I am going to make this happen,” but if you are not doing this you will be out-of-integrity. Generally people give their word intending to keep it. That is, they are merely sincere. If anything makes it difficult to deliver, then they provide reasons instead of results.',
          },
          {
            title: '9. Doing a cost/benefit analysis on honoring one’s word',
            body: 'People almost universally apply cost/benefit analysis to honoring their word. Treating integrity as a matter of cost/benefit analysis guarantees you will not be a trustworthy person, or with a small exception, a person of integrity. If I apply cost/benefit analysis to honoring my word, I am either out of integrity to start with because I have not stated the cost/benefit contingency that is in fact part of my word (I lied), or to have integrity when I give my word, I must say: “I will honor my word when it comes time for me to honor my word if the costs of doing so are less than the benefits.” Such a statement, while leaving me with integrity, will not engender trust. In fact it says that my word is meaningless.',
          },
          {
            title: '10. Integrity is a Mountain with No Top',
            body: 'People systematically believe that they are in integrity, or if by chance they are at the moment aware of being out of integrity, they believe that they will soon get back into integrity. In fact integrity is a mountain with no top. However, the combination of (1) generally not seeing our own out-of-integrity behavior, (2) believing that we are persons of integrity, and (3) even when we get a glimpse of our own out-of-integrity behavior, assuaging ourselves with the notion that we will soon restore ourselves to being a person of integrity keeps us from seeing that in fact integrity is a mountain with no top. To be a person of integrity requires that we recognize this and “learn to enjoy climbing”.',
          },
          {
            title: '11. Not having your word in existence when it comes time to keep your word',
            body: 'People say “Talk is cheap” because most people do not honor their word when it comes time to keep their word. A major source of people not honoring their word is that when it comes time for them to do so, their word does not exist for them in a way that gives them a reliable opportunity to honor their word. Most people have never given any thought to keeping their word in existence so that when it comes time for them to keep their word there is a reliable opportunity for them to honor their word. In order to honor your word, you will need an extraordinarily powerful answer to the question, “Where Is My Word When It Comes Time For Me To Keep My Word?” If you don’t have a way for your word to be powerfully present for you in the moment or moments that it is time for you to take action to honor your word, then you can forget about being a person of integrity, much less a leader.',
          },
        ],
      },
    ],
  },
];
