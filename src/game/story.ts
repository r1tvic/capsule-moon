import type { Scene } from './types';

export const SCENES: Record<string, Scene> = {
  prologue: { id: 'prologue', title: 'The key', lines: [
    { t: 'Nineteen floors up, above the last lift stop, there is a night market.' },
    { t: 'There was, anyway. Tonight the stalls are shut and the lanterns are lit for nobody. In the middle of the roof stands a capsule machine as tall as a bus.' },
    { t: 'Above it hangs the moon. It is, if you look properly, the same shape as what the machine sells. It has not moved in eleven days.' },
    { t: 'In your hand: a brass crank key, and a note from the last caretaker. "Sorry about this. It still turns if you\'re kind to it."', pick: [
      { t: 'Put the key in the machine', reply: [{ t: 'It fits as if it had been waiting. Somewhere inside, something round rolls over in its sleep.' }] },
      { t: 'Read the note again', reply: [{ t: 'There is one more line on the back. "Don\'t let it get quiet."' }, { t: 'You put the key in the machine.' }] },
    ] },
    { t: 'All that\'s left to do is turn it.' },
  ] },
  s11: { id: 's11', title: 'First night on the job', lines: [
    { who: 'hina', m: 'happy', t: 'So you\'re the caretaker! What do you take care of?' },
    { name: 'You', t: 'The machine, I think. And the lights.' },
    { who: 'hina', m: 'shock', t: 'Oh. Then you should know something is eating the lights.' },
    { t: 'She\'s right. At the far end of the lane two soft shapes are nibbling along the string of bulbs. Where they\'ve been, there is no light. There\'s no sound either.' },
    { who: 'toma', m: 'angry', t: 'Hey! We don\'t do unpaid tasting up here!' },
    { t: 'His shout goes out like a match. You see his mouth move, and hear nothing at all.', pick: [
      { t: 'Clap your hands, loudly', reply: [{ t: 'The nearest shape flinches. A crack runs up its side, thin and bright.' }, { who: 'toma', m: 'joy', t: 'Ha! They\'ve got shells! Crack \'em and they\'re just steam!' }] },
      { t: 'Wave everyone forward', reply: [{ who: 'hina', m: 'joy', t: 'Is that the signal? I\'m going to say that\'s the signal!' }] },
    ] },
  ] },
  s13: { id: 's13', title: 'Drawn to it', sky: 'dusk', lines: [
    { who: 'toma', m: 'calm', t: 'Word is they\'re called the Hush. My gran used to say they came when a street forgot how to be noisy.' },
    { who: 'hina', m: 'sad', t: 'Streets can forget that?' },
    { who: 'toma', m: 'sad', t: 'One shop shuts. Then the one beside it. Nobody notices the last one.' },
    { t: 'Something papery beats against the lantern over your heads. Then something else does. They are not small.' },
    { name: 'You', t: 'Those moths are carrying lamps.' },
    { who: 'hina', m: 'shock', t: 'Those moths are carrying OUR lamps!' },
  ] },
  s16: { id: 's16', title: 'The Shush', sky: 'red', lines: [
    { t: 'It is waiting by the stairwell, taller than the door it came through. It wears half-moon spectacles and no expression at all, only one long finger, held politely to its lips.' },
    { t: 'The griddle stops hissing. The sign stops buzzing. You can no longer hear your own coat.' },
    { t: 'It writes, on the wet floor, with its foot: YOU HAVE ALL BEEN VERY LOUD.' },
    { who: 'toma', m: 'sly', t: '(He holds up a ladle. He bangs it on a pan. Nothing. He keeps banging it.)' },
    { t: 'He keeps going. Ten times, twenty. On the twenty-first, very far away, you hear: tink.', pick: [
      { t: 'Bang a pan too', reply: [{ t: 'Tink. Tink-tink. Down the lane, someone starts shaking a crate of soda bottles. The finger trembles.' }] },
      { t: 'Shout your own name', reply: [{ t: 'It comes out as a whisper. But it comes out. The finger trembles.' }] },
    ] },
  ] },
  s16b: { id: 's16b', title: 'The Shush, after', sky: 'night', lines: [
    { t: 'It folds up like a coat falling off a hook. All at once the roof is unbearably, wonderfully loud.' },
    { who: 'toma', m: 'joy', t: 'I\'ve burnt forty octopus balls and I have never been happier!' },
    { t: 'Overhead there is a sound like a very old gear thinking it over. The moon turns. Only by a finger\'s width.' },
    { who: 'hina', m: 'shock', t: 'It moved! You all saw it move!' },
    { t: 'Where the Shush stood there is one glass jar with a label: DOORBELL, 3RD FLOOR, WED. You open it. Somewhere below, a door goes ding-dong, eleven days late.' },
    { name: 'You', t: 'There are more of these jars somewhere.' },
  ] },
  s21: { id: 's21', title: 'Over the gap', sky: 'dusk', lines: [
    { who: 'hina', m: 'happy', t: 'Okay. So. The jars came from that way. Three roofs, one gap, tiny bit of falling.' },
    { who: 'toma', m: 'shock', t: 'Define tiny.' },
    { who: 'hina', m: 'sly', t: 'I\'ve only done it twice, and one of those I landed.' },
    { name: 'You', t: 'Is there a door?' },
    { who: 'hina', m: 'shock', t: '...There might be a door.' },
    { t: 'There is a door. Behind it, stairs, and at the bottom of the stairs a street you know well. It looks the same as always. It sounds like a photograph.' },
  ] },
  s24: { id: 's24', title: 'The second Shush', sky: 'red', lines: [
    { t: 'The jars are stacked to the ceiling. BABY LAUGHING, BUS 14. RAIN ON TIN, AUGUST. SOMEONE HUMMING, THINKS SHE IS ALONE.' },
    { who: 'toma', m: 'sad', t: 'They didn\'t eat these. They kept them. They\'re... labelled.' },
    { who: 'hina', m: 'sad', t: 'It\'s like my marbles.' },
    { t: 'In the doorway: a finger, raised. This one has been crying. The label it is holding is blank.', pick: [
      { t: 'Ask what it was going to write', reply: [{ t: 'It thinks for a long time. Then it writes: I ONLY WANTED TO HEAR IT AGAIN.' }, { t: 'Then it remembers what it is, and the lights go out.' }] },
      { t: 'Reach for a jar', reply: [{ t: 'The lights go out before your hand gets there.' }] },
    ] },
  ] },
  s26: { id: 's26', title: 'The Long Quiet', sky: 'deep', lines: [
    { t: 'The harbour is flat as a plate. No gulls, no rope against masts. Out past the lamps the water rises, and goes on rising, and has an eye.' },
    { t: 'You can see them through its side: the lights of every shop that closed, still on, drifting.' },
    { who: 'toma', m: 'shock', t: 'That\'s Gran\'s sign. That\'s Gran\'s sign in there.' },
    { t: 'It isn\'t angry. It is only very big, and very full, and nobody has ever told it to stop.' },
    { who: 'hina', m: 'angry', t: 'Then we tell it. LOUD. On three. Caretaker, you count.', pick: [
      { t: 'One, two, three', reply: [{ t: 'It is the loudest thing you have ever done.' }] },
      { t: 'Just go on one', reply: [{ who: 'hina', m: 'joy', t: 'YES. That\'s my kind of counting!' }] },
    ] },
  ] },
  s26b: { id: 's26b', title: 'The Long Quiet, after', sky: 'dusk', lines: [
    { t: 'It opens its mouth, and what comes out is a Tuesday. Buses. Frying. Somebody practising the trumpet, badly. Eleven years of it, all at once, rolling up from the harbour and over the roofs.' },
    { t: 'When it has finished it is no bigger than a pillow. It looks embarrassed. Toma gives it an octopus ball.' },
    { who: 'toma', m: 'happy', t: 'Sign\'s going back up tomorrow. You\'re all invited. I\'ll need someone to do the dishes.' },
    { t: 'Behind you, with a long and satisfied click, the moon finishes its turn.' },
    { who: 'hina', m: 'joy', t: 'So is that it? Did we win? Are we done?' },
    { t: 'Down the stairwell comes the sound of feet. A lot of feet. Someone is asking if this is where the market is.', pick: [
      { t: '"We\'re open."', reply: [{ t: 'And the lanterns, one after another, all the way down the lane, come on.' }] },
      { t: '"Mind the last step."', reply: [{ t: 'Nobody does. The laugh goes all the way down to the street.' }] },
    ] },
  ] },
  r1: { id: 'r1', title: 'The reading room', sky: 'red', lines: [
    { t: 'The bridge ends at a reading room. Every shelf goes up past where the lamps can reach, and every shelf is full of jars.' },
    { who: 'hina', m: 'shock', t: 'KETTLE, FLAT 9. Skipping rope, summer. Somebody saying "I\'m home". There must be thousands.' },
    { who: 'toma', m: 'sad', t: 'So this is where it all goes.' },
    { t: 'At the front desk something very tall turns a page. It wears half-moon spectacles, and it has been expecting you, and it would like you to use your indoor voices.' },
    { name: 'You', t: 'These aren\'t yours to lend.', pick: [
      { t: 'Ring the little bell on the desk', reply: [{ t: 'Ding. It is the rudest sound anyone has made in here for years. The book slams shut.' }] },
      { t: 'Ask for your own voice back', reply: [{ t: 'It looks you up. It finds the card. Then, slowly, it tears the card in half.' }] },
    ] },
  ] },
  r1b: { id: 'r1b', title: 'Overdue', sky: 'night', lines: [
    { t: 'One by one the lids lift. A thousand kettles, nine hundred doorbells, one enormous sneeze.' },
    { who: 'hina', m: 'joy', t: 'It sounds like EVERYBODY!' },
    { who: 'toma', m: 'happy', t: 'That\'s my street. That\'s my actual street, that is.' },
    { t: 'On the desk lies the lending book. Only one name has ever borrowed anything: a single line, in water, all the way down the last page.' },
    { name: 'You', t: 'It says "harbour".' },
    { t: 'Behind the market, at the top of the pier, a gate that has been shut all your life swings open by itself.' },
  ] },
  r2: { id: 'r2', title: 'The last lantern', sky: 'dusk', lines: [
    { t: 'The last lantern catches. The light runs back up the pier, over the market, along every cable and bridge and washing line, until there isn\'t a dark roof left.' },
    { who: 'hina', m: 'joy', t: 'Look at it! Look at ALL of it! We did that! With our legs!' },
    { who: 'toma', m: 'happy', t: 'Best view in the city, and it smells of fish. Perfect.' },
    { t: 'In the shallows something the size of a pillow blows one small, hopeful bubble.', pick: [
      { t: 'Wave at it', reply: [{ t: 'It waves back. It has to use its whole self to do it.' }] },
      { t: 'Shout goodnight', reply: [{ t: 'The whole city shouts it back at you, a little out of time.' }] },
    ] },
  ] },
};

