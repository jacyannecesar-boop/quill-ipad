/* craft.js — the Craft guides: what to ask, remember and try for each kind of scene.
 *
 * Data only. renderer/craft.js draws it on the Craft page and in the Reference panel.
 * Advice is in Quill's own words. A `source` names the article or book it was taken from, and
 * each of those was read before it was credited; a reminder without one is common craft advice.
 * PASSAGES are public domain, copied from Project Gutenberg. `_underscores_` mark italics. Each
 * note's `at` is a phrase from the passage. test/craft.test.js checks all of this.
 *
 * Loaded as a plain script in the renderer (window.QuillCraft), and required by main.js and tests.
 */
;(function (root, factory) {
  const api = factory()
  if (typeof module !== 'undefined' && module.exports) module.exports = api
  else root.QuillCraft = api
})(typeof self !== 'undefined' ? self : globalThis, function () {
  const SOURCES = {
    leguin:    { author: 'Ursula K. Le Guin', title: 'Steering the Craft', book: true },
    darwin:    { author: 'Emma Darwin', title: 'Psychic Distance: What It Is and How To Use It' },
    eppig:     { author: 'Rita Chang-Eppig', title: 'How to Write a Fight Scene' },
    bens:      { author: 'Jeff Bens', title: 'How to Write a Good Fight Scene' },
    hoch:      { author: 'Carla Hoch', title: '12 Things to Consider When Writing Fight Scenes' },
    mountford: { author: 'Peter Mountford', title: 'Writing Big Feelings (Minus the Maudlin)' },
    hunter:    { author: 'Denise Hunter', title: '7 Tips to Ratchet Up the Tension in Your Low-Spice Romance' },
    crane:     { author: 'M.M. Crane', title: '4 Questions To Ask When Writing Romantic Scenes' },
    lithubsex: { author: 'Lit Hub', title: 'How to Write a Good Sex Scene' },
    miller:    { author: 'Beth Miller', title: '8 Dos and Don’ts of How to Write Sex Scenes That Work' },
    harrington:{ author: 'R. K. Harrington', title: 'Heart-Racing Scenes: What Do Suspense and Sex Scenes Have in Common?' },
    calvin:    { author: 'Kris Calvin', title: 'Planting Clues: Red Herrings That Fool but Don’t Frustrate Your Readers' },
    craven:    { author: 'Jen Craven', title: 'How to Plant Clues Without Giving Away the Ending' },
    martin:    { author: 'Tiffany Yates Martin', title: 'The Big Reveal' },
    smith:     { author: 'Carrie Smith', title: '6 Tips for Writing a Great Police Procedural' },
    berry:     { author: 'Connie Berry', title: 'Dark Secrets and Dastardly Lies: Ramping Up a Killer Plot' },
    patrick:   { author: 'Jonelle Patrick', title: 'Beyond the Five Senses: Six Powerful Tricks to Enhance a Sense of Place' },
    corbett:   { author: 'David Corbett', title: 'How to Craft Characters Scene by Scene' },
    richard:   { author: 'Moriah Richard', title: 'Writing Mistakes Writers Make: Oversimplified Characters' },
    wells:     { author: 'Christine Wells', title: '8 Tools for Pacing Your Novel' },
    markert:   { author: 'Tom Markert', title: 'Boardroom to Bomb Threat: Thriller Pacing Like a Pro' },
    rosenfeld: { author: 'Jordan E. Rosenfeld', title: '10 Tips on Writing Strong Scenes for a Novel or Story' },
    appel:     { author: 'Jacob M. Appel', title: '10 Ways to Start Your Story Better' },
    darwinfree: { author: 'Emma Darwin', title: 'Free Indirect Style: How It Works and Why You Need It' },
    richarddump: { author: 'Moriah Richard', title: 'Writing Mistakes Writers Make: Info Dumping' },
    richardworld: { author: 'Moriah Richard', title: '3 Do’s and Don’ts of World-Building for Writers' },
    athans:    { author: 'Philip Athans', title: 'Science Fiction Writing Tips: How to Make a Vampire Not Suck' },
    wilson:    { author: 'Sariah Wilson', title: 'Flying Sparks: 5 Tips for Writing “Clean Romance”' },
    mcelroy:   { author: 'Ciera Horton McElroy', title: '4 Ways To Add Spice but Not Smut in Fiction' },
    rose:      { author: 'Karen Rose', title: 'How to Build Romantic Tension in a Romantic Thriller Scene' },
    cravensecrets: { author: 'Jen Craven', title: '10 Secrets for Using Secrets in Your Fiction' },
    arya:      { author: 'Monica Arya', title: '8 Tips for Revealing Secrets in a Thriller Novel' },
    simmonds:  { author: 'Natali Simmonds', title: 'How to Write Intimate Scenes Without the Cringe' },
    morrissey: { author: 'Bridget Morrissey', title: '3 Tips for Writing an Effective Love Scene' },
    child:     { author: 'Lee Child', title: 'A Simple Way to Create Suspense' },
    bordwell:  { author: 'David Bordwell', title: 'Hitchcock, Lessing, and the bomb under the table' },
    james:     { author: 'Steven James', title: 'Rewriting the 7 Rules of Dialogue' },
    frese:     { author: 'Heather Frese', title: '5 Tips for Writing About Grief' },
  }

  const PASSAGES = {
    'darcy-eyes': {
      author: 'Jane Austen', work: 'Pride and Prejudice', where: 'Chapter 6, 1813',
      text: 'But no sooner had he made it clear to himself and his friends that she had hardly a good feature in her face, than he began to find it was rendered uncommonly intelligent by the beautiful expression of her dark eyes. To this discovery succeeded some others equally mortifying. Though he had detected with a critical eye more than one failure of perfect symmetry in her form, he was forced to acknowledge her figure to be light and pleasing; and in spite of his asserting that her manners were not those of the fashionable world, he was caught by their easy playfulness. Of this she was perfectly unaware: to her he was only the man who made himself agreeable nowhere, and who had not thought her handsome enough to dance with.',
      notes: [
        { at: 'hardly a good feature in her face', note: 'He’s just finished deciding against her. The joke is how quickly it falls apart.' },
        { at: 'rendered uncommonly intelligent by the beautiful expression of her dark eyes', note: 'One feature, and what he reads in it. Attraction here is a change of mind.' },
        { at: 'equally mortifying', note: 'He doesn’t enjoy this. Being drawn to someone against your will is funny, and it’s tense.' },
        { at: 'Of this she was perfectly unaware', note: 'The reader knows and she doesn’t. That gap can feed a hundred pages.' },
      ],
    },
    'thornton-bracelet': {
      author: 'Elizabeth Gaskell', work: 'North and South', where: 'Chapter 10, 1855',
      text: 'She looked as if she was not attending to the conversation, but solely busy with the tea-cups, among which her round ivory hands moved with pretty, noiseless, daintiness. She had a bracelet on one taper arm, which would fall down over her round wrist. Mr. Thornton watched the replacing of this troublesome ornament with far more attention than he listened to her father. It seemed as if it fascinated him to see her push it up impatiently until it tightened her soft flesh; and then to mark the loosening—the fall. He could almost have exclaimed—“There it goes again!”',
      notes: [
        { at: 'solely busy with the tea-cups', note: 'She isn’t doing anything to attract him. She’s making tea.' },
        { at: 'would fall down over her round wrist', note: 'One small thing that keeps moving. His eye goes to it, and so does ours.' },
        { at: 'with far more attention than he listened to her father', note: 'Someone is talking to him, and he’s lost the thread. We can measure how far gone he is.' },
        { at: '“There it goes again!”', note: 'He nearly says it aloud. A stern man is delighted by a bracelet, and that tells us everything.' },
      ],
    },
    'tess-confession': {
      author: 'Thomas Hardy', work: 'Tess of the d’Urbervilles', where: 'Chapter 34, 1891',
      text: '“It cannot—O no, it cannot!” She jumped up joyfully at the hope. “No, it cannot be more serious, certainly,” she cried, “because ’tis just the same! I will tell you now.”\n\nShe sat down again.\n\nTheir hands were still joined. The ashes under the grate were lit by the fire vertically, like a torrid waste. Imagination might have beheld a Last Day luridness in this red-coaled glow, which fell on his face and hand, and on hers, peering into the loose hair about her brow, and firing the delicate skin underneath. A large shadow of her shape rose upon the wall and ceiling. She bent forward, at which each diamond on her neck gave a sinister wink like a toad’s; and pressing her forehead against his temple she entered on her story of her acquaintance with Alec d’Urberville and its results, murmuring the words without flinching, and with her eyelids drooping down.',
      notes: [
        { at: 'She jumped up joyfully at the hope', note: 'He has just confessed the same thing, so she thinks she’s safe. Hope makes the telling worse to watch.' },
        { at: 'Their hands were still joined.', note: 'We’re made to notice it now, because we’re waiting to see who lets go.' },
        { at: 'each diamond on her neck gave a sinister wink', note: 'The room knows before she does. The dread is in the light and the jewels.' },
        { at: 'entered on her story', note: 'We don’t hear a word of it. The reader already knows, so Hardy saves the room for what comes after.' },
      ],
    },
    'lanyon-jekyll': {
      author: 'Robert Louis Stevenson', work: 'Strange Case of Dr Jekyll and Mr Hyde', where: 'Chapter 9, 1886',
      text: '“O God!” I screamed, and “O God!” again and again; for there before my eyes—pale and shaken, and half fainting, and groping before him with his hands, like a man restored from death—there stood Henry Jekyll!\n\nWhat he told me in the next hour, I cannot bring my mind to set on paper. I saw what I saw, I heard what I heard, and my soul sickened at it; and yet now when that sight has faded from my eyes, I ask myself if I believe it, and I cannot answer.',
      notes: [
        { at: '“O God!” I screamed, and “O God!” again and again', note: 'The reaction comes first. We hear the scream before we’re told what he saw.' },
        { at: 'groping before him with his hands', note: 'The secret is out, and the man who kept it looks weak. It has cost him too.' },
        { at: 'there stood Henry Jekyll!', note: 'The fact itself, in four words, at the very end of the sentence.' },
        { at: 'I cannot bring my mind to set on paper', note: 'Then he refuses to repeat the explanation. What we get instead is what it did to him.' },
      ],
    },
    'mina-hinder': {
      author: 'Bram Stoker', work: 'Dracula', where: 'Chapter 21, 1897',
      text: 'With a mocking smile, he placed one hand upon my shoulder and, holding me tight, bared my throat with the other, saying as he did so, ‘First, a little refreshment to reward my exertions. You may as well be quiet; it is not the first time, or the second, that your veins have appeased my thirst!’ I was bewildered, and, strangely enough, I did not want to hinder him. I suppose it is a part of the horrible curse that such is, when his touch is on his victim. And oh, my God, my God, pity me! He placed his reeking lips upon my throat!” Her husband groaned again. She clasped his hand harder, and looked at him pityingly, as if he were the injured one, and went on:--\n\n“I felt my strength fading away, and I was in a half swoon.',
      notes: [
        { at: 'You may as well be quiet', note: 'He talks as if it’s routine. His ease is worse than a threat.' },
        { at: 'strangely enough, I did not want to hinder him', note: 'The most frightening line in the scene. She isn’t held down. Her wanting has been changed.' },
        { at: 'I suppose it is a part of the horrible curse', note: 'She works out the rule afterwards, in her own words. The reader learns it from her shame.' },
        { at: 'And oh, my God, my God, pity me!', note: 'The self that was missing in the moment comes back while she tells it.' },
      ],
    },
    'carmilla-lullaby': {
      author: 'Sheridan Le Fanu', work: 'Carmilla', where: 'Chapter 4, 1872',
      text: 'From these foolish embraces, which were not of very frequent occurrence, I must allow, I used to wish to extricate myself; but my energies seemed to fail me. Her murmured words sounded like a lullaby in my ear, and soothed my resistance into a trance, from which I only seemed to recover myself when she withdrew her arms.\n\nIn these mysterious moods I did not like her. I experienced a strange tumultuous excitement that was pleasurable, ever and anon, mingled with a vague sense of fear and disgust. I had no distinct thoughts about her while such scenes lasted, but I was conscious of a love growing into adoration, and also of abhorrence. This I know is paradox, but I can make no other attempt to explain the feeling.',
      notes: [
        { at: 'I used to wish to extricate myself', note: 'Her own will comes first, so we can feel it slip.' },
        { at: 'my energies seemed to fail me', note: 'No force at all. Her strength simply isn’t there when she reaches for it.' },
        { at: 'soothed my resistance into a trance', note: '“Soothed” is a kind word doing something terrible.' },
        { at: 'a love growing into adoration, and also of abhorrence', note: 'Two opposite feelings, neither cancelled. She doesn’t know which one is hers.' },
      ],
    },
    'buck-newspapers': {
      author: 'Jack London', work: 'The Call of the Wild', where: 'Chapter 1, 1903',
      text: 'Buck did not read the newspapers, or he would have known that trouble was brewing, not alone for himself, but for every tide-water dog, strong of muscle and with warm, long hair, from Puget Sound to San Diego. Because men, groping in the Arctic darkness, had found a yellow metal, and because steamship and transportation companies were booming the find, thousands of men were rushing into the Northland. These men wanted dogs, and the dogs they wanted were heavy dogs, with strong muscles by which to toil, and furry coats to protect them from the frost.',
      notes: [
        { at: 'Buck did not read the newspapers', note: 'A small, odd fact. Two sentences later we understand that Buck is a dog.' },
        { at: 'or he would have known that trouble was brewing', note: 'The reader knows something the hero doesn’t, from the first line.' },
        { at: 'These men wanted dogs', note: 'The wide world narrows to one plain want, and it points straight at Buck.' },
      ],
    },
    'gigantic-hound': {
      author: 'Arthur Conan Doyle', work: 'The Hound of the Baskervilles', where: 'Chapter 2, 1902',
      text: 'But one false statement was made by Barrymore at the inquest. He said that there were no traces upon the ground round the body. He did not observe any. But I did—some little distance off, but fresh and clear.”\n\n“Footprints?”\n\n“Footprints.”\n\n“A man’s or a woman’s?”\n\nDr. Mortimer looked strangely at us for an instant, and his voice sank almost to a whisper as he answered.\n\n“Mr. Holmes, they were the footprints of a gigantic hound!”',
      notes: [
        { at: 'He did not observe any. But I did', note: 'He tells us there’s something to know, and then holds on to it.' },
        { at: '“A man’s or a woman’s?”', note: 'A sensible question, and the wrong one. It sets up the answer.' },
        { at: 'his voice sank almost to a whisper', note: 'One last delay, just before the line we’re waiting for.' },
        { at: 'they were the footprints of a gigantic hound!', note: 'The last word of the chapter is the surprise. Nothing comes after it to soften it.' },
      ],
    },
    'emma-miserable': {
      author: 'Jane Austen', work: 'Emma', where: 'Chapter 16, 1815',
      text: 'The hair was curled, and the maid sent away, and Emma sat down to think and be miserable.—It was a wretched business indeed!—Such an overthrow of every thing she had been wishing for!—Such a development of every thing most unwelcome!—Such a blow for Harriet!—that was the worst of all. Every part of it brought pain and humiliation, of some sort or other; but, compared with the evil to Harriet, all was light; and she would gladly have submitted to feel yet more mistaken—more in error—more disgraced by mis-judgment, than she actually was, could the effects of her blunders have been confined to herself.\n\n“If I had not persuaded Harriet into liking the man, I could have borne any thing. He might have doubled his presumption to me—but poor Harriet!”',
      notes: [
        { at: 'and Emma sat down to think and be miserable', note: 'The narrator is smiling a little. We’re close to Emma, but not yet inside her head.' },
        { at: 'It was a wretched business indeed!', note: 'Now we’re inside. The exclamation is Emma’s, with no “she thought”.' },
        { at: 'Such a blow for Harriet!', note: 'Broken pieces, one after another, the way someone goes over a bad evening.' },
        { at: 'she would gladly have submitted to feel yet more mistaken', note: 'Austen steps back out for a longer, calmer sentence. She moves in and out as she needs to.' },
      ],
    },
    'wallpaper-john': {
      author: 'Charlotte Perkins Gilman', work: 'The Yellow Wallpaper', where: '1892',
      text: 'John laughs at me, of course, but one expects that in marriage.\n\nJohn is practical in the extreme. He has no patience with faith, an intense horror of superstition, and he scoffs openly at any talk of things not to be felt and seen and put down in figures.\n\nJohn is a physician, and perhaps—(I would not say it to a living soul, of course, but this is dead paper and a great relief to my mind)—perhaps that is one reason I do not get well faster.\n\nYou see, he does not believe I am sick!\n\nAnd what can one do?',
      notes: [
        { at: 'but one expects that in marriage', note: 'She thinks she’s being reasonable. We hear more than she means to say.' },
        { at: 'I would not say it to a living soul', note: 'A secret, told only to us. It puts us on her side at once.' },
        { at: 'he does not believe I am sick!', note: 'Her real feeling breaks through the polite voice, and gets its own line.' },
        { at: 'And what can one do?', note: '“One” again, instead of “I”. The way she hides is part of her voice.' },
      ],
    },
    'first-laugh': {
      author: 'J. M. Barrie', work: 'Peter Pan', where: 'Chapter 3, 1911',
      text: '“You see, Wendy, when the first baby laughed for the first time, its laugh broke into a thousand pieces, and they all went skipping about, and that was the beginning of fairies.”\n\nTedious talk this, but being a stay-at-home she liked it.\n\n“And so,” he went on good-naturedly, “there ought to be one fairy for every boy and girl.”\n\n“Ought to be? Isn’t there?”\n\n“No. You see children know such a lot now, they soon don’t believe in fairies, and every time a child says, ‘I don’t believe in fairies,’ there is a fairy somewhere that falls down dead.”',
      notes: [
        { at: 'when the first baby laughed for the first time', note: 'A whole origin story in one sentence, told to someone who wants to hear it.' },
        { at: 'Tedious talk this', note: 'The listener likes it and the teller is bored. That keeps an explanation alive.' },
        { at: '“Ought to be? Isn’t there?”', note: 'She catches one word and asks. The question leads us to the rule that matters.' },
        { at: 'there is a fairy somewhere that falls down dead', note: 'The rule arrives with its price. It will matter later in the book.' },
      ],
    },
    'morlock-doubts': {
      author: 'H. G. Wells', work: 'The Time Machine', where: 'Chapter 8, 1895',
      text: 'Why had the Morlocks taken my Time Machine? For I felt sure it was they who had taken it. Why, too, if the Eloi were masters, could they not restore the machine to me? And why were they so terribly afraid of the dark? I proceeded, as I have said, to question Weena about this Underworld, but here again I was disappointed. At first she would not understand my questions, and presently she refused to answer them. She shivered as though the topic was unendurable. And when I pressed her, perhaps a little harshly, she burst into tears. They were the only tears, except my own, I ever saw in that Golden Age.',
      notes: [
        { at: 'Why had the Morlocks taken my Time Machine?', note: 'He wants to understand the world because he needs something from it.' },
        { at: 'if the Eloi were masters, could they not restore the machine', note: 'He tests his own theory and finds the hole. We work it out beside him.' },
        { at: 'She shivered as though the topic was unendurable', note: 'She won’t explain. Her fear tells us more than an answer would.' },
        { at: 'she burst into tears', note: 'The explanation ends in a feeling, and not in a fact.' },
      ],
    },
    'bleak-fog': {
      author: 'Charles Dickens', work: 'Bleak House', where: 'Chapter 1, 1853',
      text: 'Fog everywhere. Fog up the river, where it flows among green aits and meadows; fog down the river, where it rolls defiled among the tiers of shipping and the waterside pollutions of a great (and dirty) city. Fog on the Essex marshes, fog on the Kentish heights. Fog creeping into the cabooses of collier-brigs; fog lying out on the yards and hovering in the rigging of great ships; fog drooping on the gunwales of barges and small boats. Fog in the eyes and throats of ancient Greenwich pensioners, wheezing by the firesides of their wards; fog in the stem and bowl of the afternoon pipe of the wrathful skipper, down in his close cabin; fog cruelly pinching the toes and fingers of his shivering little ’prentice boy on deck. Chance people on the bridges peeping over the parapets into a nether sky of fog, with fog all round them, as if they were up in a balloon and hanging in the misty clouds.',
      notes: [
        { at: 'Fog everywhere.', note: 'Two words, no verb. The place announces itself before any person arrives.' },
        { at: 'flows among green aits and meadows', note: 'He starts wide, with the whole river, and then moves in.' },
        { at: 'cruelly pinching the toes and fingers', note: 'By now the fog is doing something to someone. Weather becomes setting when it touches a body.' },
        { at: 'as if they were up in a balloon', note: 'One comparison, saved for the end, after a whole paragraph of plain things.' },
      ],
    },
    'antonia-land': {
      author: 'Willa Cather', work: 'My Ántonia', where: 'Book 1, Chapter 1, 1918',
      text: 'There seemed to be nothing to see; no fences, no creeks or trees, no hills or fields. If there was a road, I could not make it out in the faint starlight. There was nothing but land: not a country at all, but the material out of which countries are made. No, there was nothing but land—slightly undulating, I knew, because often our wheels ground against the brake as we went down into a hollow and lurched up again on the other side. I had the feeling that the world was left behind, that we had got over the edge of it, and were outside man’s jurisdiction.',
      notes: [
        { at: 'no fences, no creeks or trees, no hills or fields', note: 'She describes a place by what isn’t there. The list is what Jim was expecting to see.' },
        { at: 'not a country at all, but the material out of which countries are made', note: 'One big idea, in plain words, after all those small nouns.' },
        { at: 'our wheels ground against the brake', note: 'He can’t see the hills, so he feels them through the wagon.' },
        { at: 'outside man’s jurisdiction', note: 'The land has turned into a feeling. We know how small he is without being told.' },
      ],
    },
    'havisham': {
      author: 'Charles Dickens', work: 'Great Expectations', where: 'Chapter 8, 1861',
      text: 'She was dressed in rich materials,—satins, and lace, and silks,—all of white. Her shoes were white. And she had a long white veil dependent from her hair, and she had bridal flowers in her hair, but her hair was white. Some bright jewels sparkled on her neck and on her hands, and some other jewels lay sparkling on the table. Dresses, less splendid than the dress she wore, and half-packed trunks, were scattered about. She had not quite finished dressing, for she had but one shoe on,—the other was on the table near her hand,—her veil was but half arranged, her watch and chain were not put on, and some lace for her bosom lay with those trinkets, and with her handkerchief, and gloves, and some flowers, and a Prayer-Book all confusedly heaped about the looking-glass.',
      notes: [
        { at: 'but her hair was white', note: 'White three times, and then a fourth that doesn’t belong. The last one makes us look again.' },
        { at: 'she had but one shoe on', note: 'The detail everybody remembers. It’s odd, exact, and it asks a question.' },
        { at: 'her veil was but half arranged', note: 'She stopped partway through getting dressed. Her history is in the room, and nobody has explained it.' },
      ],
    },
    'bennet-verdict': {
      author: 'Jane Austen', work: 'Pride and Prejudice', where: 'Chapter 1, 1813',
      text: 'Mr. Bennet was so odd a mixture of quick parts, sarcastic humour, reserve, and caprice, that the experience of three-and-twenty years had been insufficient to make his wife understand his character. _Her_ mind was less difficult to develope. She was a woman of mean understanding, little information, and uncertain temper. When she was discontented, she fancied herself nervous. The business of her life was to get her daughters married: its solace was visiting and news.',
      notes: [
        { at: 'so odd a mixture of quick parts, sarcastic humour, reserve, and caprice', note: 'This is telling, and it works. We’ve just heard them argue, so it confirms what we suspected.' },
        { at: 'three-and-twenty years', note: 'A whole marriage in one number.' },
        { at: 'she fancied herself nervous', note: 'A habit, with the narrator’s opinion tucked inside “fancied”.' },
        { at: 'The business of her life was to get her daughters married', note: 'What she wants, in one line. The plot follows from it.' },
      ],
    },
    'pip-graves': {
      author: 'Charles Dickens', work: 'Great Expectations', where: 'Chapter 1, 1861',
      text: 'At such a time I found out for certain that this bleak place overgrown with nettles was the churchyard; and that Philip Pirrip, late of this parish, and also Georgiana wife of the above, were dead and buried; and that Alexander, Bartholomew, Abraham, Tobias, and Roger, infant children of the aforesaid, were also dead and buried; and that the dark flat wilderness beyond the churchyard, intersected with dikes and mounds and gates, with scattered cattle feeding on it, was the marshes; and that the low leaden line beyond was the river; and that the distant savage lair from which the wind was rushing was the sea; and that the small bundle of shivers growing afraid of it all and beginning to cry, was Pip.\n\n“Hold your noise!” cried a terrible voice, as a man started up from among the graves at the side of the church porch. “Keep still, you little devil, or I’ll cut your throat!”',
      notes: [
        { at: 'and that Alexander, Bartholomew, Abraham, Tobias, and Roger', note: 'One long sentence, adding clause after clause. We settle into its rhythm.' },
        { at: 'the small bundle of shivers growing afraid of it all', note: 'The view has come in from the sea to one child. The sentence ends as close as it can get.' },
        { at: '“Hold your noise!”', note: 'Three words cut across the long sentence. The shock comes from the change of speed.' },
      ],
    },
    'reader-married': {
      author: 'Charlotte Brontë', work: 'Jane Eyre', where: 'Chapter 38, 1847',
      text: 'Reader, I married him. A quiet wedding we had: he and I, the parson and clerk, were alone present. When we got back from church, I went into the kitchen of the manor-house, where Mary was cooking the dinner and John cleaning the knives, and I said—\n\n“Mary, I have been married to Mr. Rochester this morning.” The housekeeper and her husband were both of that decent phlegmatic order of people, to whom one may at any time safely communicate a remarkable piece of news without incurring the danger of having one’s ears pierced by some shrill ejaculation, and subsequently stunned by a torrent of wordy wonderment.',
      notes: [
        { at: 'Reader, I married him.', note: 'The event we’ve waited the whole book for, in four words.' },
        { at: 'A quiet wedding we had', note: 'The wedding itself gets one sentence. She skips what we can imagine.' },
        { at: 'Mary was cooking the dinner and John cleaning the knives', note: 'Then she slows right down, for a kitchen. Slow for the moment that has some life in it.' },
      ],
    },
    'moonstone-smear': {
      author: 'Wilkie Collins', work: 'The Moonstone', where: 'First Period, Chapter 11, 1868',
      text: '“Now, then, you women, go downstairs again, every one of you. I won’t have you here. Look!” says Mr. Superintendent, suddenly pointing to a little smear of the decorative painting on Miss Rachel’s door, at the outer edge, just under the lock. “Look what mischief the petticoats of some of you have done already. Clear out! clear out!” Rosanna Spearman, who was nearest to him, and nearest to the little smear on the door, set the example of obedience, and slipped off instantly to her work. The rest followed her out.',
      notes: [
        { at: 'suddenly pointing to a little smear', note: 'The clue is shown to everyone in the room, and to us. Nothing is held back.' },
        { at: 'Look what mischief the petticoats of some of you have done already', note: 'It arrives with a wrong explanation attached. We take the explanation and stop looking at the smear.' },
        { at: 'nearest to him, and nearest to the little smear on the door', note: 'A second detail about the smear, tucked inside a sentence about who leaves first.' },
      ],
    },
    'holmes-steps': {
      author: 'Arthur Conan Doyle', work: 'A Scandal in Bohemia', where: 'The Adventures of Sherlock Holmes, 1892',
      text: '“Quite so,” he answered, lighting a cigarette, and throwing himself down into an armchair. “You see, but you do not observe. The distinction is clear. For example, you have frequently seen the steps which lead up from the hall to this room.”\n\n“Frequently.”\n\n“How often?”\n\n“Well, some hundreds of times.”\n\n“Then how many are there?”\n\n“How many? I don’t know.”\n\n“Quite so! You have not observed. And yet you have seen. That is just my point. Now, I know that there are seventeen steps, because I have both seen and observed.”',
      notes: [
        { at: 'You see, but you do not observe', note: 'The idea comes in seven words, and then he proves it on something ordinary.' },
        { at: 'How many? I don’t know.', note: 'We don’t know either. The detective gets ahead of us fairly, using something we could have noticed.' },
        { at: 'I know that there are seventeen steps', note: 'An exact number. One hard fact shows his skill better than a page of praise.' },
      ],
    },
    'awakening-lamp': {
      author: 'Kate Chopin', work: 'The Awakening', where: 'Chapter 36, 1899',
      text: 'She leaned over and kissed him—a soft, cool, delicate kiss, whose voluptuous sting penetrated his whole being—then she moved away from him. He followed, and took her in his arms, just holding her close to him. She put her hand up to his face and pressed his cheek against her own. The action was full of love and tenderness. He sought her lips again. Then he drew her down upon the sofa beside him and held her hand in both of his.',
      notes: [
        { at: 'then she moved away from him', note: 'She starts it, then steps back. The space she leaves is the invitation.' },
        { at: 'He followed', note: 'Two words, and now both of them have chosen this.' },
        { at: 'pressed his cheek against her own', note: 'The kiss is where it begins. The cheek is where it gets intimate.' },
      ],
    },
    'chatterley-touch': {
      author: 'D. H. Lawrence', work: 'Lady Chatterley’s Lover', where: 'Chapter 10, 1928',
      text: '“Eh! what it is to touch thee!” he said, as his finger caressed the delicate, warm, secret skin of her waist and hips. He put his face down and rubbed his cheek against her belly and against her thighs again and again. And again she wondered a little over the sort of rapture it was to him. She did not understand the beauty he found in her, through touch upon her living secret body, almost the ecstasy of beauty. For passion alone is awake to it. And when passion is dead, or absent, then the magnificent throb of beauty is incomprehensible and even a little despicable; warm, live beauty of contact, so much deeper than the beauty of wisdom. She felt the glide of his cheek on her thighs and belly and buttocks, and the close brushing of his moustache and his soft thick hair, and her knees began to quiver. Far down in her she felt a new stirring, a new nakedness emerging.',
      notes: [
        { at: 'Eh! what it is to touch thee!', note: 'He speaks in his own dialect, at the moment he is least guarded. Nobody else in the book could say this line.' },
        { at: 'She did not understand the beauty he found in her', note: 'Their bodies are close and their minds aren’t. The scene is about that gap.' },
        { at: 'the close brushing of his moustache and his soft thick hair', note: 'After all the big ideas, this is the detail you can feel.' },
      ],
    },
    'kidnapped-wait': {
      author: 'Robert Louis Stevenson', work: 'Kidnapped', where: 'Chapter 10, 1886',
      text: 'While the brush lasted, I had not the time to think if I was frighted; but now, when all was still again, my mind ran upon nothing else. The thought of the sharp swords and the cold steel was strong in me; and presently, when I began to hear stealthy steps and a brushing of men’s clothes against the round-house wall, and knew they were taking their places in the dark, I could have found it in my mind to cry out aloud.',
      notes: [
        { at: 'I had not the time to think if I was frighted', note: 'Fear is kept out of the fight and saved for the lull, where there is room to feel it.' },
        { at: 'a brushing of men’s clothes against the round-house wall', note: 'He can’t see them, so the threat arrives as one small, exact sound.' },
      ],
    },
    'kidnapped-skylight': {
      author: 'Robert Louis Stevenson', work: 'Kidnapped', where: 'Chapter 10, 1886',
      text: 'Then there came a single call on the sea-pipe, and that was the signal. A knot of them made one rush of it, cutlass in hand, against the door; and at the same moment, the glass of the skylight was dashed in a thousand pieces, and a man leaped through and landed on the floor. Before he got his feet, I had clapped a pistol to his back, and might have shot him, too; only at the touch of him (and him alive) my whole flesh misgave me, and I could no more pull the trigger than I could have flown.\n\nHe had dropped his cutlass as he jumped, and when he felt the pistol, whipped straight round and laid hold of me, roaring out an oath; and at that either my courage came again, or I grew so much afraid as came to the same thing; for I gave a shriek and shot him in the midst of the body.',
      notes: [
        { at: 'the glass of the skylight was dashed in a thousand pieces', note: 'Door, then skylight, then floor. You always know where the danger is coming from.' },
        { at: 'my whole flesh misgave me', note: 'The turn is inside David: he has the shot and can’t take it. That costs him the advantage.' },
        { at: 'whipped straight round and laid hold of me', note: 'Each move answers the one before. The pistol makes the man turn, and the grab makes David fire.' },
      ],
    },
    'red-badge': {
      author: 'Stephen Crane', work: 'The Red Badge of Courage', where: 'Chapter 19, 1895',
      text: 'In the mad scramble he was aware that the color sergeant flinched suddenly, as if struck by a bludgeon. He faltered, and then became motionless, save for his quivering knees. He made a spring and a clutch at the pole. At the same instant his friend grabbed it from the other side. They jerked at it, stout and furious, but the color sergeant was dead, and the corpse would not relinquish its trust. For a moment there was a grim encounter. The dead man, swinging with bended back, seemed to be obstinately tugging, in ludicrous and awful ways, for the possession of the flag.',
      notes: [
        { at: 'He faltered, and then became motionless', note: 'Out of a whole battle, the scene narrows to one man and one object.' },
        { at: 'They jerked at it, stout and furious', note: 'A plain goal, getting the flag, gives every movement a reason.' },
        { at: 'The dead man, swinging with bended back', note: 'The longest look goes to the strangest detail, and that is what you remember.' },
      ],
    },
    'turn-rooks': {
      author: 'Henry James', work: 'The Turn of the Screw', where: 'Chapter 3, 1898',
      text: 'It was as if, while I took in—what I did take in—all the rest of the scene had been stricken with death. I can hear again, as I write, the intense hush in which the sounds of evening dropped. The rooks stopped cawing in the golden sky, and the friendly hour lost, for the minute, all its voice. But there was no other change in nature, unless indeed it were a change that I saw with a stranger sharpness. The gold was still in the sky, the clearness in the air, and the man who looked at me over the battlements was as definite as a picture in a frame.',
      notes: [
        { at: 'The rooks stopped cawing in the golden sky', note: 'The feeling changes because a sound stops. No one has to say “eerie”.' },
        { at: 'The gold was still in the sky', note: 'The evening stays lovely, and the mismatch is what unsettles you.' },
      ],
    },
    'jane-window': {
      author: 'Charlotte Brontë', work: 'Jane Eyre', where: 'Chapter 1, 1847',
      text: 'There was no possibility of taking a walk that day. We had been wandering, indeed, in the leafless shrubbery an hour in the morning; but since dinner (Mrs. Reed, when there was no company, dined early) the cold winter wind had brought with it clouds so sombre, and a rain so penetrating, that further outdoor exercise was now out of the question.\n\nI was glad of it: I never liked long walks, especially on chilly afternoons: dreadful to me was the coming home in the raw twilight, with nipped fingers and toes, and a heart saddened by the chidings of Bessie, the nurse, and humbled by the consciousness of my physical inferiority to Eliza, John, and Georgiana Reed.',
      notes: [
        { at: 'clouds so sombre, and a rain so penetrating', note: 'The weather sets the register before we meet anyone.' },
        { at: 'I was glad of it', note: 'Then her reaction cuts against it. Mood is what the character makes of the weather.' },
        { at: 'nipped fingers and toes, and a heart saddened', note: 'Body and feeling share one list, so the cold stands for how she is treated.' },
      ],
    },
    'persuasion-child': {
      author: 'Jane Austen', work: 'Persuasion', where: 'Chapter 9, 1817',
      text: 'In another moment, however, she found herself in the state of being released from him; some one was taking him from her, though he had bent down her head so much, that his little sturdy hands were unfastened from around her neck, and he was resolutely borne away, before she knew that Captain Wentworth had done it.\n\nHer sensations on the discovery made her perfectly speechless. She could not even thank him. She could only hang over little Charles, with most disordered feelings. His kindness in stepping forward to her relief, the manner, the silence in which it had passed, the little particulars of the circumstance, with the conviction soon forced on her by the noise he was studiously making with the child, that he meant to avoid hearing her thanks, and rather sought to testify that her conversation was the last of his wants…',
      notes: [
        { at: 'some one was taking him from her', note: 'She feels the help before she knows whose it is, and so do we.' },
        { at: 'his little sturdy hands were unfastened from around her neck', note: 'He never touches her. The small, exact action near her neck carries all of it.' },
        { at: 'the noise he was studiously making with the child', note: 'He hides behind the child. What he avoids tells us more than a speech would.' },
      ],
    },
    'jane-equal': {
      author: 'Charlotte Brontë', work: 'Jane Eyre', where: 'Chapter 23, 1847',
      text: '“I tell you I must go!” I retorted, roused to something like passion. “Do you think I can stay to become nothing to you? Do you think I am an automaton?—a machine without feelings? and can bear to have my morsel of bread snatched from my lips, and my drop of living water dashed from my cup? Do you think, because I am poor, obscure, plain, and little, I am soulless and heartless? You think wrong!—I have as much soul as you,—and full as much heart! And if God had gifted me with some beauty and much wealth, I should have made it as hard for you to leave me, as it is now for me to leave you. I am not talking to you now through the medium of custom, conventionalities, nor even of mortal flesh;—it is my spirit that addresses your spirit; just as if both had passed through the grave, and we stood at God’s feet, equal,—as we are!”',
      notes: [
        { at: 'I tell you I must go!', note: 'She declares herself while trying to leave. The two wants pull in opposite directions.' },
        { at: 'poor, obscure, plain, and little', note: 'What she risks is being laughed at for exactly these things, so she says them first.' },
        { at: 'as it is now for me to leave you', note: 'The confession arrives sideways, inside an argument about something else.' },
      ],
    },
    'dracula-mirror': {
      author: 'Bram Stoker', work: 'Dracula', where: 'Chapter 2, 1897',
      text: 'Suddenly I felt a hand on my shoulder, and heard the Count’s voice saying to me, “Good-morning.” I started, for it amazed me that I had not seen him, since the reflection of the glass covered the whole room behind me. In starting I had cut myself slightly, but did not notice it at the moment. Having answered the Count’s salutation, I turned to the glass again to see how I had been mistaken. This time there could be no error, for the man was close to me, and I could see him over my shoulder. But there was no reflection of him in the mirror! The whole room behind me was displayed; but there was no sign of a man in it, except myself.',
      notes: [
        { at: 'Good-morning', note: 'The most ordinary word in the scene is the one that frightens.' },
        { at: 'the reflection of the glass covered the whole room behind me', note: 'The rule is laid down first: he should have seen anyone there.' },
        { at: 'This time there could be no error', note: 'He checks. Ruling out the easy explanation is what turns a jolt into dread.' },
      ],
    },
    'dracula-wall': {
      author: 'Bram Stoker', work: 'Dracula', where: 'Chapter 3, 1897',
      text: 'What I saw was the Count’s head coming out from the window. I did not see the face, but I knew the man by the neck and the movement of his back and arms. In any case I could not mistake the hands which I had had so many opportunities of studying. I was at first interested and somewhat amused, for it is wonderful how small a matter will interest and amuse a man when he is a prisoner. But my very feelings changed to repulsion and terror when I saw the whole man slowly emerge from the window and begin to crawl down the castle wall over that dreadful abyss, _face down_ with his cloak spreading out around him like great wings. At first I could not believe my eyes. I thought it was some trick of the moonlight, some weird effect of shadow; but I kept looking, and it could be no delusion. I saw the fingers and toes grasp the corners of the stones, worn clear of the mortar by the stress of years, and by thus using every projection and inequality move downwards with considerable speed, just as a lizard moves along a wall.',
      notes: [
        { at: 'I was at first interested and somewhat amused', note: 'He starts out calm, so there is somewhere to fall from.' },
        { at: 'I saw the whole man slowly emerge', note: 'Head, hands, then all of him. The reveal comes in pieces, in the order he sees them.' },
        { at: 'I thought it was some trick of the moonlight', note: 'His doubt holds the answer back for one more sentence.' },
      ],
    },
    'pride-catherine': {
      author: 'Jane Austen', work: 'Pride and Prejudice', where: 'Chapter 56, 1813',
      text: '“True. You _are_ a gentleman’s daughter. But what was your mother? Who are your uncles and aunts? Do not imagine me ignorant of their condition.”\n\n“Whatever my connections may be,” said Elizabeth, “if your nephew does not object to them, they can be nothing to _you_.”\n\n“Tell me, once for all, are you engaged to him?”\n\nThough Elizabeth would not, for the mere purpose of obliging Lady Catherine, have answered this question, she could not but say, after a moment’s deliberation,—\n\n“I am not.”\n\nLady Catherine seemed pleased.\n\n“And will you promise me never to enter into such an engagement?”\n\n“I will make no promise of the kind.”',
      notes: [
        { at: 'But what was your mother?', note: 'Beaten on one point, Lady Catherine changes the ground. Each line is a new attempt.' },
        { at: 'Lady Catherine seemed pleased.', note: 'Four words of narration let her think she has won, just before the reversal.' },
        { at: 'I will make no promise of the kind.', note: 'The refusal is short and flat. Elizabeth gave the small answer freely and holds the one that matters.' },
      ],
    },
    'pride-proposal': {
      author: 'Jane Austen', work: 'Pride and Prejudice', where: 'Chapter 34, 1813',
      text: '“In vain have I struggled. It will not do. My feelings will not be repressed. You must allow me to tell you how ardently I admire and love you.”\n\nElizabeth’s astonishment was beyond expression. She stared, coloured, doubted, and was silent. This he considered sufficient encouragement, and the avowal of all that he felt and had long felt for her immediately followed. He spoke well; but there were feelings besides those of the heart to be detailed, and he was not more eloquent on the subject of tenderness than of pride. His sense of her inferiority, of its being a degradation, of the family obstacles which judgment had always opposed to inclination, were dwelt on with a warmth which seemed due to the consequence he was wounding, but was very unlikely to recommend his suit.',
      notes: [
        { at: 'It will not do.', note: 'He opens a proposal by describing a defeat. His pride is audible before anyone names it.' },
        { at: 'She stared, coloured, doubted, and was silent.', note: 'Her answer is four beats of silence, and he misreads it.' },
        { at: 'he was not more eloquent on the subject of tenderness than of pride', note: 'The insulting part is summarised. You don’t have to give a whole speech in full.' },
      ],
    },
    'dead-snow': {
      author: 'James Joyce', work: 'Dubliners', where: '“The Dead”, 1914',
      text: 'A few light taps upon the pane made him turn to the window. It had begun to snow again. He watched sleepily the flakes, silver and dark, falling obliquely against the lamplight. The time had come for him to set out on his journey westward. Yes, the newspapers were right: snow was general all over Ireland. It was falling on every part of the dark central plain, on the treeless hills, falling softly upon the Bog of Allen and, farther westward, softly falling into the dark mutinous Shannon waves. It was falling, too, upon every part of the lonely churchyard on the hill where Michael Furey lay buried. It lay thickly drifted on the crooked crosses and headstones, on the spears of the little gate, on the barren thorns. His soul swooned slowly as he heard the snow falling faintly through the universe and faintly falling, like the descent of their last end, upon all the living and the dead.',
      notes: [
        { at: 'A few light taps upon the pane', note: 'After a painful conversation, the scene turns to something small outside the window.' },
        { at: 'falling softly upon the Bog of Allen and, farther westward, softly falling', note: 'The words repeat and swap places, so the sentence moves the way the snow does.' },
        { at: 'the lonely churchyard on the hill where Michael Furey lay buried', note: 'The view pulls back across the whole country, then lands on the one grave that matters.' },
      ],
    },
    'dubois-eventide': {
      author: 'W. E. B. Du Bois', work: 'The Souls of Black Folk', where: 'Chapter 11, a memoir of his son, 1903',
      text: 'He died at eventide, when the sun lay like a brooding sorrow above the western hills, veiling its face; when the winds spoke not, and the trees, the great green trees he loved, stood motionless. I saw his breath beat quicker and quicker, pause, and then his little soul leapt like a star that travels in the night and left a world of darkness in its train. The day changed not; the same tall trees peeped in at the windows, the same green grass glinted in the setting sun. Only in the chamber of death writhed the world’s most piteous thing—a childless mother.',
      notes: [
        { at: 'He died at eventide', note: 'The fact comes first, in four plain words. Nothing is held back for effect.' },
        { at: 'The day changed not', note: 'The world’s indifference hurts more than a storm would.' },
        { at: 'the same green grass glinted in the setting sun', note: 'Ordinary things carry on, looked at closely by someone who can’t.' },
      ],
    },
  }

  const GUIDES = [
    {
      id: 'action', title: 'Action and fights',
      line: 'A fight is an argument carried on by other means: someone wants something, someone is in the way, and it costs.',
      questions: [
        'What does each person want from this fight, besides winning?',
        'What can your character lose here that they can’t get back?',
        'What is in this place that could help, hurt or trap someone?',
        'Where does the fight turn, and what causes it?',
        'What is different afterwards: an injury, a secret out, a line crossed?',
      ],
      reminders: [
        { say: 'Cause, then effect, then the next choice.', more: 'Write it as a chain. The blow lands, it changes what she can do, and so she does this. If you can swap two moves without breaking anything, the chain is missing.' },
        { say: 'Pick the big moves and skip the rest.', more: 'Hoch suggests thinking of the movements a comic book would draw, and stepping back after about three so the reader can breathe.', source: 'hoch' },
        { say: 'Let the place shape the fight.', more: 'A stairwell, a wet floor or a crowded bar decides who has the advantage and what is in reach. Plant what you’ll need before the first blow.', source: 'hoch' },
        { say: 'How someone fights shows who they are.', more: 'Do they use what’s to hand, fight fair, freeze, or keep going after it’s won? Stress brings it out.', source: 'eppig' },
        { say: 'Stay in the body.', more: 'Ringing ears, numb hands and a taste of metal reach readers who have never thrown a punch. Technique usually doesn’t.', source: 'eppig' },
        { say: 'Why they’re fighting matters more than how.', more: 'The reason sets the stakes, and the stakes set how hard and how long they’ll go.', source: 'hoch' },
        { say: 'You can slow down at the worst moment.', more: 'Speed isn’t the only choice at the climax. Time can stretch, and she may see one thing very clearly.', source: 'bens' },
      ],
      sentences: [
        'Use exact verbs. “He shoved her into the counter” beats “he attacked her”.',
        'Put events in the order she notices them: sound, then impact, then understanding.',
        'Mix lengths. A run of fragments gets monotonous, and a long sentence can carry one continuous rush.',
        'Name people again when “he” could be either man.',
        'Hold long thoughts for the lull. In the middle of it, a thought is a few words.',
      ],
      fixes: [
        ['I can’t tell where anyone is.', 'Before the first move, fix three things: the way out, the danger and your character. Mention one again each time someone changes position.'],
        ['It reads like choreography.', 'Cut every move that changes nothing. Add what your character hopes will happen, and what happens instead.'],
        ['It’s exciting but it doesn’t matter.', 'Give the fight a goal other than survival: reach the phone, keep him talking, don’t let her see.'],
        ['It’s over too fast.', 'Add a turn. Something that was working stops working.'],
        ['I freeze up trying to draft it.', 'Write the bare list first: starts, gets worse, turns, ends, costs. Fill in the blows when you revise.'],
      ],
      examples: ['kidnapped-skylight', 'red-badge', 'kidnapped-wait'],
      drills: [
        { drill: 'pacing-gym', why: 'Write one beat at three speeds, and see which moments deserve the slow one.' },
        { drill: 'beat-prose', why: 'Turn a single beat into 150 words.' },
      ],
    },
    {
      id: 'register', title: 'Emotional register',
      line: 'Register is the feeling under the scene. It comes from what your character notices, how close we stand, and how the sentences sound.',
      questions: [
        'What should the reader feel by the last line? Name one thing.',
        'What is your character feeling, and is it the same thing?',
        'What would they notice in this room because they feel that way?',
        'How close are we: watching from across the room, or inside their head?',
        'Where does the feeling change?',
      ],
      reminders: [
        { say: 'The reader’s feeling and the character’s are separate jobs.', more: 'Describing her sadness doesn’t make us sad. Show the situation plainly and trust the reader to get there.', source: 'mountford' },
        { say: 'Go for the less obvious emotion.', more: 'If the main feeling is clear from the situation, write the one beside it: irritation at a funeral, relief after bad news.', source: 'mountford' },
        { say: 'Choose your distance.', more: 'Far out gives context. Close in gives sensation and unfiltered thought. Ask how near you want the reader at this moment.', source: 'darwin' },
        { say: 'Move between near and far.', more: 'Staying far out gets dull, and staying pressed in close gets claustrophobic. Moving to and fro gives a scene its energy.', source: 'darwin' },
        { say: 'Let the setting pass through the character.', more: 'The same kitchen is safe or unbearable depending on who is standing in it. Pick the details that person would pick.' },
        { say: 'Listen to it.', more: 'Le Guin starts with sound: rhythm carries pace and movement, and you control it by hearing it. Read the page aloud and notice where it goes choppy or drones.', source: 'leguin' },
      ],
      sentences: [
        'Two or three chosen details do more than a full inventory.',
        'Check the verbs. Light can fall, leak, glare or pool, and each sets a different mood.',
        'Long, winding sentences tend to suit longing and unease. Short plain ones tend to suit shock and certainty.',
        'Look for named feelings (“she felt sad”) and try the line without them.',
        'To come in closer, drop “she saw”, “she heard” and “she thought”.',
      ],
      fixes: [
        ['The mood is flat.', 'Pick one sense other than sight and give the scene a single recurring sound, smell or temperature.'],
        ['It’s melodramatic.', 'Take out the tears and the big words. Give her something practical to do with her hands.'],
        ['The tone jumps around.', 'Mark the one place the feeling turns. Everything before it leans one way, and everything after leans the other.'],
        ['I’ve told the feeling instead of showing it.', 'Ask what she does differently because of it, and write that.'],
        ['The mood is right but nothing happens.', 'Mood needs a want. Give her something to get, or avoid, before the scene ends.'],
      ],
      examples: ['turn-rooks', 'jane-window'],
      drills: [
        { drill: 'interiority', why: 'Practise surface thought, buried feeling and the physical tell.' },
        { drill: 'pov-lens', why: 'Describe a place through what someone wants or fears there.' },
        { drill: 'sensory-anchor', why: 'Build a mood without using sight.' },
      ],
    },
    {
      id: 'attraction', title: 'Romantic attraction',
      line: 'Notice one thing too many about someone, and try to act as if you hadn’t.',
      questions: [
        'What do they notice about this person that nobody else in the room would?',
        'Why is it a bad idea to want them?',
        'What do they do to hide it, and how does it leak out?',
        'Does the other person know?',
        'What does it make them do badly: talk, listen, drive, fight?',
      ],
      reminders: [
        { say: 'Let it show in the body.', more: 'A racing heart, a dry mouth, words that won’t come. We feel the pull through what it does to the person feeling it.', source: 'wilson' },
        { say: 'Make them want to act on it.', more: 'Being drawn to someone isn’t enough. They want to do something about it, and you give them a good reason not to.', source: 'wilson' },
        { say: 'Leave out the touching.', more: 'A scene can be full of longing with no contact at all, as long as we know what they want.', source: 'mcelroy' },
        { say: 'Let a value do the attracting.', more: 'Kindness to a stranger, courage, being very good at something. It gives the good looks something to stand on.', source: 'rose' },
        { say: 'Choose one detail, and go back to it.', more: 'A bracelet, a scar, a way of rolling up sleeves. The second look is the one that gives them away.' },
        { say: 'Spoil their concentration.', more: 'They lose the thread, miss the turning, answer the wrong question. Attraction is most fun when it’s inconvenient.' },
        { say: 'Let them argue with it.', more: '“He was trouble” is more fun when the next sentence is about his hands.' },
        { say: 'Give each of them a different tell.', more: 'One goes quiet and the other talks too much. The reader enjoys knowing both.' },
      ],
      sentences: [
        'Swap “he was handsome” for the thing they can’t stop looking at.',
        'Put the noticing in half a sentence, in the middle of something else.',
        'Follow a long look with a very ordinary remark.',
        'Let the thought and the spoken line disagree.',
        'Cut any sentence that could describe any good-looking stranger.',
      ],
      fixes: [
        ['It reads like a list of features.', 'Keep one feature and say what it does to the person looking.'],
        ['There’s no spark.', 'Give them something to disagree about, and let one of them enjoy it.'],
        ['It’s insta-love.', 'Let them want the person before they like them, or like them before they want them. Keep the two apart for a while.'],
        ['My heroine seems silly around him.', 'Let her stay good at her job. The attraction can annoy her, slow her down or make her sharper, and she can still win the scene.'],
        ['It repeats every time they meet.', 'Change what they notice. First looks, then habits, then the thing he’d hate her to have seen.'],
      ],
      examples: ['darcy-eyes', 'thornton-bracelet'],
      drills: [
        { drill: 'sensory-anchor', why: 'Find the one detail they keep going back to.' },
        { drill: 'interiority', why: 'Write what they’re thinking while they talk about something else.' },
        { drill: 'dialogue-spar', why: 'Give two people a disagreement they’re enjoying.' },
      ],
    },
    {
      id: 'romance', title: 'Romance and intimacy',
      line: 'Two people want something from each other and aren’t sure it’s safe to ask.',
      questions: [
        'What is keeping them apart right now, in this room?',
        'What does each of them want, and what are they afraid to ask for?',
        'What does one of them see that nobody else would notice?',
        'What changes between them by the end of the scene?',
        'Could this scene belong to any other couple? What makes it theirs?',
      ],
      reminders: [
        { say: 'Every romantic scene changes something.', more: 'Trust, jealousy, need, fear of loss: move it one step. If they leave the scene as they came in, the slow burn starts to feel repetitive.', source: 'hunter' },
        { say: 'Slow down for the small contact.', more: 'A glance, a sleeve, a hand taken away too late. Start small and build as they get closer emotionally.', source: 'hunter' },
        { say: 'Wanting and not having is the engine.', more: 'Interrupt the almost-kiss, with a doubt or an old wound as well as a phone call. Anticipation is part of the payoff.', source: 'hunter' },
        { say: 'Know what each of them could lose.', more: 'Falling in love means being seen. What are they holding on to that this person could make them give up?', source: 'crane' },
        { say: 'A love scene asks a question about them and answers it.', more: 'If it doesn’t alter where the relationship is going, it may not need to be there.', source: 'crane' },
        { say: 'Bodies are in a real space.', more: 'One writer in Lit Hub’s collection points out that logistics are sexy. Working out where people actually are keeps a scene from floating off into metaphor.', source: 'lithubsex' },
        { say: 'Write it like any other scene.', more: 'Another makes the case that a sex scene follows the same rules as the rest: character, power, contradiction, awkwardness.', source: 'lithubsex' },
      ],
      sentences: [
        'Be exact about one detail, such as a wrist or a breath, and leave the rest alone.',
        'Let dialogue stay slightly off the subject. They talk about the coffee.',
        'Stretch the sentence before the touch, and keep the touch itself simple.',
        'Watch for stock phrases like electricity, sparks and stopped hearts. Ask what this person would think instead.',
        'Match the heat to the rest of the book, so the scene doesn’t feel borrowed.',
      ],
      fixes: [
        ['There’s no chemistry.', 'Give them something to disagree about that they both care about, and let each notice something true about the other.'],
        ['The love scene feels mechanical.', 'Cut back to the moments where someone decides, hesitates or is surprised.'],
        ['It’s too sweet.', 'Bring the obstacle into the room. One of them remembers why this is a bad idea.'],
        ['They got together and the tension died.', 'Ask what being together now puts at risk. Closeness gives them more to lose.'],
        ['I don’t know how to end it.', 'End on the change: the thing said, not said, or now impossible to take back.'],
      ],
      examples: ['persuasion-child', 'jane-equal'],
      drills: [
        { drill: 'rewrite-cliche', why: 'Take a romance cliché and make it precise.' },
        { drill: 'dialogue-spar', why: 'Two people, conflicting wants, nothing said outright.' },
        { drill: 'sensory-anchor', why: 'Write closeness without using sight.' },
      ],
    },
    {
      id: 'erotic', title: 'Erotic scenes',
      line: 'It isn’t what their bodies do. It’s what each of them lets the other see.',
      questions: [
        'Why these two, and why tonight?',
        'What does each of them want besides sex?',
        'Who has the power at the start, and who has it at the end?',
        'How does each of them show that they want this?',
        'What will be different between them afterwards?',
      ],
      reminders: [
        { say: 'Build the wait.', more: 'Longing, hesitation and risk do most of the work. By the time they touch, it should feel like the only way this could go.', source: 'simmonds' },
        { say: 'Desire needs a reason.', more: 'Readers don’t arrive already wanting what the characters want. Give them stakes that come from inside these people. Being gorgeous isn’t enough.', source: 'lithubsex' },
        { say: 'Let them stay themselves, or surprise us.', more: 'Is the tidy one tidy in bed? The answer tells us something either way.', source: 'miller' },
        { say: 'Choose two or three senses.', more: 'Pick the ones this person would notice and let the others go. A few strong sensations beat a full list.', source: 'harrington' },
        { say: 'Let them talk, and think.', more: 'Sex is rarely silent. A joke, an instruction or an odd stray thought keeps two people in the scene.', source: 'miller' },
        { say: 'Choose your words and commit.', more: 'Blunt or euphemistic can both work. Readers notice when the writer is embarrassed.', source: 'morrissey' },
        { say: 'Make consent part of the heat.', more: 'A pause, a question, a chance to leave. Watching someone choose this is sexier than watching it happen to them.' },
        { say: 'Write the minutes after.', more: 'What happens next matters as much as the act. Who speaks first, who gets up, who pretends it was nothing?', source: 'simmonds' },
      ],
      sentences: [
        'Let the sentences lengthen as control slips, then stop short.',
        'Keep track of hands. If we lose where someone is, we fall out of the scene.',
        'Follow a touch with a reaction, and let the reaction change the next touch.',
        'Use the words your narrator would use. The vocabulary should match the rest of the book.',
        'Prefer a plain noun to a clever metaphor.',
        'Watch for the same few verbs. If everyone keeps moaning and shuddering, find what this person does instead.',
      ],
      fixes: [
        ['It reads like instructions.', 'Cut every move that doesn’t cause a feeling or a decision.'],
        ['It’s hot, but it could be anyone.', 'Add something only these two would say, remember or be shy about.'],
        ['It’s embarrassing to read back.', 'Look for the metaphor you’re hiding behind and say the plain thing.'],
        ['It goes on too long.', 'Find where the power shifts. Keep what leads up to it and what follows, and summarise the rest.'],
        ['The second love scene feels like the first.', 'Change what’s at stake. The first might ask “do you want me?” and the next “do you trust me?”'],
        ['I don’t know how explicit to be.', 'Read three recent books in your genre and see where they stop. Then stay with what you’re comfortable signing.'],
      ],
      examples: ['awakening-lamp', 'chatterley-touch'],
      drills: [
        { drill: 'sensory-anchor', why: 'Write desire without using sight.' },
        { drill: 'pacing-gym', why: 'Stretch the moment before the touch.' },
        { drill: 'interiority', why: 'Find the thought under the thought.' },
      ],
    },
    {
      id: 'suspense', title: 'Suspense and dread',
      line: 'Suspense is a question the reader needs answered, and a reason to fear the answer.',
      questions: [
        'What question is the reader holding as the scene begins?',
        'Who knows more here: the reader, the character or the threat?',
        'What is the character trying to do while the danger gets closer?',
        'What is running out: time, light, options, trust?',
        'Which answer will you give, and what new question does it open?',
      ],
      reminders: [
        { say: 'Ask a question, then make them wait.', more: 'Child compares it to making a family hungry by holding back dinner. It works for a whole book, a page or a single sentence.', source: 'child' },
        { say: 'Let the reader see the bomb.', more: 'In Hitchcock’s example, an unseen bomb gives a few seconds of surprise. One we know about makes the small talk above it unbearable.', source: 'bordwell' },
        { say: 'Or keep us as blind as the character.', more: 'Limiting what we know lets us share the shock. Decide which one this scene wants, because they pull in different directions.', source: 'bordwell' },
        { say: 'Put a clock in it.', more: 'Hitchcock’s table scene also has a clock everyone can see. A deadline turns waiting into pressure.', source: 'bordwell' },
        { say: 'Start from normal.', more: 'Dread needs something to spoil. Set up the routine, then get one thing slightly wrong.' },
        { say: 'Pay some of it off.', more: 'If nothing is ever answered, readers stop trusting you. Give a real answer and let it make things worse.' },
      ],
      sentences: [
        'Delay the key word. Put the thing she sees at the end of the sentence.',
        'Give sounds and shapes before names: a scrape first, then what made it.',
        'Slow down and get more specific as the threat gets nearer.',
        'Skip “suddenly”. A short sentence after a long one does the same job.',
        'Leave a gap. What she decides not to look at is worth a line.',
      ],
      fixes: [
        ['It isn’t scary.', 'Say what she stands to lose, then let us see the threat before she does.'],
        ['The reveal falls flat.', 'Plant the detail earlier and let the reader half-guess. Then make the truth a little worse than the guess.'],
        ['The tension leaks out.', 'Look for places where she is safe, comfortable or certain. Take one of them away.'],
        ['It feels like I’m cheating the reader.', 'If your narrator knows something, let us feel them avoiding it. Hiding it completely and revealing it later feels like a trick.'],
        ['It’s all one note.', 'Give a moment of relief, a joke or a locked door that holds, and then take it back.'],
      ],
      examples: ['dracula-mirror', 'dracula-wall'],
      drills: [
        { drill: 'pacing-gym', why: 'Stretch one moment without adding events.' },
        { drill: 'sensory-anchor', why: 'Build the threat from sound, smell and touch.' },
      ],
    },
    {
      id: 'mystery', title: 'Mystery and clues',
      line: 'Show the reader everything. Just don’t tell them which part matters.',
      questions: [
        'What does the reader learn here that they didn’t know before?',
        'What does each person in the scene want to keep quiet?',
        'Which detail will matter later, and what is drawing the eye away from it?',
        'What does your detective believe at the end of this scene, and are they right?',
        'What new question sends us into the next scene?',
      ],
      reminders: [
        { say: 'Know the answer before you plant the clue.', more: 'Work backwards from the truth. Ask what a reader would need to have seen for the ending to feel earned.', source: 'craven' },
        { say: 'Make the clue look unimportant.', more: 'Bury it under tension, a joke or something more pressing, so it only matters in hindsight.', source: 'craven' },
        { say: 'Give everyone a secret.', more: 'Most of them have nothing to do with the crime. Know why each person is hiding theirs, and their evasions will ring true.', source: 'calvin' },
        { say: 'Let witnesses disagree.', more: 'Two people can see the same thing and tell it differently. The reader has to wonder who is lying and who is only mistaken.', source: 'craven' },
        { say: 'Make a false lead move the story.', more: 'A red herring shouldn’t just waste time. Chasing it should turn up something, or change something.', source: 'smith' },
        { say: 'Use dead ends to narrow the field.', more: 'Each secret that turns out to be innocent leaves fewer people who could have done it.', source: 'berry' },
        { say: 'Bring the culprit in early.', more: 'Readers want a fair chance to guess. Let them meet the guilty person in the first third, along with everyone else.', source: 'smith' },
        { say: 'Don’t make everything a mystery.', more: 'Give us enough to know who these people are and what’s at stake. A few missing pieces pull us on. Too many leave us nothing to hold.', source: 'martin' },
      ],
      sentences: [
        'Put the clue in the middle of a list or a paragraph. First and last are where readers look.',
        'After a clue, give us something louder: an interruption, a threat, a laugh.',
        'Describe what your detective sees before you say what they make of it.',
        'In an interview, let one question go unanswered, and have someone notice.',
        'Give times, places and objects exactly. Vague evidence can’t be tested.',
        'When someone lies, let them add one detail too many.',
      ],
      fixes: [
        ['The clue sticks out.', 'Give it a second job. It should also be showing character, setting the place or getting a laugh.'],
        ['My interview is just questions and answers.', 'Give the witness something to protect and something they want from the detective. Then let them ask a question back.'],
        ['The theory scene is a lecture.', 'Split the theory between two people who disagree. One builds it and the other knocks pieces off.'],
        ['The reader will guess too soon.', 'Keep the clue and strengthen the wrong explanation beside it.'],
        ['The solution comes out of nowhere.', 'List what points to it, then go back and plant at least three of those things in plain sight.'],
        ['My detective gets lucky.', 'Make them earn it: a question nobody else asked, or two known facts put side by side.'],
      ],
      examples: ['moonstone-smear', 'holmes-steps'],
      drills: [
        { drill: 'dialogue-spar', why: 'Write an interview where one side is hiding something.' },
        { drill: 'pov-lens', why: 'Describe one room as two witnesses would.' },
        { drill: 'interiority', why: 'Find what a suspect thinks, hides and gives away.' },
      ],
    },
    {
      id: 'dialogue', title: 'Dialogue and arguments',
      line: 'People talk to get something. The scene lies in what they try, and what they won’t say.',
      questions: [
        'What does each person want from this conversation?',
        'What won’t they say out loud, and why?',
        'Who has the upper hand at the start? Who has it at the end?',
        'What are they doing with their hands while they talk?',
        'What gets said that can’t be unsaid?',
      ],
      reminders: [
        { say: 'Ask what they need to accomplish.', more: 'James suggests replacing “what does she need to say?” with that question. Clashing goals make the tension for you.', source: 'james' },
        { say: 'Let them dodge.', more: 'People change the subject, answer a different question or reply to what they think was meant.', source: 'james' },
        { say: 'Small talk can hold the big thing.', more: 'If we know what’s really going on, a conversation about lemonade can be about the marriage.', source: 'james' },
        { say: 'Don’t bury everything.', more: 'Not every scene wants subtext. In a chase, or once someone finally breaks, let them say it straight.', source: 'james' },
        { say: 'Change tactics.', more: 'When charm fails, she tries guilt, then facts, then silence. An argument that repeats one move goes nowhere.' },
        { say: 'Both sides should have a point.', more: 'Write each person as if they’re right. The best line in the scene can belong to the one you disagree with.' },
      ],
      sentences: [
        'Come in late and get out early. Cut the greetings and the goodbyes.',
        'Use an action instead of a tag when it shows something: she kept folding the same shirt.',
        '“Said” disappears. “Retorted” and “exclaimed” don’t.',
        'Summarise the parts we can guess, and give the turning point word for word.',
        'Read it aloud. If two people sound the same, change what they notice before you change their slang.',
      ],
      fixes: [
        ['They’re explaining things they both know.', 'Turn the information into a weapon or a mistake. Someone gets it wrong, or uses it to hurt.'],
        ['The argument goes in circles.', 'Give it a new fact halfway through, or have someone try to leave.'],
        ['Everyone is too articulate.', 'Interrupt them. Let someone answer the wrong part, or not answer at all.'],
        ['It’s all talking heads.', 'Give them a task that gets harder as the conversation does.'],
        ['The confrontation is a let-down.', 'Check that someone loses something they had when it started.'],
      ],
      examples: ['pride-catherine', 'pride-proposal'],
      drills: [
        { drill: 'dialogue-spar', why: 'Two characters, conflicting wants, no monologues.' },
        { drill: 'voice-match', why: 'Check that a character sounds like themselves.' },
      ],
    },
    {
      id: 'disclosure', title: 'Secrets and disclosures',
      line: 'Someone says the thing they’ve been hiding, and can’t take it back.',
      questions: [
        'Why are they telling it now, and not yesterday?',
        'What are they afraid will happen when it’s said?',
        'Is it offered, traded, guessed or forced out of them?',
        'How much do they still hold back?',
        'What does the other person do in the first three seconds?',
      ],
      reminders: [
        { say: 'Tell it when it matters most.', more: 'A secret does the most work at a turning point, when the truth changes what everyone will do next.', source: 'cravensecrets' },
        { say: 'Know what it costs.', more: 'Work out what breaks, and for whom, once it’s known. A secret with no fallout is only information.', source: 'cravensecrets' },
        { say: 'You can tell the reader early.', more: 'Sometimes the best tension isn’t what the secret is. It’s watching someone carry it, and waiting for the other person to find out.', source: 'martin' },
        { say: 'Let it raise a new question.', more: 'Answer one thing and open another: who else knows, or why they lied.', source: 'arya' },
        { say: 'Make it personal.', more: 'The same fact hurts more when it’s been kept from a friend, a sister or a lover.', source: 'arya' },
        { say: 'Let them say it badly.', more: 'People circle, joke, start in the middle, or blurt it out. A smooth confession sounds rehearsed.' },
        { say: 'The listener is half the scene.', more: 'Silence, a practical question, the wrong joke. How they take it is what we’ll remember.' },
        { say: 'Being told is a kind of trust.', more: 'What someone does with a secret in the next hour can bring two people closer than a kiss.' },
      ],
      sentences: [
        'Put the secret in the plainest words in the scene.',
        'Give their hands something to do while they say it.',
        'Break off just before the word, and let someone else finish.',
        'After it’s out, let there be one line of nothing: a clock, a cup, the rain.',
        'Let the first reply be short.',
      ],
      fixes: [
        ['It turns into a speech.', 'Let the other person interrupt, guess, or ask the wrong question.'],
        ['The reader already knows, so it’s dull.', 'Skip the telling. Go straight to the face of the person hearing it.'],
        ['It comes out of nowhere.', 'Go back and plant two small moments when they nearly said it, or lied to cover it.'],
        ['Everyone takes it too well.', 'Find the one part they can’t forgive. It’s often the hiding, and not the secret.'],
        ['I don’t know how much to reveal.', 'Tell one true thing and keep back the worst one. The part they leave out is your next scene.'],
      ],
      examples: ['tess-confession', 'lanyon-jekyll'],
      drills: [
        { drill: 'dialogue-spar', why: 'Try getting a secret out of someone who won’t say it.' },
        { drill: 'interiority', why: 'Write what they’re afraid of just before they speak.' },
        { drill: 'pov-lens', why: 'Tell it from the person who’s hearing it.' },
      ],
    },
    {
      id: 'quiet', title: 'Quiet and grief scenes',
      line: 'Little happens on the outside. The scene is about what someone can’t yet do, say or believe.',
      questions: [
        'What has just happened, and what hasn’t sunk in yet?',
        'What ordinary task is your character doing or avoiding?',
        'Which object in the room is hard to look at?',
        'What do they feel that they’d be ashamed to admit?',
        'What small thing is different by the end?',
      ],
      reminders: [
        { say: 'Keep the crying to a minimum.', more: 'Watching someone weep rarely moves a reader. One line of it, late, can be enough.', source: 'mountford' },
        { say: 'Go through the senses.', more: 'Frese gives her grieving narrator a splinter and a biting wind, and never says that she’s sad.', source: 'frese' },
        { say: 'Grief brings strange company.', more: 'Anger, boredom, hunger, even laughter. The surprising feeling is often the truest one on the page.', source: 'mountford' },
        { say: 'It doesn’t move in a straight line.', more: 'Numb, furious, fine, then not fine. Mixing the reactions keeps a grieving character from standing still.', source: 'frese' },
        { say: 'Give the scene something outside the grief.', more: 'A friend who needs an answer, or a bill that’s due. Outside pressure shows the inner state better than reflection alone.', source: 'frese' },
        { say: 'Quiet scenes still turn.', more: 'It can be tiny: she opens the letter, washes the cup or tells someone. Something is true at the end that wasn’t at the start.' },
      ],
      sentences: [
        'State the worst fact plainly and move on.',
        'Let small actions run a little longer than they need to. The attention is the feeling.',
        'Repeat a word on purpose. Grief circles, and prose can too.',
        'Go easy on metaphors for the feeling itself. Put them on the light, the street or the coat.',
        'End on an object or an action instead of a realisation.',
      ],
      fixes: [
        ['It’s sentimental.', 'Cut the sentence that tells us what it means. It’s often the last one in the paragraph.'],
        ['Nothing happens.', 'Give her one thing to get done, and make it harder than it should be.'],
        ['It drags.', 'Skip time. Leave out the hours in between and land on the next moment that matters.'],
        ['We don’t miss the person who’s gone.', 'Give one specific, slightly annoying habit of theirs, and let her catch herself expecting it.'],
        ['It’s too heavy to read.', 'Let something be funny, or let someone be kind in a clumsy way.'],
      ],
      examples: ['dead-snow', 'dubois-eventide'],
      drills: [
        { drill: 'interiority', why: 'Find the buried feeling and the tell that gives it away.' },
        { drill: 'metaphor-forge', why: 'Push past the first image to a stranger, truer one.' },
      ],
    },
    {
      id: 'compulsion', title: 'Magical compulsion',
      line: 'Someone else’s will is in the room, and the reader can feel where it stops.',
      questions: [
        'What sets it off here: blood, a voice, a look, a name, a bond?',
        'What can’t it do, and does the reader know that yet?',
        'Does this person know it’s happening?',
        'How much of what they want is theirs?',
        'What does the one with the power want, and what will it cost them?',
      ],
      reminders: [
        { say: 'Set the limits before you need them.', more: 'What starts it, how long it lasts and what breaks it. Show those early, in a smaller scene, so the big one feels fair.' },
        { say: 'Choose which rules you’re keeping.', more: 'Vampires come with a long list of rules, and you can turn each one up or down. Decide how strong the hypnotic pull is in your book, and who can refuse it.', source: 'athans' },
        { say: 'Keep a mind inside the body.', more: 'The body obeys and the person is still in there, arguing, bargaining or noticing. That’s where the scene happens.' },
        { say: 'Or make it feel like their own idea.', more: 'The other kind of horror has no struggle in it. The reader spots the wrong thought before the character does.' },
        { say: 'Decide what kind of pull it is.', more: 'An order, a craving, a bond and a borrowed feeling are four different scenes. Blood adds hunger, closeness and a debt.' },
        { say: 'Let desire stay an open question.', more: 'If they already wanted this, nobody can be sure what’s real, including the one doing it. Let somebody ask it aloud.' },
        { say: 'Resist in small ways.', more: 'A slow step, a word forced out, an order obeyed too exactly. Small wins now make a big one believable later.' },
        { say: 'Give it an afterwards.', more: 'Anger, shame, or relief that turns into anger. What the powerful one does next, and whether they’d do it again, decides the trust between them.' },
      ],
      sentences: [
        'Split the sentence: one half for the body, one half for the mind.',
        'Let the command be short and plain. The effect can take a paragraph.',
        'Give the compulsion its own texture, such as heat, a hum or honey, and use it every time so the reader learns to recognise it.',
        'When the pull takes hold, take away their choosing verbs. “My hand opened” is not “I opened my hand”.',
        'When it lifts, give them back a short sentence that is entirely theirs.',
      ],
      fixes: [
        ['My character just goes blank.', 'Give them one thing they still control: a thought, a joke, where they look. Write the scene from there.'],
        ['It takes away all their agency.', 'Let them make a choice just before it or just after it, and let that choice change something.'],
        ['The magic is too convenient.', 'Name a limit or a price earlier on, and make someone pay it here.'],
        ['I can’t tell what they really want.', 'Write what they wanted before the power touched them. Then show where the two match and where they don’t.'],
        ['It reads as romantic, and I’m not sure it should.', 'Decide whether the book thinks this is all right, and let someone in the scene know the difference. Waiting for a clear yes, once the power is off, can be the most romantic beat you have.'],
      ],
      examples: ['mina-hinder', 'carmilla-lullaby'],
      drills: [
        { drill: 'interiority', why: 'Write the thoughts of someone whose body isn’t listening.' },
        { drill: 'pov-lens', why: 'Try it from the one with the power, and then from the one without.' },
        { drill: 'sensory-anchor', why: 'Find the feeling that means the compulsion has begun.' },
      ],
    },
    {
      id: 'setting', group: 'skill', title: 'Setting and place',
      line: 'Show us the place as this person sees it, today.',
      questions: [
        'Who is looking, and what would they notice first?',
        'What does this person hope or fear will happen here?',
        'Which three details could only belong to this place?',
        'What does the place make harder, or easier?',
        'What is the weather, the hour and the season doing to the mood?',
      ],
      reminders: [
        { say: 'Let the character do the looking.', more: 'A child and a tall adult see different rooms. So do a stranger and someone who comes every week.', source: 'patrick' },
        { say: 'Colour it with what they expect.', more: 'The same café feels different when you’re waiting for a lover than when you’re waiting for an accuser.', source: 'patrick' },
        { say: 'Change the hour or the weather.', more: 'Most places are different at noon and at two in the morning. Heat, cold and storms also change how people behave.', source: 'patrick' },
        { say: 'Give the place a past.', more: 'Knowing what happened in a room changes how everyone stands in it.', source: 'patrick' },
        { say: 'Choose a few exact details.', more: 'Three things nobody else would have thought of do more than a full inventory. The reader fills in the rest.' },
        { say: 'Make the place do something.', more: 'A door that sticks, a floor that creaks, a street with no way out. Setting matters most when it gets in the way.' },
        { say: 'Describe while something is happening.', more: 'Let the character move through the room, touch it, want something in it. Then the description never stops the story.' },
      ],
      sentences: [
        'Give the place strong verbs. Rain can needle, a street can empty, light can give out.',
        'Go from wide to close, or close to wide. Don’t jump about.',
        'Use one comparison for the place, and make it one this character would think of.',
        'Put in a sound, a smell or a temperature within the first few lines.',
        'Say what’s missing. An absence can be the strongest detail.',
      ],
      fixes: [
        ['My description stops the story.', 'Break it up. Attach each detail to something the character does or decides.'],
        ['It could be anywhere.', 'Cut every detail that would fit any street or any kitchen. Replace two of them with something particular.'],
        ['It reads like a list.', 'Pick the one thing that matters most to this person and give it a full sentence. Drop half of the rest.'],
        ['The room is empty of feeling.', 'Decide what they want before they walk in. Then describe only what helps or threatens it.'],
        ['I’ve lost track of the place by page three.', 'Bring back one detail from the start, changed: the fire is low, the rain has stopped.'],
      ],
      examples: ['bleak-fog', 'antonia-land'],
      drills: [
        { drill: 'sensory-anchor', why: 'Build a place without using sight.' },
        { drill: 'pov-lens', why: 'Describe one room through different people.' },
        { drill: 'metaphor-forge', why: 'Find a comparison that belongs to this place.' },
      ],
    },
    {
      id: 'character', group: 'skill', title: 'Character',
      line: 'We know people by what they do when it costs them something.',
      questions: [
        'What does this person want here, and what do they need instead?',
        'What do they do that someone else in the scene wouldn’t?',
        'Which of their qualities don’t fit together?',
        'What do they notice first, and what do they miss?',
        'What would they be embarrassed for us to know?',
      ],
      reminders: [
        { say: 'Show them choosing.', more: 'What people do and say tells us more than what they think and feel, because it can’t be taken back.', source: 'corbett' },
        { say: 'Put them to the test.', more: 'People reveal themselves most plainly under pressure. Find the scene that tries them.', source: 'corbett' },
        { say: 'Separate what they want from what they need.', more: 'They usually think the two are the same. The gap between them is where the story is.', source: 'richard' },
        { say: 'Give them a contradiction.', more: 'Someone rude to everyone who quietly notices when a friend is in trouble. It makes them surprising and real.', source: 'richard' },
        { say: 'Describe them twice.', more: 'Once to fall in love with them, once to dislike them. Keep what is true in both.', source: 'richard' },
        { say: 'Let objects speak for them.', more: 'Nail polish, a filing system, a coat worn too long. A belonging they chose says something they wouldn’t.' },
        { say: 'Give the narrator opinions.', more: 'In close point of view, every description is also a description of the person making it.' },
      ],
      sentences: [
        'Choose one physical detail and make it active: what the hands do, not what colour the eyes are.',
        'Give each person words that nobody else in the book would use.',
        'Let them be wrong about something, and don’t correct them.',
        'If you tell us what someone is like, make the telling sharp or funny. Then prove it.',
      ],
      fixes: [
        ['Everyone sounds like me.', 'Cover the names and read the dialogue. Change how long each person talks, what they avoid, and what they joke about.'],
        ['My heroine is just nice.', 'Give her something she’s vain, stubborn or petty about, and let it cost her once.'],
        ['I’m explaining the character.', 'Find the sentence that explains, and replace it with one small act that proves it.'],
        ['Side characters blur together.', 'Give each one something they want that has nothing to do with the main character.'],
        ['The backstory arrives in a lump.', 'Keep the one fact that changes this scene. Save the rest until someone needs it.'],
      ],
      examples: ['havisham', 'bennet-verdict'],
      drills: [
        { drill: 'voice-match', why: 'Check that a character sounds like themselves.' },
        { drill: 'interiority', why: 'Find what they think, hide and give away.' },
        { drill: 'dialogue-spar', why: 'Hear two people who couldn’t be confused.' },
      ],
    },
    {
      id: 'pacing', group: 'skill', title: 'Pacing',
      line: 'Go slowly where it matters, and skip what doesn’t.',
      questions: [
        'What does the main person want here, and what’s in the way?',
        'Which moment deserves the most room?',
        'What could I skip without anyone missing it?',
        'Was the last scene fast or slow, and is this one different?',
        'What makes the reader turn the page at the end?',
      ],
      reminders: [
        { say: 'Vary the speed.', more: 'A constant pace tires the reader, even a fast one. Leave room to breathe between the big scenes.', source: 'wells' },
        { say: 'Know what the scene is for.', more: 'Scenes wander when nobody in them wants anything. Name the goal and the obstacle, and cut the rest.', source: 'wells' },
        { say: 'Skip the journey.', more: 'If nothing much happens on the way, start when they get there.', source: 'wells' },
        { say: 'Try ending mid-scene.', more: 'Stop when the villain walks in, or when the question has been asked and not answered.', source: 'wells' },
        { say: 'Speed comes from consequence.', more: 'Short chapters don’t make a book fast. Decisions that force the next decision do.', source: 'markert' },
        { say: 'Pay off the ending you promise.', more: 'A cliffhanger that comes to nothing feels cheap. End on a move that can’t be undone.', source: 'markert' },
        { say: 'Slow down for the big moment.', more: 'It’s tempting to rush the part we’ve waited for. Give it more words, not fewer, unless the shock is the point.' },
      ],
      sentences: [
        'Follow a long sentence with a very short one. The change is what we feel.',
        'Give the turn its own paragraph.',
        'Repeat a sentence shape two or three times, then break it.',
        'To hurry, cut the thoughts between actions. To linger, put them back.',
        'Cover a week in a line, then a minute in a page.',
      ],
      fixes: [
        ['The middle drags.', 'List what changes in each scene. Cut or combine any scene where the answer is nothing.'],
        ['It’s all one speed.', 'Mark each paragraph fast or slow. If five in a row match, change the third.'],
        ['The big moment is over too quickly.', 'Stop just before it. Add one thing they notice and one thing they think, and then let it happen.'],
        ['It’s fast, and I don’t feel anything.', 'Give them a beat afterwards. We need to see what it did to them.'],
        ['My chapters fizzle out.', 'Try cutting the last paragraph. The real ending is often just above it.'],
      ],
      examples: ['pip-graves', 'reader-married'],
      drills: [
        { drill: 'pacing-gym', why: 'Write one beat at three speeds.' },
        { drill: 'beat-prose', why: 'Decide which beats get room and which get a line.' },
        { drill: 'sentence-surgery', why: 'Change the rhythm of a paragraph, sentence by sentence.' },
      ],
    },
    {
      id: 'opening', group: 'skill', title: 'Openings and endings',
      line: 'Come in late, leave early, and leave a question behind.',
      questions: [
        'Where are these people now, and what are they doing when we arrive?',
        'What’s the one thing we must learn in this scene?',
        'What question will the first line put in my head?',
        'What is different by the last line?',
        'Which line would make you read on at one in the morning?',
      ],
      reminders: [
        { say: 'Start with something happening.', more: 'Begin the action without explaining it. The reader will read on to find out why.', source: 'rosenfeld' },
        { say: 'Action first, then the thought.', more: 'If they need to think in the opening, let them do something before they do.', source: 'rosenfeld' },
        { say: 'Give the first line a voice.', more: 'It should already sound like the book: someone in particular, looking at things in a particular way.', source: 'appel' },
        { say: 'Raise a few questions, not twenty.', more: 'A good first line makes us curious. Too many mysteries at once only confuse us.', source: 'appel' },
        { say: 'Don’t promise more than you’ve got.', more: 'A huge hook lets the reader down if the next page can’t match it. A small, true one catches more.', source: 'appel' },
        { say: 'Don’t open with them waking up.', more: 'It’s usually the time before the story starts. Find the moment when something changes.', source: 'appel' },
        { say: 'End on a turn.', more: 'A new fact, a decision, a door opening. Stop as soon as it lands.' },
        { say: 'Endings can be soft.', more: 'Not every chapter needs a shock. An image, or a quiet line that means two things, will carry us over too.' },
      ],
      sentences: [
        'Try a first sentence with one odd, exact fact in it.',
        'Put the most important word at the very end of the last sentence.',
        'Give the last line its own paragraph.',
        'Answer the last question with an action, or don’t answer it.',
        'Read the last three lines aloud. Stop at the one that makes you hold your breath.',
      ],
      fixes: [
        ['My first page is all setup.', 'Find the first line where somebody wants something, and start there. Bring the setup back only when we need it.'],
        ['My endings trail off.', 'Cover the last paragraph with your hand. If the one above is stronger, that’s your ending.'],
        ['Every chapter ends on a cliffhanger.', 'Change the kind: one question, one decision, one image, one joke.'],
        ['The first line is trying too hard.', 'Write the plainest true thing about this moment. Then change one word.'],
        ['I don’t know where the scene starts.', 'Write past it. Then look for the first line you’d miss if it were cut.'],
      ],
      examples: ['buck-newspapers', 'gigantic-hound'],
      drills: [
        { drill: 'what-if', why: 'Find a stranger way into the same scene.' },
        { drill: 'sentence-surgery', why: 'Rework a first or last line until every word counts.' },
        { drill: 'beat-prose', why: 'Work out which beat should come first and which one last.' },
      ],
    },
    {
      id: 'pov', group: 'skill', title: 'Point of view and voice',
      line: 'Stay in one head, and let us hear how it talks to itself.',
      questions: [
        'Whose head are we in, and why theirs?',
        'What do they get wrong about what’s happening?',
        'What would only this person notice?',
        'What are they not admitting, even to themselves?',
        'How would they say this to their best friend?',
      ],
      reminders: [
        { say: 'Pick one head and stay there.', more: 'They can guess at what other people feel, from a look or a tone. They can’t know it.' },
        { say: 'Let the narration catch their voice.', more: 'You can drop “she thought” and leave the thought in the narration, in her words. The reader will know whose it is.', source: 'darwinfree' },
        { say: 'Take away the window.', more: '“She saw the door open” puts a pane of glass in front of us. “The door opened” doesn’t.' },
        { say: 'Move in and out on purpose.', more: 'Go close for the feeling, and step back to cover time. You don’t have to stay pressed against them on every line.' },
        { say: 'Give them opinions.', more: 'A neutral description belongs to nobody. A description with an attitude belongs to somebody.' },
        { say: 'Let them be wrong.', more: 'When we can see what they can’t, we lean in.' },
        { say: 'Match the comparisons to the life.', more: 'A baker, a cop and a witch each reach for different things when they say what something is like.' },
      ],
      sentences: [
        'Search for saw, heard, felt, noticed and realised. Cut the ones that only point at the thing.',
        'Turn a thought into a plain statement: “He was lying”, and not “She thought he was lying”.',
        'Use the words they’d use, even in the narration.',
        'In a moment of panic, let the grammar break a little.',
        'To check a close third-person scene, turn every “she” into “I”. Anything she couldn’t know will stand out.',
      ],
      fixes: [
        ['I keep slipping into someone else’s head.', 'Find the line where we know something they don’t. Turn it into something they can see or hear.'],
        ['All my narrators sound the same.', 'Give each one a habit: lists, jokes, short sentences, swearing, food. Write a page using it too much, then ease off.'],
        ['It feels distant.', 'Cut three “she felt” phrases, and swap one for a thought with some attitude in it.'],
        ['There’s too much thinking.', 'Keep the thought that changes what they do next. Cut the ones that repeat what we’ve just seen.'],
        ['First person is all I, I, I.', 'Start sentences with what they’re looking at. The voice will do the work of the “I”.'],
      ],
      examples: ['emma-miserable', 'wallpaper-john'],
      drills: [
        { drill: 'pov-lens', why: 'Tell the same moment through different eyes.' },
        { drill: 'voice-match', why: 'Listen to how a voice you like is put together.' },
        { drill: 'interiority', why: 'Practise thoughts that sound like the person.' },
      ],
    },
    {
      id: 'world', group: 'skill', title: 'Explaining your world',
      line: 'Tell us what we need, when we need it, through someone who cares.',
      questions: [
        'What must the reader know for this scene to make sense?',
        'What can wait for another chapter?',
        'Who here doesn’t know it, and why do they need to?',
        'Which rule can I show by breaking it?',
        'What do ordinary people here believe that’s wrong?',
      ],
      reminders: [
        { say: 'Don’t unload it all at the start.', more: 'Too many new names and facts in the first pages and the reader is lost. They came for the story.', source: 'richardworld' },
        { say: 'Put it in a scene.', more: 'Let people move, talk and want things while we learn it, instead of stopping to explain.', source: 'richarddump' },
        { say: 'Let someone ask.', more: 'One person who grew up with it and one who didn’t can cover a lot in a few lines. The question has to be one they’d really ask.', source: 'richarddump' },
        { say: 'Sprinkle it.', more: 'A fact here and a fact there, each one next to the moment it matters.', source: 'richarddump' },
        { say: 'Show the price of the magic.', more: 'We remember a rule when somebody pays for it.' },
        { say: 'Let people disagree.', more: 'Two characters arguing about how the magic works are more fun than one who’s right.' },
        { say: 'Trust us for a page.', more: 'We can wait to understand a word if the people using it know what they mean.' },
      ],
      sentences: [
        'Put the strange word next to a very ordinary one.',
        'Explain in half a sentence, in the narrator’s voice, and keep moving.',
        'Compare the magic to something from a kitchen or a petrol station.',
        'Let a character be bored by the thing that amazes us.',
        'If a paragraph has three new names in it, take out two.',
      ],
      fixes: [
        ['It’s an info dump.', 'Underline what this scene can’t work without. Move the rest to a page of notes and see if you miss it.'],
        ['They’re telling each other things they both know.', 'Bring in someone who doesn’t know, or make it an argument about what it means.'],
        ['The reader is lost.', 'Say one thing plainly, early on: who is dangerous, and why. Everything else can be vague for a while.'],
        ['My magic feels random.', 'Write its limit on a sticky note. Make somebody run into that limit in this scene.'],
        ['It sounds like an encyclopedia.', 'Add the narrator’s opinion. A fact with some contempt or longing in it is characterization.'],
      ],
      examples: ['first-laugh', 'morlock-doubts'],
      drills: [
        { drill: 'dialogue-spar', why: 'Get a fact across in the middle of an argument.' },
        { drill: 'metaphor-forge', why: 'Explain something strange with something familiar.' },
        { drill: 'sentence-surgery', why: 'Fit the explanation into half a line.' },
      ],
    },
  ]

  const guide = id => GUIDES.find(g => g.id === id) || null

  /* Packs: sets of exercises, annotated examples or both, which the writer imports as a JSON file. They live only in the
   * library (Style Lab/.craft), never in this repo, because they usually come from a book.
   *   { quillCraft: 1, id, title, author, exercises: [
   *     { id, title, chapter, page, aim, guides: [guide ids], parts: [
   *       { title, task, words, subject, ask: [questions], optional }] }],
   *     examples: [{ id, author, work, where, text, guides: [guide ids], notes: [{ at, note }] }] }
   * An example has the same shape as PASSAGES, and each `at` must be words from its text.
   * checkPack returns { ok, pack } with only the fields above, or { ok: false, error }.
   */
  const PACK_ID = /^[a-z0-9][a-z0-9-]{0,59}$/
  const LINE = 200, TEXT = 4000, MOST = 200, FEW = 12

  function checkPack(data) {
    const fail = error => { throw new Error(error) }
    const text = (value, where, { most = LINE, need = false, line = true } = {}) => {
      if (value === undefined || value === null) value = ''
      if (typeof value === 'number') value = String(value)
      if (typeof value !== 'string') fail(`${where} should be text.`)
      const clean = (line ? value.replace(/\s+/g, ' ') : value.replace(/\r\n?/g, '\n')).trim()
      if (need && !clean) fail(`${where} is missing.`)
      if (clean.length > most) fail(`${where} is too long (${most} characters at most).`)
      return clean
    }
    const list = (value, where, most, need = false) => {
      if (value === undefined && !need) return []
      if (!Array.isArray(value)) fail(`${where} should be a list.`)
      if (need && !value.length) fail(`${where} is empty.`)
      if (value.length > most) fail(`${where} is too long (${most} at most).`)
      return value
    }
    const object = (value, where) => (value && typeof value === 'object' && !Array.isArray(value) ? value : fail(`${where} isn’t something Quill can read.`))
    const newId = (value, where, used) => {
      if (typeof value !== 'string' || !PACK_ID.test(value)) fail(`${where} needs an id of small letters, numbers and hyphens.`)
      if (used.has(value)) fail(`Two entries have the id “${value}”.`)
      used.add(value)
      return value
    }
    try {
      if (!data || typeof data !== 'object' || data.quillCraft !== 1) fail('This isn’t a file made for Craft.')
      const used = new Set()
      const pack = {
        quillCraft: 1,
        id: newId(data.id, 'The set', new Set()),
        title: text(data.title, 'The set’s title', { need: true }),
        author: text(data.author, 'The author'),
      }
      pack.exercises = list(data.exercises, 'The list of exercises', MOST).map((raw, i) => {
        const ex = object(raw, `Exercise ${i + 1}`)
        const where = `Exercise ${i + 1}`
        return {
          id: newId(ex.id, where, used),
          title: text(ex.title, `${where}’s title`, { need: true }),
          chapter: text(ex.chapter, `${where}’s chapter`),
          page: text(ex.page, `${where}’s page`),
          aim: text(ex.aim, `${where}’s aim`, { most: TEXT }),
          guides: [...new Set(list(ex.guides, `${where}’s guides`, FEW).filter(guide))],
          parts: list(ex.parts, `${where}’s parts`, FEW, true).map((rawPart, j) => {
            const at = `${where}, part ${j + 1}`
            const part = object(rawPart, at)
            return {
              title: text(part.title, `${at}: the title`),
              task: text(part.task, `${at}: the task`, { most: TEXT, need: true, line: false }),
              words: text(part.words, `${at}: the length`),
              subject: text(part.subject, `${at}: the subject`, { most: TEXT }),
              ask: list(part.ask, `${at}: the questions`, FEW).map(q => text(q, `${at}: a question`, { most: 600, need: true })),
              optional: part.optional === true,
            }
          }),
        }
      })
      pack.examples = list(data.examples, 'The list of examples', MOST).map((raw, i) => {
        const where = `Example ${i + 1}`
        const p = object(raw, where)
        const example = {
          id: newId(p.id, where, used),
          author: text(p.author, `${where}’s author`, { need: true }),
          work: text(p.work, `${where}’s book`, { need: true }),
          where: text(p.where, `${where}’s place in the book`),
          text: text(p.text, `${where}’s passage`, { most: TEXT, need: true, line: false }),
          guides: [...new Set(list(p.guides, `${where}’s guides`, FEW).filter(guide))],
        }
        if (!example.guides.length) fail(`${where} doesn’t name a guide to go in.`)
        example.notes = list(p.notes, `${where}’s notes`, FEW).map((rawNote, j) => {
          const at = `${where}, note ${j + 1}`
          const n = object(rawNote, at)
          const quoted = text(n.at, `${at}: the words it’s about`, { most: 600, need: true })
          if (!example.text.replace(/\s+/g, ' ').includes(quoted)) fail(`${at} quotes words that aren’t in the passage.`)
          return { at: quoted, note: text(n.note, `${at}: the note`, { most: 1000, need: true }) }
        })
        return example
      })
      if (!pack.exercises.length && !pack.examples.length) fail('There are no exercises or examples in this file.')
      return { ok: true, pack }
    } catch (error) { return { ok: false, error: error.message } }
  }

  return { GUIDES, SOURCES, PASSAGES, PACK_ID, guide, checkPack }
})
