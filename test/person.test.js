import assert from "node:assert/strict";
import { test } from "node:test";
import { asksHim, howItWent, isSerious, mayAskHim, nameAtOnce, nameIn, notSent, person, personIn } from "../server/person.js";
import { hello } from "../shared/hello.js";
import { isSurelySerious } from "../shared/serious.js";

test("he names a person the way a friend would", () => {
  const names = {
    aunt: "your aunt", "my aunt": "your aunt", femi: "Femi", Tunde: "Tunde", "Old Boss": "your old boss", "mr bello": "Mr Bello", "best friend": "your best friend", "old maths teacher": "your old maths teacher", ant: "your aunt", bos: "your boss", "elder sista": "your elder sister", Ant: "Ant", "upstairs neighbour": "your upstairs neighbour",
    "friend's mum": "your friend's mum", "Ada's mum": "Ada's mum", "ada from work": "Ada from work", "girl from Spanish class": "the girl from Spanish class",
    "the new guy": "the new guy", "bus driver": "the bus driver", "my guy": "your guy", guy: "the guy", "her friend": "her friend", "to my mum": "your mum", "i think my boss.": "your boss", "your brother": "your brother",
    "the girl from Spanish class": "the girl from Spanish class", "Amy Stone": "Amy Stone", "ọlá": "Ọlá",
  };
  for (const [name, label] of Object.entries(names)) assert.equal(person(name)?.label, label, name);
});

test("a name that was made once stays the same when it is read again", () => {
  for (const name of ["aunt", "femi", "my guy", "girl from Spanish class", "Ada's mum", "best friend", "mr bello", "her friend"]) {
    const { label, word } = person(name);
    assert.deepEqual(person(label, word), { label, word });
  }
});

test("an AI gives only the name, their own text says whose person it is", () => {
  assert.equal(person("guy", "he", "THEIR FIRST TEXT:\nmy guy borrow my generator").label, "your guy");
  assert.equal(person("guy", "he", "THEIR FIRST TEXT:\na guy in my street").label, "the guy");
});

test("she, he or they: only if somebody can know it", () => {
  const word = (name, said) => person(name, said).word;
  assert.deepEqual([word("aunt"), word("brother", "she"), word("mr bello"), word("Mrs Ade"), word("femi"), word("femi", "he"), word("boss", "she"), word("boss", "nonsense")], ["she", "he", "he", "she", "they", "he", "she", "they"]);
  assert.deepEqual([hello(person("parents")), hello(person("aunt"))], ["How are your parents?", "How is your aunt?"]);
});

test("what can't be a person is nobody", () => {
  for (const name of ["", "  ", undefined, null, 7, "him", "her", "nobody", "idk", "no one", "i don't know", "not sure", "me", "test", "<b>", "0803 123 4567", "ada(at)work", "a very long sentence about somebody who is not named here", "x".repeat(60)]) assert.equal(person(name), null, String(name));
});

test("without an AI he finds one clear person, or asks", () => {
  const found = (text) => personIn(text)?.label ?? null;
  assert.equal(found("i never thanked my aunt. she fed me for months"), "your aunt");
  assert.equal(found("my old boss was right and i never said it"), "your old boss");
  assert.equal(found("i nevr thankd my ant for lettin me stay"), "your aunt");
  assert.equal(found("my elder sista dey vex"), "your elder sister");
  const more = {
    "it's my mum's birthday": "your mum", "i forgot my best friends birthday last week": "your best friend", "i broke my sister's phone": "your sister", "i can't go to my cousin's wedding": "your cousin",
    "i want to apologise to my ex. it ended badly": "your ex", "i miss my ex": "your ex", "i want to thank the nurse who looked after my baby": "your nurse", "thank the bus driver that waited for my mum": "the bus driver",
  };
  for (const [text, label] of Object.entries(more)) assert.equal(found(text), label, text);
  for (const text of ["my mum died", "i lost my dad in may", "my brother and my sister fight", "my ex blocked me", "sorry i forgot", "", "my phone is dead"]) assert.equal(found(text), null, text);
});