// Two short episodes per keeper, unlocked by bond level 2 and 4.
const two = (id: string, a: [string, Scene['lines']], b: [string, Scene['lines']]): [string, Scene[]] => [id, [{ id: `${id}1`, title: a[0], lines: a[1] }, { id: `${id}2`, title: b[0], lines: b[1] }]];
export const BONDS: Record<string, Scene[]> = Object.fromEntries([
  two('kohaku', ['Hold this end', [
    { who: 'kohaku', m: 'happy', t: 'Right. You hold the tube, I light the tube, we both leave the tube. Easy.' },
    { t: 'It fizzles. It goes on fizzling. She looks at it the way people look at trains they\'ve missed.' },
    { who: 'kohaku', m: 'sad', t: 'My dad\'s never fizzled. Not once in thirty shows. He never says so. He just goes very encouraging.', pick: [
      { t: 'What colour was it meant to be?', reply: [{ who: 'kohaku', m: 'shock', t: 'Oh! Green. Not leaf green, traffic light green. The kind that means go.' }, { who: 'kohaku', m: 'happy', t: '...Nobody asks that. They ask how loud.' }] },
      { t: 'Encouraging is worse than shouting', reply: [{ who: 'kohaku', m: 'joy', t: 'SO much worse! Thank you! I\'ve been saying that for years!' }] },
    ] },
    { who: 'kohaku', m: 'sly', t: 'Again tomorrow? Bring sleeves you don\'t love.' },
  ]], ['Traffic light green', [
    { t: 'She has made you stand by the water tank with your eyes shut. It has been four minutes.' },
    { who: 'kohaku', m: 'calm', t: 'Okay. Don\'t open them till you hear it. If you don\'t hear it, also don\'t open them.' },
    { t: 'You hear it: a thump you feel in your ribs, a long climb, a breath of nothing.' },
    { who: 'kohaku', m: 'shock', t: 'NOW, now, now, look!' },
    { t: 'The whole roof goes green. Her face, the tank, your own hands. The kind that means go.', pick: [
      { t: 'Look at the sky', reply: [{ t: 'It hangs there one full second longer than it should, the way hers always do.' }] },
      { t: 'Look at her looking at it', reply: [{ t: 'She\'s counting under her breath. At "one" she stops, and just grins at it.' }] },
    ] },
    { who: 'kohaku', m: 'joy', t: 'I\'m sending Dad a photo. No words. He can go encouraging about THAT.' },
  ]]),
  two('sorane', ['Wrong on purpose', [
    { t: 'Her table is covered in star charts. Every one has a neat red line through it.' },
    { who: 'sorane', m: 'calm', t: 'Eleven years of work. All incorrect since the ninth. Would you like one? They make excellent wrapping paper.' },
    { name: 'You', t: 'Doesn\'t that bother you?', pick: [
      { t: 'Wait for the real answer', reply: [{ t: 'She caps her pen. Uncaps it.' }, { who: 'sorane', m: 'sad', t: 'On the first night I lay on the observatory floor until morning. On the second I realised nobody alive had ever seen this sky before. So I got up.' }] },
      { t: 'Take a chart, carefully', reply: [{ who: 'sorane', m: 'shy', t: 'That one is from my first year. The handwriting is dreadful. ...Do keep it flat.' }] },
    ] },
    { who: 'sorane', m: 'sly', t: 'You blinked twice during that. I\'ll allow it.' },
  ]], ['A name for it', [
    { who: 'sorane', m: 'calm', t: 'There. Left of the antenna. It wasn\'t there last month.' },
    { t: 'You would not have seen it. A small star, a little pinker than the rest.' },
    { who: 'sorane', m: 'shy', t: 'The rule is that whoever records it proposes the name. I have written nine papers and I find I can\'t think of a single word.', pick: [
      { t: 'Suggest the name of the market', reply: [{ who: 'sorane', m: 'happy', t: 'So that wherever it goes it will know where it was seen from. Yes. That\'s very exact.' }] },
      { t: 'Suggest she take her time', reply: [{ who: 'sorane', m: 'happy', t: 'It has been travelling for four thousand years. I suppose it can wait for me to finish my tea.' }] },
    ] },
    { t: 'She writes something down and turns the page so you can\'t read it. She is smiling at the page.' },
  ]]),
  two('arare', ['Two-scoop problem', [
    { who: 'arare', m: 'calm', t: 'You\'re walking like somebody who had a meeting.' },
    { t: 'Before you can answer there is a bowl in your hands the size of your head.' },
    { who: 'arare', m: 'happy', t: 'Rule is, you can\'t talk about it until you hit the syrup at the bottom.' },
    { t: 'By the time you hit the syrup you have mostly forgotten.', pick: [
      { t: 'Is that the trick?', reply: [{ who: 'arare', m: 'sly', t: 'Shh. If people find out it\'s just sitting down for ten minutes, I\'m ruined.' }] },
      { t: 'Who makes one for you?', reply: [{ who: 'arare', m: 'shock', t: 'For me?' }, { who: 'arare', m: 'shy', t: '...Huh. Hang on. I need to go and think about that somewhere cold.' }] },
    ] },
  ]], ['Your turn behind the counter', [
    { t: 'She is asleep on a sack of sugar. There are fourteen people in the queue. The fourteenth is Suzu, who says she is only here to look.' },
    { t: 'You roll up your sleeves. The first one looks like a landslide. The fifth looks like food.' },
    { who: 'arare', m: 'shock', t: 'Nnh. What time... who\'s... did YOU do all these?', pick: [
      { t: 'Hand her the best one', reply: [{ who: 'arare', m: 'shy', t: 'It\'s lopsided.' }, { who: 'arare', m: 'joy', t: 'It\'s perfect. Two scoops. How did you know?' }] },
      { t: '"Go back to sleep."', reply: [{ who: 'arare', m: 'joy', t: 'Best boss. Best boss I ever had. Wake me when it\'s summer.' }] },
    ] },
  ]]),
  two('malli', ['Sit', [
    { who: 'malli', m: 'happy', t: 'Sit. No, there. Hold out your hands. Not like that, you\'re not being arrested.' },
    { t: 'A loop of thread goes round your fingers. Flowers appear on it, one after another, faster than you can see how.' },
    { who: 'malli', m: 'calm', t: 'You pull here, you cross here, you don\'t think. Thinking is how you get lumps.', pick: [
      { t: 'Try it', reply: [{ t: 'You get lumps.' }, { who: 'malli', m: 'joy', t: 'Oh, it\'s TERRIBLE. I love it. I\'m wearing it all night.' }] },
      { t: 'Ask who taught her', reply: [{ who: 'malli', m: 'sad', t: 'My grandmother. She\'d tie and I\'d hold the thread. I thought I was helping.' }, { who: 'malli', m: 'happy', t: 'I was seven before I noticed there was a hook on the wall for that.' }] },
    ] },
  ]], ['The one that didn\'t sell', [
    { t: 'Closing time. She\'s sitting beside a single garland, big as a lifebuoy, not looking at it.' },
    { who: 'malli', m: 'sad', t: 'A man ordered it for an anniversary. He rang to say never mind. That\'s all. "Never mind."' },
    { who: 'malli', m: 'sad', t: 'I\'m fine. I cried at a sandwich earlier. This is just the rest of it.', pick: [
      { t: 'Hang it on the machine', reply: [{ t: 'It fits exactly round the dome. By midnight people are queueing to take their picture with it.' }, { who: 'malli', m: 'joy', t: 'Look at that. It just had the wrong address.' }] },
      { t: 'Sit with her a while', reply: [{ t: 'So you do. The flowers open a little more as it gets darker. Neither of you says never mind.' }, { who: 'malli', m: 'happy', t: 'You\'ve eaten, haven\'t you? ...You haven\'t. I knew it. Up.' }] },
    ] },
  ]]),
  two('rin', ['Small pinch', [
    { who: 'rin', m: 'calm', t: 'That\'s Nine. That\'s Forty-One. The fat one is Eleven, don\'t let him tell you he hasn\'t eaten.' },
    { name: 'You', t: 'They\'re all numbers?' },
    { who: 'rin', m: 'shy', t: 'It\'s the order I caught them in. I don\'t do prizes. I just couldn\'t put them back.', pick: [
      { t: 'Where\'s One Hundred?', reply: [{ who: 'rin', m: 'angry', t: 'Still in the river. Being smug.' }, { who: 'rin', m: 'calm', t: '...I go and check on it, sometimes. That\'s all.' }] },
      { t: 'Feed Eleven anyway', reply: [{ who: 'rin', m: 'shock', t: 'Small pinch! SMALL... okay. Okay, that was actually small. Good.' }] },
    ] },
  ]], ['One hundred', [
    { t: 'The river, very early. She has a paper scoop in one hand and hasn\'t moved for twenty minutes.' },
    { who: 'rin', m: 'calm', t: 'There.' },
    { t: 'It is an ordinary goldfish, old and slightly faded. It comes right up to the scoop and stops there.' },
    { who: 'rin', m: 'shock', t: 'It\'s just. It\'s letting me.', pick: [
      { t: 'Say nothing', reply: [{ t: 'She lowers the scoop into the water, underneath it. Doesn\'t lift. After a while she takes the scoop away.' }] },
      { t: '"Your call."', reply: [{ who: 'rin', m: 'calm', t: 'Yeah.' }, { t: 'She puts the scoop in her pocket.' }] },
    ] },
    { who: 'rin', m: 'happy', t: 'Ninety-nine\'s a better number. More to say about it.' },
  ]]),
  two('jun', ['It\'s a good dot', [
    { t: 'He sets the cup down. In the middle of the foam there is a dot.' },
    { who: 'jun', m: 'calm', t: 'People want a swan. I spent four years making lifts stop at the right floor. I like things that say what they are.' },
    { name: 'You', t: 'What does the dot say?', pick: [
      { t: '"You are here"', reply: [{ who: 'jun', m: 'shock', t: '...Huh.' }, { who: 'jun', m: 'happy', t: 'I\'m going to have to put that on the cart now. I hate that. Thank you.' }] },
      { t: '"Coffee"', reply: [{ who: 'jun', m: 'joy', t: 'Finally. An engineer.' }] },
    ] },
  ]], ['Nineteen floors', [
    { t: 'You find him on the ninth-floor landing, sitting on the cart, listening to the lift go past.' },
    { who: 'jun', m: 'sad', t: 'That\'s mine, you know. The firmware. It\'s been running eight years. Not one person has ever thought about it.' },
    { who: 'jun', m: 'calm', t: 'That was meant to be the good part. If you did it right, nobody would know you were there.', pick: [
      { t: 'And now?', reply: [{ who: 'jun', m: 'shy', t: 'Now a woman comes at two every night and says "the usual." I nearly cried into the grinder.' }] },
      { t: 'Press the call button', reply: [{ t: 'The doors open, exactly level with the floor, without a sound. You applaud. It echoes all the way down.' }, { who: 'jun', m: 'joy', t: 'Stop. ...No, go on. One more floor.' }] },
    ] },
    { t: 'You take the lift up together, with the cart. It arrives on nineteen like a breath.' },
  ]]),
  two('suzu', ['The ledger', [
    { t: 'The ledger is open on the counter. There is a column for each stall. There is a column for you.' },
    { who: 'suzu', m: 'shock', t: 'That\'s not... that isn\'t takings. Give it here!' },
    { t: 'You\'ve already read it. "Caretaker: smiled, 3. Ate something, 0. Follow up."', pick: [
      { t: 'Three seems low', reply: [{ who: 'suzu', m: 'sly', t: 'I only count the real ones, darling. I\'m in sales. I can tell.' }] },
      { t: 'Who else do you do this for?', reply: [{ who: 'suzu', m: 'shy', t: '...Everybody. Kohaku\'s has a column for burns. Someone should be keeping track.' }] },
    ] },
    { who: 'suzu', m: 'angry', t: 'If you tell Arare hers says "nap, 6", I will raise your prices.' },
  ]], ['Night ten', [
    { t: 'The board goes up at closing. Tonight, for the first time in nine nights, the top name is not hers.' },
    { who: 'suzu', m: 'calm', t: 'Well! Good. Competition is healthy. I\'m thrilled. Look at me being thrilled.' },
    { t: 'She\'s folding the sash very small.', pick: [
      { t: 'Buy the last apple', reply: [{ who: 'suzu', m: 'sad', t: 'That won\'t change the board, it\'s after closing.' }, { name: 'You', t: 'I know. I just want one.' }, { who: 'suzu', m: 'shock', t: '...Oh.' }, { who: 'suzu', m: 'joy', t: 'Well then. Full price. I respect you too much.' }] },
      { t: 'Ask who won', reply: [{ who: 'suzu', m: 'shy', t: 'Toma. He put his little sister on the till. I taught her how to upsell.' }, { who: 'suzu', m: 'joy', t: 'So really, if you think about it, I won.' }] },
    ] },
  ]]),
  two('kaede', ['Written afterwards', [
    { who: 'kaede', m: 'sly', t: 'Draw one. Any one. No, not that one.' },
    { t: 'The slip says: YOU WILL BE TOLD NOT TO DRAW THIS.', pick: [
      { t: 'How do you do it?', reply: [{ who: 'kaede', m: 'calm', t: 'I pay attention, and I write quickly, and I have large sleeves.' }] },
      { t: 'Draw the other one', reply: [{ t: 'It says: SEE?' }, { who: 'kaede', m: 'joy', t: 'I\'ve waited two years for somebody to do that.' }] },
    ] },
    { who: 'kaede', m: 'calm', t: 'People don\'t want the future. They want somebody to have been thinking about them before they walked up.' },
  ]], ['A blank slip', [
    { t: 'The mask is on the table. It\'s the first time you have seen the side of his face that it covers. It\'s just a face. He looks tired.' },
    { who: 'kaede', m: 'sad', t: 'A girl asked me tonight if her mother would get better. I had the slip up my sleeve. I always have the slip.' },
    { who: 'kaede', m: 'sad', t: 'I gave her a blank one. I said it meant nobody had decided yet.', pick: [
      { t: 'That was the right one', reply: [{ who: 'kaede', m: 'shy', t: 'You\'d say that whatever I had done.' }, { name: 'You', t: 'No.' }, { who: 'kaede', m: 'happy', t: '...No. You wouldn\'t, would you.' }] },
      { t: 'Write one for him', reply: [{ t: 'You borrow the brush. Your handwriting is worse than his. He reads it for a long time.' }, { who: 'kaede', m: 'happy', t: '"Rest tomorrow." That\'s plagiarism, caretaker.' }] },
    ] },
  ]]),
  two('toma', ['The ginger thing', [
    { who: 'toma', m: 'happy', t: 'Okay, taste this. Now this. Which one\'s Gran\'s and which one\'s mine?' },
    { t: 'They taste exactly the same. He\'s watching your face like it\'s a scoreboard.', pick: [
      { t: '"I honestly can\'t tell."', reply: [{ who: 'toma', m: 'shock', t: 'Really? Really really?' }, { who: 'toma', m: 'joy', t: 'Six years! SIX YEARS I\'ve been trying to get that sentence!' }] },
      { t: '"The left one\'s better."', reply: [{ who: 'toma', m: 'shy', t: 'The left one\'s... that\'s mine. That one\'s mine.' }, { t: 'He turns round to check on a griddle that is switched off.' }] },
    ] },
  ]], ['Good for business', [
    { t: 'Slow night. He\'s cleaning a griddle that\'s already clean.' },
    { who: 'toma', m: 'sad', t: 'When Gran\'s place shut there wasn\'t a last day. It just got a bit quieter each week. I keep thinking I should have been louder.' },
    { t: 'From the stall opposite, somebody\'s radio starts up.', pick: [
      { t: 'Ask him to dance', reply: [{ who: 'toma', m: 'shock', t: 'It\'s bad for business! I\'ve got it in writing!' }, { t: 'It is, truly, awful dancing. By the second chorus there are eleven people watching. By the third they\'re hungry.' }] },
      { t: 'Turn the radio up', reply: [{ t: 'Kohaku whoops from across the lane. Somebody claps along, off the beat. It isn\'t a quiet night any more.' }] },
    ] },
    { who: 'toma', m: 'joy', t: 'Ha! Forty coming up! Who\'s hungry?' },
  ]]),
  two('hina', ['Early for somewhere else', [
    { who: 'hina', m: 'happy', t: 'You take the short way, I\'ll take the fun way, we\'ll see who gets there!' },
    { t: 'You get there. Then you wait. Then a pair of trainers appears, upside down, over the edge of the roof.' },
    { who: 'hina', m: 'shock', t: 'Hi. Small thing. Could you pull?', pick: [
      { t: 'Pull', reply: [{ who: 'hina', m: 'joy', t: 'See, that\'s why I like you. You didn\'t even do the sigh.' }] },
      { t: 'Do the sigh, then pull', reply: [{ who: 'hina', m: 'joy', t: 'There it is! Best sigh on this roof. Malli\'s is good, but yours has layers.' }] },
    ] },
  ]], ['Four hundred and thirteen', [
    { t: 'The top of the water tank. The whole city is down there, being loud. She\'s poured the marbles out on a towel.' },
    { who: 'hina', m: 'calm', t: 'Every one\'s a delivery. This was the hospital. This was the wedding. This one was a man on a roof who didn\'t want soda. He just didn\'t want to be by himself up there.' },
    { who: 'hina', m: 'shy', t: 'I stayed till it got light. We counted buses. He sends me a postcard at New Year.', pick: [
      { t: '"You\'re not really early for anywhere, are you?"', reply: [{ who: 'hina', m: 'happy', t: 'Nah. I just don\'t like people waiting.' }] },
      { t: 'Ask which marble is tonight', reply: [{ t: 'She digs in her pocket and holds one out. It has a swirl in it the colour of the lanterns.' }, { who: 'hina', m: 'joy', t: 'This one. You hold on to it. That\'s how you know you have to come back up.' }] },
    ] },
  ]]),
]);
