# Brand files

`icon-1024.png` is the master of the temporary app icon: the letters "lb" in Space Grotesk 700, white on `navy`. It stands in until the team supplies artwork. No symbol was invented.

When the artwork arrives, replace the same files:

- `apps/web/public/`: `favicon.png` (48), `icon-192.png`, `icon-512.png`, `icon-maskable-512.png` (artwork inside the middle 80 percent)
- `apps/web/android/app/src/main/res/mipmap-*/`: `ic_launcher.png`, `ic_launcher_round.png` (48 dp) and `ic_launcher_foreground.png` (108 dp, artwork inside the middle 66 dp)
- `apps/web/android/app/src/main/res/drawable-*/ic_stat_listbud.png`: the notification icon, 24 dp, white on transparent. Android ignores every colour in it
- `packages/ui/src/brand/Logo.tsx`
