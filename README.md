# Online version — how to put the game on the internet

You need TWO things online:
1. the **relay** (this folder) — passes the phone's movements to the game
2. the **game** (your Vite project) — a normal website

Players then need no terminal: open the game, open the phone page, type the 6-letter code.

## Step 1 — put the relay online (free, about 10 minutes)
1. Create a free account at https://github.com and make a new repository, e.g. `vr-cricket-relay`.
2. Upload the 3 files from this folder to it: `server.js`, `package.json`, `phone.html`.
3. Create a free account at https://render.com -> **New +** -> **Web Service** -> connect that repository.
4. Fill in:  Runtime **Node**  |  Build command `npm install`  |  Start command `npm start`  |  Instance **Free**.
5. Click **Create Web Service**. After a minute you get an address like `https://vr-cricket-relay.onrender.com`.
6. Test: open that address on your phone. You should see the **Phone Bat** page.

Note: on Render's free plan the relay goes to sleep after ~15 minutes without use. The first visit then takes
30-60 seconds to wake it. Open the phone page first, then start the game.

## Step 2 — tell the game where the relay is
In your `vr-cricket` folder create a file named `.env.production` with ONE line (use your own address, but with `wss://`):
```
VITE_RELAY_URL=wss://vr-cricket-relay.onrender.com
```
To test the online relay on your own laptop first, create `.env.local` with the same line and restart `npm run dev`.

## Step 3 — put the game online
In the terminal, in the `vr-cricket` folder:
```
npm run build
```
This makes a `dist` folder. Upload it to Netlify (drag and drop `dist` at https://app.netlify.com/drop) or Vercel.
It must be an https:// address — the webcam needs https.

## Playing online
1. Open the game address on the laptop and start a match. The top-left box shows the phone address and a **6-letter code**.
2. On the phone open the relay address (https://vr-cricket-relay.onrender.com), type the code, tap **Connect**, then **Start sensors**.
3. Strap the phone on, hold your stance, tap **Set straight**.

## Good to know
- Playing online adds a little delay (roughly 50-150 ms depending on distance to the server). At home on your own Wi-Fi the
  local relay (`npm start` in `phone-bat`) is faster. If swings feel late online, tell me and I can add a direct
  phone-to-laptop (WebRTC) connection that removes most of the delay.
- Anyone who knows your code can send moves into your game, so do not share it.

## Direct connection (WebRTC) — less lag
The relay is now only used to **pair** the phone and the game. Once paired, the phone sends its sensor data
**straight to the game** (peer to peer). The relay stays as an automatic fallback.

- In the game, bottom-left, you see **📱 ⚡ Direct ≈ 12 ms** (direct) or **📱 ☁ Relay ≈ 90 ms** (through the relay).
  The number is the estimated one-way delay.
- Direct works on most home Wi-Fi. If a network blocks it (some mobile data / office networks) the game simply stays on the relay.
- To make direct work on more networks you can add a TURN server. Create/extend `.env.production` with:
  `VITE_ICE_SERVERS=[{"urls":"turn:YOUR-TURN-SERVER:3478","username":"USER","credential":"PASSWORD"}]`
