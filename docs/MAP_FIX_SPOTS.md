# Soltopia: broken and restored spots on each world map (2026-12-11)

Each mission is a favour for an islander. Helping fills the Help meter, pays $TOPIA (in-game points only) and fixes one spot in that world's scene. The final test fixes the world's landmark.

**How the art works.** The locked world scene (`art/source/worlds/flat/wN_*_v1.png`, live in `public/art/flat/worlds/<world>.webp`) is the **restored** state. ChatGPT draws the same scene with only these spots broken. The broken image is aligned to the locked one, and each spot is cut out as a feathered patch (`public/art/flat/worlds/<world>/broken/<missionId>.webp` plus its box). The game lays the broken patch over the scene until that mission is cleared, so a patch swaps in place.

The story hook comes from each mission's opening card on `lessons-depth`.

## World 1: Ellie's art loft (Crypto Basics)

| Mission | Spot | Broken | Restored (locked scene) |
|---|---|---|---|
| cb-01 money ("why can paper buy that painting?") | palm painting on the easel, right | canvas torn, easel tipped | painting on its easel |
| cb-02 crypto (overseas buyer pays in crypto) | tap-to-pay pad, left table | cracked dark screen, cable out | glowing pay pad |
| cb-03 blockchain (record of the sale) | line of hanging prints, top right | string snapped, prints dangling or fallen | prints in a linked row |
| cb-04 decentralisation (nobody's the boss) | string lights over the ceiling | bulbs dark, one section sagging | every bulb lit |
| cb-05 Bitcoin (the first one) | big sun on the mural | half painted, bare wall | full sun |
| cb-06 Ethereum (shop that runs itself) | two monitors on the back desk | screens black | shop on screen |
| cb-07 Solana (cheap postcards) | checkered tablet stand, left table | dark cracked screen | lit tablet |
| cb-08 coins, tokens, stablecoins | coin jars on the left shelves | empty, one tipped, one cracked | full jars |
| cb-09 market cap | ladder and paint cans, right | missing rung, cans spilled | ladder and cans upright |
| cb-10 myths (scam message) | purple front door, far left | cracked pane, plank nailed across | clean door |
| cb-mastery (landmark) | the mint press and its glowing coin | stopped, wheel loose, sheet jammed, coin grey | press running, coin glowing |

## World 2: Bernie's lifeguard beach (Wallets and Safety)

| Mission | Spot | Broken |
|---|---|---|
| ws-01 wallet (phone falls in the sea) | lifeguard tower stairs | broken steps |
| ws-02 address vs key | key kiosk with the two padlocks | padlocks hanging open, screen dark |
| ws-03 seed phrase | lockers (four shield doors) | doors hanging open |
| ws-04 custody | rescue cans on the tower | missing, one on the sand |
| ws-05 real wallets | pay table with the wifi pad, right | pad dark, table cracked |
| ws-05 sending | coin stacks on the sand | scattered and half buried |
| ws-06 fees | solar panels (tower and pole) | cracked, dark |
| ws-07 exchanges | price board on the right | screen off |
| ws-08 scams (sharks) | security camera on the tower | hanging loose |
| ws-09 too good to be true | warning flags | torn, fallen |
| ws-10 checklist | life ring on the rail | missing, rope cut |
| ws-mastery (landmark) | the shield dome over the tower | cracked and dim |

## World 3: Ali's harbour market (Market Fundamentals)

| Mission | Spot | Broken |
|---|---|---|
| mf-01 supply and demand | fish crates on ice | empty, ice melted |
| mf-02 candlesticks | Ali's price board | screen dark |
| mf-03 trends | up/down price tags over the crates | fallen off |
| mf-04 volume | delivery drone | crashed on the dock |
| mf-05 volatility (storm) | striped awnings | ripped |
| mf-06 timeframes | moored boats | tilted, loose ropes |
| mf-07 market cap | coin dispenser, right | empty, glass cracked |
| mf-08 liquidity | barrel and fishing net | net torn, barrel tipped |
| mf-09 whole market | lighthouse on the hill | light out |
| mf-10 coin page | pay pads, left counter | dark |
| mf-11 buy, sell, profit | scale on the counter | broken, tray off |
| mf-mastery (landmark) | the market stall itself | collapsed roof beam |

## World 4: Kim's rooftop studio (Reading Charts)

| Mission | Spot | Broken |
|---|---|---|
| rc-01 support and resistance | scaffolding, right | missing bars |
| rc-02 breakouts | crane load | slipped, dangling |
| rc-03 highs and lows | candle skyline over the city | dark gaps |
| rc-04 moving averages | string lights, top left | dark |
| rc-05 candle patterns | blueprint rolls in the bin | spilled, crumpled |
| rc-06 RSI | chart tablet, bottom right | cracked |
| rc-07 Bollinger (wind on scaffolding) | caution barrier | knocked over |
| rc-08 MACD | coffee bar | machine off, stools tipped |
| rc-09 comparing coins | house model on the side table | knocked over, roof off |
| rc-10 checklist | drafting table drawing | torn, ruler broken |
| rc-mastery (landmark) | the holographic blueprint | flickering, half missing |

## World 5: Paul's chess garden (Risk and Strategy)

| Mission | Spot | Broken |
|---|---|---|
| rs-01 risk vs reward | hologram chessboard | off, pieces missing |
| rs-02 position size | stools by the table | tipped |
| rs-03 affordable loss | coin display case, right | empty |
| rs-04 diversification | pawn statue, left | toppled |
| rs-05 DCA | lanterns | out |
| rs-06 stop levels | balustrade | broken posts |
| rs-07 fear and greed | tea stall | teapot spilled, awning torn |
| rs-08 paper trading | chart pillar | screen dark |
| rs-09 why traders lose | banners | torn |
| rs-10 your rules | bench with cushions | cushions thrown, bench cracked |
| rs-mastery (landmark) | knight statue and king statue | cracked, knocked over |

## World 6: Ravi's neon street (Solana and On-chain)

| Mission | Spot | Broken |
|---|---|---|
| so-01 staking | blockchain cube chain in the sky | dark, links broken |
| so-02 DeFi | stall with the QR screen, left | shutters down |
| so-03 DEX pools | coin display, right | empty |
| so-04 tokens | coin wheel sign, left | cracked |
| so-05 memecoins | price screen, right | glitched off |
| so-06 NFTs | pay pad, right | dark |
| so-07 airdrops | drones over the plaza | grounded |
| so-08 on-chain | server tower windows | dark |
| so-09 AI agents | street bollard lights | out |
| so-10 ecosystem | palm trunk neon rings | dark |
| so-mastery (landmark) | antenna tower with the halo | halo off |

Owner to approve World 1 first (before/after), then the other five.