test("my friend tolu is Tolu, and my friend so much is nobody new", () => {
  const found = (text) => personIn(text)?.label ?? null;
  const names = { "i borrowed 50k from my friend tolu in june": "Tolu", "i miss my friend ada": "Ada", "my friend james and i fought": "James", "my cousin dapo owes me 20k": "Dapo", "my friend emily moved to spain": "Emily", "my sister Amaka is getting married": "Amaka", "my friend ahmed": "Ahmed" };
  for (const [text, label] of Object.entries(names)) assert.equal(found(text), label, text);
  for (const text of ["i miss my friend so much", "i miss my friend badly", "my friend helped me move", "i want to thank my friend for the ride", "i owe my friend money", "my friend and i", "my friend really helped me", "my friend never called me", "i never told my friend thank you", "my friend. i said horrible things", "my friend is angry"]) assert.equal(found(text), "your friend", text);
  assert.deepEqual(personIn("my sister amaka is getting married").word, "she");
});

test("people that he didn't know before 1 January, without an AI", () => {
  const found = (text) => personIn(text)?.label ?? null;
  const people = {
    "i need to tell my landlord the rent will be late": "your landlord", "sorry i'm late, tell my sister": "your sister", "my friend lost her baby and i haven't said anything": "your friend", "i want to ask my crush out": "your crush",
    "my team leader took credit for my work": "your team leader", "i wan tell my guy say i no fit come": "your guy", "my brother in law is in prison": "your brother in law", "i ruined my best friends surprise party": "your best friend",
    "the girl i met on the train": "the girl", "i was mean to a girl in school": "the girl", ada: "Ada", "Tolu.": "Tolu",
  };
  for (const [text, label] of Object.entries(people)) assert.equal(found(text), label, text);
  for (const text of ["my late dad", "i lost my mum", "test", "money", "sorry", "hello", "help", "idk", "debt", "this is my one chance"]) assert.equal(found(text), null, text);
});

test("a reason, a thing, a verb or a helpful friend is never the person", () => {
  const found = (text) => personIn(text)?.label ?? null;
  const people = {
    "my ex boyfriend still texts me and i want him to stop": "your ex boyfriend", "im not going to my cousins wedding bc of my ex": "your cousin", "i laughed when my friend fell and now he's hurt": "your friend",
    "i broke my friend phone and i haven't told him": "your friend", "our neighbour's dog barks all night": "your neighbour", "one of my friends borrowed my camera": "your friend", "a friend from school keeps asking me for money": "your friend",
    "the barber messed up my hair": "the barber", "need to remind a client to pay the invoice": "your client", "want to thank the stranger who found my wallet": "the stranger", "i ghosted a girl i was dating": "the girl",
    "say no to my friend's business idea": "your friend", "i never thanked the nurses who took care of my dad": "your nurses", "mum im sorry i didnt call": "your mum", "Hey Tunde, sorry for yesterday": "Tunde", "write to my old school friend marta": "Marta",
    "my teenage daughter wont speak to me": "your daughter", "i said i'd help my friend move and i forgot": "your friend", "telling a friend i can't be her bridesmaid": "your friend", "i want to say hi to an old friend from school": "your old friend", "my son is being bullied and i want to write to his teacher": "his teacher",
    "i want to tell my two sisters that i'm moving": "your two sisters", "my brothers never call me": "your brothers", "my sisters husband was rude to me": "your sister's husband", "my friends mum cooked for me": "your friend's mum", "my kids teacher is strict": "your kid's teacher", "my sisters wedding": "your sister",
    "my friend's mother died": "your friend", "i miss my baby sister": "your baby sister", "i want to tell my mentor that i got promoted": "your mentor", "wan tell my babe say i no fit come": "your babe", "i'm stressed because of my boss": "your boss",
  };
  for (const [text, label] of Object.entries(people)) assert.equal(found(text), label, text);
  for (const text of ["hey there, sorry", "hi guys, can you help", "hello friend, i have a problem", "a friend told me to be honest", "the teacher said i should write", "my mother died", "we lost touch after she got married"]) assert.equal(found(text), null, text);
});

