export type Customer = {
  name: string
  attempt: string
  line: string
}

export type Day = {
  password: string
  customers: Customer[]
}

export const DAYS: Day[] = [
  {
    password: 'nightshift',
    customers: [
      { name: 'Theo', attempt: 'knightshift', line: "It's 'knight' like the chess piece, right? It keeps saying no." },
      { name: 'Priya', attempt: 'night shift', line: 'I put a space in. Like a normal person.' },
      { name: 'Marcus', attempt: 'nightshfit', line: 'I type fast. Maybe too fast.' },
      { name: 'June', attempt: 'nlghtshift', line: 'I swear I typed exactly what the sign says.' },
      { name: 'Harold', attempt: 'NightShift', line: 'I capitalised it. Out of respect.' },
      { name: 'Sky', attempt: 'dayshift', line: "I work days, so I figured it'd be dayshift for me." },
    ],
  },
  {
    password: 'duckhunt',
    customers: [
      { name: 'Bea', attempt: 'goosehunt', line: 'Duck, goose... same bird energy, no?' },
      { name: 'Omar', attempt: 'duckhuntnospaces', line: "You said 'duck hunt, no spaces'. So I wrote that." },
      { name: 'Lena', attempt: 'dukchunt', line: "That's what I typed. I think." },
      { name: 'Ravi', attempt: 'duxkhunt', line: 'My fingers are cold. Your AC is very strong.' },
      { name: 'Gloria', attempt: 'DUCKHUNT', line: 'Caps lock was on. Is that bad?' },
      { name: 'Finn', attempt: 'duckhunted', line: 'Past tense felt right. The duck is done for.' },
    ],
  },
  {
    password: 'coffeeshop',
    customers: [
      { name: 'Ada', attempt: 'coffee shop', line: 'Two words. Obviously.' },
      { name: 'Walt', attempt: 'c0ff3eshop', line: 'My grandson says numbers make passwords stronger.' },
      { name: 'Mina', attempt: 'voffeeshop', line: "I'm on my second espresso. Hands are a little shaky." },
      { name: 'Jules', attempt: 'cofeeshop', line: 'How many Fs is it? I went with vibes.' },
      { name: 'Noor', attempt: 'teashop', line: "I don't drink coffee, so I typed what I'd order." },
      { name: 'Dex', attempt: 'coffeeshoplowercase', line: "You said 'coffee shop, all lowercase'. Done and done." },
    ],
  },
]
