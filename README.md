# Nukkad Arcade – The Indian Arcade Game 🕹️

**Nukkad Arcade** is an open-source Indian arcade game collection that brings classic and modern casual games into one place.
Designed touch-first, Nukkad Arcade offers 30+ quick games that are easy to learn, challenging to master and fun for everyone.

From timeless classics like Snake, Eentfall, Carrom and 2048 to original games like Letter Lock, Prime Pop and Sweet
Swap, Nukkad Arcade has something for every kind of player.

[**Download Nukkad Arcade on Google Play**](https://play.google.com/store/apps/details?id=com.zynapte.halo)

## 🎮 What's inside?

- **30+ arcade games:** puzzle, word, maths, reflex, board and strategy.
- **Indian and street games:** Carrom, Kabaddi, Gilli Danda, Kancha (marbles), Book Cricket, Snake & Ladder.
- **Offline first:** play without an internet connection or an account.
- **Progression:** earn XP, level up and climb mastery tiers.
- **Daily challenges:** build streaks and take on new boards every day.
- **Achievements:** track personal bests and share scorecards.
- **Multiplayer:** pass and play on one device. A same Wi-Fi lobby is built; games that use it are still to come.
- **Personalisation:** dark and light themes, 13 languages, sound, music and haptics controls.
- **Accessible:** full-screen touch controls and reduced-motion support.

## 🕹️ Games

| Category | Games |
| --- | --- |
| Indian and street | Carrom, Kabaddi, Gilli Danda, Kancha, Book Cricket, Snake & Ladder, Nukkad Nawab, Tijori Tycoon |
| Puzzle | 2048, Eentfall, Sweet Swap, Water Color Sort, Sum Shover, Arrow Escape, Memory, Orb Cascade |
| Maths | Ankfall, Prime Pop, Prime Ninja, Hisaab Grid, Opsmith, Sumfit, Quick Min |
| Word | Letter Lock, Word Drop, Hangman |
| Arcade and reflex | Snake, Brick Breaker, Bounce, Rang Hop, Stack Rhythm, Oinkfall |
| Versus | Tic Tac Toe, Chain Battle |

## 🌐 Languages

English, Hindi, Bengali, Marathi, Telugu, Tamil, Gujarati, Kannada, Malayalam, Odia, Punjabi, Assamese and Urdu.
Translations other than English are in beta, and fixes are welcome.

## 🚀 Run it locally

Built with Tauri 2, Svelte 5, TypeScript and Rust. Needs Node 22.13+ and pnpm.

```bash
git clone https://github.com/zynapte/halo-open-source-indian-arcade-game.git
cd halo-open-source-indian-arcade-game
corepack enable
pnpm install
pnpm dev                 # http://localhost:1420
pnpm dev:game snake      # one game on its own
```

If `corepack` is not found (newer Node versions do not bundle it), run `npm install -g corepack` first.
Desktop, Android and iOS builds need more tools: see [setup](docs/getting-started/setup.md).

## 📚 Documentation

[Documentation index](docs/README.md) · [Architecture](docs/architecture/overview.md) ·
[Adding a game](docs/guides/adding-a-game.md)

## 🤝 Contributing

Bug reports, fixes, translations and new games are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) and the
[code of conduct](CODE_OF_CONDUCT.md). Report security problems as described in [SECURITY.md](SECURITY.md).

A source build without Firebase settings sends nothing to Firebase. Android builds show rewarded ads by default; see
[ads](docs/services/ads.md).

## 🇮🇳 Made in India, open to everyone

Nukkad Arcade is built by [**Zynapte Technologies**](https://zynapte.com) to make casual gaming accessible, enjoyable and
inclusive.

## 🙏 Special thanks

Special thanks to the [Friends of Figma Kolkata](https://friends.figma.com/kolkata/) community.

## 📄 License

[Apache-2.0](LICENSE). The Nukkad Arcade and Zynapte names, logos and app icon are not covered by the license ([NOTICE](NOTICE)).

---

<sub>**Keywords:** Indian arcade game, open source game, offline games, mobile arcade, Android games, casual games,
puzzle games, word games, maths games, brain games, board games, street games of India, carrom, kabaddi, gilli danda,
kancha marbles, book cricket, snake and ladder, snake game, 2048, tic tac toe, hangman, brick breaker, multiplayer
offline games, Hindi games, Indian language games, Tauri game, Svelte game, TypeScript game, Rust mobile app.</sub>

**Play. Challenge. Level Up. Repeat.**
