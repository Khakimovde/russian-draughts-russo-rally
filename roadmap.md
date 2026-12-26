# Current tasks
- [x] Reference-inspired PNG game interface and all menu screens.
- [x] Complete Russian checkers engine (backward captures and flying kings), computer opponent and rules tests.
- [ ] Live progress and daily spin verification remains outside this screen-adjustment request.
- [x] Browser verification and clean checks for phone screen adjustments.

## Phone screen adjustments
- [x] Fixed equal board cells and pleasant move sounds.
- [x] No page scrolling; fixed bottom navigation and compact screens.
- [x] Remove duplicate home shortcuts and unwanted status text.
- [x] Verify all screens and moves at phone and desktop sizes.

## Uzbek translation
- [x] All screens, buttons, messages and page titles in Uzbek (Latin).
- [x] App name stays "Checkers Gold" by the user's choice.
- [x] Verify every screen at phone size.

## Telegram Mini App, bot, wallet
- [x] Database: Telegram players, settings, withdrawals, admins.
- [x] Server: verify Telegram identity, player/spin/result/withdraw/leaderboard/admin actions.
- [x] App: Telegram sign-in, fixed profile (ID, photo, nick), so'm under coin balance, withdrawals, VIP weekly limits, referral link via @Checkersgold_bot, admin panel (ID 5326022510).
- [x] Bot @Checkersgold_bot: /start → phone confirm → subscribe to @Checkers_Gold → main menu; webhook registered (needs the bot token from the user).
- [x] `npm run build` gives a `dist` folder for plain file hosting.
- [ ] Waiting on the user: publish the app (Mini App address and API live there) and make @Checkersgold_bot an admin of @Checkers_Gold (subscription check returned "chat not found").
- [ ] Not verified with a real Telegram account: /start flow end to end, admin panel as ID 5326022510.

## Levels, play limit, ads
- [x] Level names (Oddiy/Bronza/Kumush/Oltin) with colours on home and profile; Telegram photo fills the circle.
- [x] VIP screen fits the phone, shows current level.
- [x] "Pul yechish" screen: levels, weekly limits, countdown when the limit is full.
- [x] Daily game limit (6/10/20/40) with countdown; start screen with one Monetag ad per game.
- [x] Profile: achievements, game settings and level number removed.
- [ ] Not verified inside Telegram: the Monetag ad actually showing.

## Prices, one-month VIP, new bot menu
- [x] Prices 29 000 / 59 000 / 99 000; earnings per level shown; VIP ends after one month; "VIP olish" opens @Checkers_admin.
- [x] Bot menu: ❄️ Boshlash, 📖 O‘yin haqida (with back), ☃️ Aloqa.
- [x] "🎁 Yangi yil sovg‘asi" in the bot: one random amount per player (50 000–200 000 so'm), free, claimed by writing to @Checkers_admin; amount visible in the admin panel.
- [ ] Not verified with a real Telegram account: the new bot buttons.