test("every way to answer “Who would you like to tell?”", () => {
  const said = (text) => nameAtOnce(text) ?? nameIn(text);
  const answers = { "my brother tunde": ["Tunde", "he"], "my two sisters": ["your two sisters", "they"], "mum and dad": ["your mum and dad", "they"], "both my parents": ["your parents", "they"], "ada and tunde": ["Ada and Tunde", "they"], "my prof": ["your prof", "they"], "this guy": ["the guy", "he"], "to ada": ["Ada", "they"], "my boss i think": ["your boss", "they"] };
  for (const [text, [label, word]] of Object.entries(answers)) assert.deepEqual(said(text), { label, word }, text);
  for (const text of ["it's a secret", "nobody", "me", "everyone", "why do you ask", "her", "idk"]) assert.equal(said(text), null, text);
  assert.deepEqual(["your two sisters", "your mum and dad", "Ada and Tunde", "your sister"].map((label) => hello({ label })), ["How are your two sisters?", "How are your mum and dad?", "How are Ada and Tunde?", "How is your sister?"]);
  assert.equal(personIn("i need to tell my mum and dad that i failed").label, "your parents");
});

test("somebody asked them out, and they don't say who: then it is that person", () => {
  const found = (text) => personIn(text)?.label ?? null;
  const said = { "a guy asked me out and i want to say no": "the guy", "this guy at work asked me out": "the guy", "someone asked me out": "that person", "i want to say no to a proposal": "that person", "he wants to date me and i don't": "that person", "a boy in my class likes me but i don't like him back": "the boy", "i want to reject a proposal from tunde": "Tunde" };
  for (const [text, label] of Object.entries(said)) assert.equal(found(text), label, text);
  assert.deepEqual(person("that person"), { label: "that person", word: "they" });
});

test("asked for a name without an AI, he takes a name and never a sentence", () => {
  const found = (text) => nameIn(text)?.label ?? null;
  assert.equal(found("ada"), "Ada");
  assert.equal(found("maybe my brother"), "your brother");
  assert.equal(found("ok fine. its my sister, she lives in kano"), "your sister");
  for (const text of ["that im here", "sorry it took so long", "make e bring am back", "late", "idk", "it was me", "nobody really", "yes"]) assert.equal(found(text), null, text);
});

test("without an AI he knows if the last message is still not sent", () => {
  for (const text of ["i didnt send it", "Not yet", "haven’t sent it", "i never send am", "i could not do it", "not sent"]) assert.equal(notSent(text), true, text);
  for (const text of ["no answer yet", "he didn't write back", "good", "sent it, he is happy", "she hasn't answered", ""]) assert.equal(notSent(text), false, text);
});

test("he notices that they want him to write it", () => {
  for (const text of ["write it for me", "can you write it", "Just write it", "abeg write am for me", "help me write it", "draft a message to my boss", "pls write something nice for my mum", "write me a text for femi", "idk you write it", "can u draft smth", "make it sound nice", "you do it"]) assert.equal(asksHim(text), true, text);
  for (const text of ["i need to write it but i cant", "she wrote it for me last year", "i should write a letter to her", "i never write back", "thank you for the letter", "i made it", "he wrote me something horrible", "i don't want to make it awkward", "i can't make it on saturday", "i want to make it up to her", ""]) assert.equal(asksHim(text), false, text);
});

test("an AI alone can't decide that they asked him: there has to be a word for it", () => {
  for (const text of ["i dont know what to say", "that i cant come this week", "she fed me for months", "sorry", ""]) assert.equal(mayAskHim(text), false, text);
  for (const text of ["what should i say to him", "help me with a text for my mum", "u do it for me", "can you maybe suggest something", "draft smth"]) assert.equal(mayAskHim(text), true, text);
});

