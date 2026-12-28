# The clock faces

Three working designs for an Imperial clock, drawn for step 5.1 of
[the plan](../../plan.md) on 2026-12-22, and a fourth for weavetime, begun
since. **All are to be kept.**
Alistair chose the water garden for the first web clock, and can see all of
them existing in different places in the setting. The others are meant for
the desktop and phone apps, and for a choice of face on the web page later.

The names are working labels, not canon. The pictures show Highmorn←21:15 on
Calencail 14 and Moonheight←30:50 on Gradakhmath 21, both in 8161.

## The water garden

Art Nouveau: brass whiplash, enamel and leaded glass. The sort of heirloom
that a family keeps on the mantel.

| Day | Night |
|---|---|
| ![The water garden by day](pictures/water-garden-day.jpg) | ![The water garden by night](pictures/water-garden-night.jpg) |

Everything starts at the foot of the dial and climbs to the top: sun, moon,
hour, lunation and year. The whole ring mechanism turns to point at the date,
one degree for each day of a month and four for each of the nine days outside
them, which makes a circle exactly. Calibration Day is a tenth jewel on the
outer edge, fitted only in leap years.

## The lift lobby

Art Deco: black lacquer, brass and jade.

| Day | Night |
|---|---|
| ![The lift lobby by day](pictures/lift-lobby-day.jpg) | ![The lift lobby by night](pictures/lift-lobby-night.jpg) |

Three rings turn behind one fixed index, so the date is always upright. The
dial changes from ivory to black lacquer at dusk. Falling minutes are red,
and one corner shows the sign. The other corners hold the moon, the pulses
and the year.

## The wireless

Streamline Moderne, a generation later: chrome, Bakelite and a rocket.

| Day | Night |
|---|---|
| ![The wireless by day](pictures/wireless-day.jpg) | ![The wireless by night](pictures/wireless-night.jpg) |

The minute is a rocket that climbs to the name of the hour, turns over and
comes down tail first. The date is tuned in on a straight scale of the year,
where the days outside the months fall at both ends and in the middle. That
scale departs from section 7.1 of the spec. The moon's phase shows only at
night.

## The web

A weavetime clock, drawn for step 7.2 on 2026-12-28. **A still picture so far**:
the look is for Alistair to judge before it is made to move. It shows
65.1022.1168.1063.

![The web](pictures/web.jpg)

A pale stone room, as somebody might keep it on the dataweave. Outside its
windows is the mesh of beacons that agree on the time. A weavespider hears each
pulse and ties one knot for it, in glass, on the web in the great window. The
hourglass on its back shows that this one keeps the time.

Every web holds 1,728 knots, which is one group of weavetime. It is spun from the
rim inwards, clockwise from the top: 12 knots to a scallop, 12 scallops to a
turn, 12 turns to a web. The colour runs from infra at the rim to ultra at the
hub. The great window counts pulses, the right-hand one kilopulses and the
left-hand one megapulses. A finished web is carried along the thread to the next
window, where it becomes a single knot. Gigapulses are only a figure.

Dew settles on the kilopulse web at every Imperial dawn. A cycle is 72
kilopulses, which is exactly half a turn, so the drops all fall on the one
upright spoke.

It was read back against the library at 157 times, from the places of the spider,
the newest knots and the dew.

`weavetime.html` shows it, at the time after `?at=`, such as
`weavetime.html?at=now`. Unlike the others it is given only the four groups of
weavetime.

## How they are made

Each face is one function, `build(svg)`. It draws the metalwork once and
returns a function that sets the moving parts from the time. All three take
the same description of the time, made by `stateOf` in `page.js`, so any face
can stand in for another. `kit.js` holds what they share.

They were read back against the library on every cycle of 8161 and 8163, by
day and by night.

To run them, from the root of the repository:

```powershell
npm run build
New-Item -ItemType Directory -Force docs/designs/clock-faces/empire-time
Copy-Item libs/typescript/dist/*.js docs/designs/clock-faces/empire-time
python -m http.server 8161 --bind 127.0.0.1 --directory docs/designs/clock-faces
```
