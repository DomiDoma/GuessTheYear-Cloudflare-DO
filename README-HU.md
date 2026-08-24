# GuessTheYear – Cloudflare Durable Objects verzió

Ez a verzió a PeerJS/WebRTC kapcsolatot teljesen kiváltja egy Cloudflare Worker + Durable Object realtime szerverrel.

## Mit csinál a szerver?

- minden room code külön Durable Object példányt kap;
- a host és az összes telefon ugyanahhoz a roomhoz csatlakozik WebSocketen;
- a Durable Object Hibernation API-t használja, így az üresjárat nem tartja folyamatosan memóriában a JavaScript runtime-ot;
- a telefonok stabil `clientId` alapján újracsatlakozhatnak;
- host újracsatlakozásakor az élő telefonos WebSocketek megmaradnak, és a host újra megkapja a klienslistát;
- a játék jelenlegi JavaScript motorja megmarad a host böngészőjében, ezért a meglévő játékmenetet nem kellett újraírni.

## Telepítés

1. Telepítsd a Node.js LTS-t.
2. A projekt könyvtárában futtasd:

   `npm install`

3. Jelentkezz be Cloudflare-be:

   `npx wrangler login`

4. Helyi próba:

   `npm run dev`

   A Wrangler kiírja a helyi címet. A Worker websocket endpointja automatikusan `/__socket?roomCode=....`.

5. Éles deploy:

   `npm run deploy`

6. A deploy végén kapsz egy `https://...workers.dev` címet. Ezt nyisd meg mobilról és számítógépről; ugyanarról a címről szolgálódik ki a játék és a WebSocket is.

## Fontos Cloudflare beállítás

Az első `wrangler deploy` létrehozza a SQLite-backed Durable Object osztályt. A Workers Free csomagon ez a támogatott új Durable Object backend.

## Honnan tudod, hogy működik?

- PC-n nyisd meg a fő játékoldalt.
- Telefonon ugyanazt a deployolt URL-t nyisd meg, és add meg a szobakódot.
- A telefon böngészőjét kapcsold repülő módba, majd vissza, vagy válts Wi-Fi és mobilnet között.
- A kliens automatikusan újraépíti a WebSocketet a meglévő `clientId`-val.

## Mi maradt még host-oldali?

A játék UI-ja, a dal lejátszása, a körök és a pontszámítás továbbra is a host böngészőben fut. Ez szándékos: a hálózati instabilitást kivettük a PeerJS/WebRTC rétegből anélkül, hogy a működő játékmotort újra kellett volna írni.

Ha később teljesen szerver-authoritative multiplayer kell, akkor a játékmotort is át lehet költöztetni a Durable Objectbe, de egy kis baráti játékhoz ez már jelentős plusz komplexitás lenne.