test("death, danger and illness are serious even if an AI says they are not", () => {
  for (const text of ["my dad died", "she has cancer", "hes in hospital", "he hits me", "im so alone", "she had a stroke", "the funeral is friday", "he is in a coma", "dad had a heart attack", "she lost the baby", "my diabetes"]) assert.equal(isSerious(text), true, text);
  for (const text of ["i owe femi 40k", "i missed her birthday", "my boss wants me on saturday", "the diet is killing the mood", ""]) assert.equal(isSerious(text), text.includes("killing"), text);
  // Nobody writes "ill" here, and it is about that all the same.
  for (const text of ["my grandfather doesn't have much time and i want to visit", "i’m scared to see him weak", "my doctor asked me to call back", "the doctors gave her two months", "she only has weeks to live", "he is on life support", "my nan doesn't recognise me"]) assert.equal(isSurelySerious(text), true, text);
  for (const text of ["my boss doesn't have much time for me", "he doesn't have time", "i lived there for two months", "he needs a place to live", "i want to see him", "call me back", "i've never been good at this"]) assert.equal(isSurelySerious(text), false, text);
});

test("what they would say is not a name", () => {
  for (const text of ["sorry i disappeared", "Sorry I disappeared", "thank you", "i was wrong", "please wait", "because of the money", "didnt call"]) assert.equal(person(text), null, text);
  for (const text of ["girl from Spanish class", "Mama Ngozi", "Ada's mum", "old maths teacher", "neighbour with the dog", "Will", "Sam"]) assert.notEqual(person(text), null, text);
});

test("without an AI: names and “the coach” after words like “sorry to”, and never a word that is no person", () => {
  const found = (text) => personIn(text)?.label ?? null;
  const who = {
    "i want to say sorry to kasia. her mum died and i didnt even go to the funeral": "Kasia", "gotta tell the coach im quiting the team": "your coach", "i owe femi 40k and i keep avoiding him": "Femi",
    "i miss ada so much": "Ada", "i need to ask tunde for my money": "Tunde", "i never thanked aunty ngozi for the rice": "Aunty Ngozi", "thank mrs bello for not giving up": "Mrs Bello", "tell dad i failed": "your dad",
    "i want to say sorry to my friend kasia": "Kasia", "tell my wife what the doctor said": "your wife",
  };
  for (const [text, label] of Object.entries(who)) assert.equal(found(text), label, text);
  for (const text of ["i want to tell people the truth", "i owe money to the bank", "i want to write to her", "i want to tell everyone goodbye", "kasia died and i never said sorry to kasia", "i want to ask god for help", "i want to tell the world", "sorry to hear that", "i said no to rice", "sorry to bother you", "i want to go back to nigeria", "i need something to eat", "i miss home", "i owe a lot"]) assert.equal(found(text), null, text);
  assert.deepEqual([person("aunty ngozi").word, person("uncle sam").word, person("brother's wife").word, person("brother's boss").word], ["she", "he", "she", "they"]);
});

test("the answer to “Who would you like to tell?” may have more words after it", () => {
  const name = (text) => nameAtOnce(text)?.label ?? null;
  assert.deepEqual(["kasia?? i just said that", "the coach. can u read", "well, my sister", "her name is kasia", "my sister"].map(name), ["Kasia", "your coach", "your sister", "Kasia", "your sister"]);
  for (const text of ["no. leave me alone", "i told you already", "to be honest, nobody", "why do you ask?", "idk"]) assert.equal(name(text), null, text);
});

test("without an AI: how did it go? Only if they say it plainly", () => {
  const ways = {
    good: ["she called me right away, wasnt even mad", "he laughed. we are fine again", "good", "she cried and hugged me"], waiting: ["he read it. nothing back", "no answer yet", "she hasn't replied"],
    bad: ["she said no", "he blocked me", "he was angry"], unsent: ["i didnt send it", "not yet"], heard: ["no idea. ask him", "not good", "it was ok", "she is in hospital", "if only he called me"],
  };
  for (const [way, texts] of Object.entries(ways)) for (const text of texts) assert.equal(howItWent(text), way, text);
});

test("“i can write that myself” doesn't ask him for anything", () => {
  for (const text of ["idk i can write that myself", "i could just write it", "i will write it"]) assert.equal(asksHim(text), false, text);
});
