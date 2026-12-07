# GILLAGUNZ

Online multiplayer FPS in the browser (Three.js) with sandbox-style gore. Players only, no monsters.

- 4 weapons: pistol, shotgun, rifle, and the KSR-28 sniper (right click to scope)
- Swimmable flooded areas, scoreboard (Tab), kill feed, respawns
- Gore sandbox: bodies burst into physics gibs you can shoot around, blood decals stay on floors and walls
- `T` spawns a target dummy, `B` clears all gore

## Run it locally

```bash
npm install
npm start
# open http://localhost:3000 in two browser windows to test multiplayer
```

## Deploy on Render

1. Push this folder to a GitHub repo.
2. On https://render.com choose **New > Web Service**, connect the repo.
3. Render reads `render.yaml` (Node, `npm install`, `npm start`). Free plan works.
4. Open the URL Render gives you and share it. Everyone who opens it joins the same match (max 16).

The free plan sleeps after inactivity, so the first load can take about a minute.
The server only relays messages; each player's game reports its own hits, so it is fine for friends and not cheat-proof.

## Controls

WASD move, Shift sprint, Space jump/swim up, C dive, mouse aim/fire, right click scope (sniper),
1-4 or wheel switch weapon, R reload, Tab scoreboard, T spawn dummy, B clear gore.

## Layout

```
server.js            static file server + WebSocket relay
public/index.html    the whole game
public/assets/       lab_map.glb, ksr28_sniper.glb
public/vendor/       three.js r128 + GLTFLoader (MIT)
render.yaml          Render blueprint
```

See `CREDITS.md` for asset licenses.
