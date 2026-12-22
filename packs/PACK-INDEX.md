# Default channel packs

94 packs · 125 dial assignments · 125 scheduled stations · 1276 distinct Archive IDs.

CH 219 is reserved. Home Broadcast uses 300–399. Zero-program entries retain their assignments for source repair and stay off the dial.

Edit defaults.json and run `node tools/defaults.mjs /path/to/fresh-cache` from the repository root. Review the diff and run `npm test`. The daily YouTube job is independent.

## Source review

The last column counts distinct scheduled Archive items with a license URL over total scheduled items. Across all stations, 154 of 1199 items include this field. Metadata alone cannot confirm rights or suitability. Check the original listing from Menu → Program source.

The original 94 packs used 1,266 unique IDs. Additional sources cover G.I. Joe, MacGyver, Jem and the Holograms, The Golden Girls and Dexter’s Laboratory. Personal notes are omitted.

| CH | Station | Source pack | Programs | License URLs |
|---:|---|---|---:|---:|
| 33 | 80s Sci-Fi Features | 1980s-sci-fi-personal.json | 33 | 1/33 |
| 34 | 80s Cult Shelf | 1980s-cult-sci-fi-horror-personal.json | 18 | 0/18 |
| 35 | 90s Horror Features | 1990s-horror-personal.json | 37 | 1/37 |
| 36 | 90s Thrills | 1990s-thrills-personal.json | 14 | 1/14 |
| 37 | Anime Mech | anime-mech.json | 161 | 0/15 |
| 38 | Anime Sci-Fi | anime-scifi.json | 72 | 0/9 |
| 39 | Anime Action | anime-action.json | 81 | 0/5 |
| 40 | Anime Films | anime-films.json | 27 | 0/7 |
| 41 | Anime Kids | anime-kids.json | 136 | 4/8 |
| 42 | Anime Cyberpunk | anime-cyberpunk.json | 9 | 0/5 |
| 43 | 80s Action Features | 1980s-action-personal.json | 37 | 2/37 |
| 44 | 80s Horror Features | 1980s-horror-personal.json | 35 | 10/35 |
| 45 | 90s Action Features | 1990s-action-personal.json | 32 | 4/32 |
| 46 | 90s Sci-Fi Features | 1990s-sci-fi-personal.json | 19 | 3/19 |
| 47 | Sitcoms: Golden Age | sitcoms-personal.json | 150 | 10/26 |
| 48 | Sitcoms: 70s & 80s | sitcoms-personal.json | 150 | 5/29 |
| 49 | Sitcoms: 90s | sitcoms-personal.json | 80 | 0/4 |
| 100 | CBS Crime | crime-supernatural-personal.json | 87 | 7/13 |
| 101 | Supernatural | crime-supernatural-personal.json | 54 | 1/13 |
| 102 | Married... with Children | married-with-children-personal.json | 96 | 0/8 |
| 103 | Ren & Stimpy | ren-and-stimpy-personal.json | 36 | 1/10 |
| 104 | James Bond: 007 | james-bond-personal.json | 3 | 1/3 |
| 105 | TNT: WCW Monday Nitro | tnt-wcw-nitro-personal.json | 13 | 0/3 |
| 106 | CBS: Ed Sullivan Show | cbs-classics-personal.json | 21 | 1/6 |
| 107 | CBS: Captain Kangaroo | cbs-classics-personal.json | 22 | 1/7 |
| 108 | Legends: Hidden Temple | nickelodeon-90s-personal.json | 20 | 0/1 |
| 109 | Are You Afraid? | nickelodeon-90s-personal.json | 10 | 0/10 |
| 110 | Salute Your Shorts | nickelodeon-90s-personal.json | 25 | 2/5 |
| 112 | Beavis and Butt-Head | crude-cartoons-personal.json | 25 | 1/12 |
| 113 | The Critic | crude-cartoons-personal.json | 21 | 0/2 |
| 114 | King of the Hill | crude-cartoons-personal.json | 46 | 0/4 |
| 115 | Celebrity Deathmatch | crude-cartoons-personal.json | 5 | 0/1 |
| 116 | Duckman | crude-cartoons-personal.json | 6 | 1/3 |
| 117 | Dexter's Laboratory | cartoon-network-90s-personal.json | 16 | 0/2 |
| 118 | Batman: Animated Series | cartoon-network-90s-personal.json | 20 | 0/1 |
| 119 | Spider-Man Animated | cartoon-network-90s-personal.json | 18 | 1/2 |
| 120 | Pinky and the Brain | cartoon-network-90s-personal.json | 20 | 0/1 |
| 121 | ThunderCats | 80s-action-cartoons-personal.json | 21 | 0/2 |
| 122 | G.I. Joe | 80s-action-cartoons-personal.json | 3 | 0/3 |
| 123 | He-Man | 80s-action-cartoons-personal.json | 21 | 0/3 |
| 124 | MacGyver | 80s-action-tv-personal.json | 20 | 0/1 |
| 125 | Knight Rider | 80s-action-tv-personal.json | 20 | 0/20 |
| 126 | The A-Team | 80s-action-tv-personal.json | 5 | 0/4 |
| 127 | Miami Vice | 80s-action-tv-personal.json | 10 | 0/10 |
| 128 | Airwolf | 80s-action-tv-personal.json | 8 | 0/8 |
| 129 | The Fall Guy | 80s-action-tv-personal.json | 20 | 0/1 |
| 130 | Looney Tunes | classic-cartoons-personal.json | 44 | 1/3 |
| 131 | Tom & Jerry | classic-cartoons-personal.json | 41 | 0/3 |
| 132 | DuckTales | classic-cartoons-personal.json | 22 | 0/3 |
| 133 | Jem and the Holograms | classic-cartoons-personal.json | 19 | 0/4 |
| 134 | TMNT: Next Mutation | classic-cartoons-personal.json | 21 | 0/2 |
| 135 | The Muppet Show | variety-personal.json | 7 | 3/7 |
| 136 | Star Trek: TOS | variety-personal.json | 20 | 0/1 |
| 137 | Quantum Leap | variety-personal.json | 3 | 0/3 |
| 138 | WrestleMania | variety-personal.json | 1 | 0/1 |
| 139 | Royal Rumble | variety-personal.json | 4 | 0/2 |
| 140 | The Price Is Right | variety-personal.json | 26 | 0/17 |
| 141 | Jeopardy! | variety-personal.json | 8 | 0/7 |
| 142 | WWE Monday Night Raw | wwe-raw-personal.json | 128 | 7/23 |
| 143 | SmackDown & WWE PPVs | wwe-smackdown-personal.json | 63 | 2/17 |
| 144 | WCW Thunder & Classics | wcw-personal.json | 150 | 0/50 |
| 145 | ECW Hardcore | ecw-personal.json | 72 | 0/31 |
| 146 | Mid-South Wrestling | mid-south-personal.json | 64 | 0/7 |
| 147 | TNA Impact & NWA-TNA | tna-personal.json | 150 | 0/9 |
| 148 | Clash of the Champions | clash-of-champions-personal.json | 13 | 0/13 |
| 149 | Wrestling Themes | wrestling-themes-personal.json | 100 | 1/12 |
| 150 | The Office | office-personal.json | 81 | 0/34 |
| 151 | Nickelodeon: SNICK Night | nickelodeon-90s-personal.json | 2 | 0/2 |
| 156 | MTV Reality Vault | mtv-reality-personal.json | 29 | 0/6 |
| 157 | VH1 Vault | vh1-vault-personal.json | 16 | 0/8 |
| 158 | Forensic Files | forensic-files-personal.json | 22 | 0/3 |
| 159 | The O.C. | the-oc-personal.json | 20 | 0/1 |
| 160 | Jerry Springer | jerry-springer-personal.json | 31 | 0/10 |
| 161 | Modern Action | modern-action-personal.json | 30 | 0/7 |
| 162 | Modern Drama | modern-drama-personal.json | 13 | 1/8 |
| 163 | Modern Horror | modern-horror-personal.json | 10 | 0/10 |
| 164 | Family Films | modern-family-personal.json | 12 | 3/8 |
| 165 | Modern Sci-Fi | modern-scifi-personal.json | 2 | 1/2 |
| 166 | Premiere Picks | modern-premiere-personal.json | 3 | 1/3 |
| 167 | Saturday Night Live | snl-personal.json | 90 | 0/14 |
| 170 | Dragon Ball Z Kai | dbz-kai-personal.json | 50 | 0/8 |
| 171 | Dragon Ball Z (Ocean) | dbz-ocean-personal.json | 50 | 0/11 |
| 173 | Digimon Tamers | digimon-tamers-personal.json | 32 | 4/5 |
| 174 | Escaflowne | escaflowne-personal.json | 46 | 0/5 |
| 175 | Cowboy Bebop | cowboy-bebop-personal.json | 43 | 1/5 |
| 176 | Pokémon Classic | pokemon-classic-personal.json | 20 | 0/1 |
| 177 | Pokémon Newer | pokemon-newer-personal.json | 23 | 3/4 |
| 178 | Digimon | digimon-personal.json | 23 | 2/3 |
| 179 | Naruto | naruto-personal.json | 29 | 0/26 |
| 180 | One Piece | one-piece-personal.json | 43 | 1/30 |
| 181 | Sailor Moon | sailor-moon-personal.json | 50 | 0/6 |
| 182 | The Addams Family | addams-family-personal.json | 42 | 0/3 |
| 183 | The Munsters | munsters-personal.json | 25 | 0/2 |
| 184 | Hamtaro | hamtaro-personal.json | 29 | 1/6 |
| 185 | Anime Films Modern | anime-films-modern-personal.json | 14 | 1/8 |
| 186 | Music Videos | music-videos-personal.json | 33 | 0/14 |
| 187 | Live in Concert | live-concert-personal.json | 10 | 0/9 |
| 188 | Grateful Dead | grateful-dead-personal.json | 48 | 0/5 |
| 189 | 78 RPM Jukebox | 78-rpm-personal.json | 22 | 0/22 |
| 190 | Game Soundtracks | game-soundtracks-personal.json | 90 | 0/6 |
| 191 | Jazz Lounge | jazz-lounge-personal.json | 57 | 0/11 |
| 192 | Classical Hall | classical-hall-personal.json | 35 | 3/11 |
| 193 | Old-Time Radio | old-time-radio-personal.json | 60 | 2/3 |
| 194 | Blues | blues-personal.json | 55 | 3/12 |
| 195 | Ambient | ambient-personal.json | 81 | 3/8 |
| 196 | Audiobooks | audiobooks-personal.json | 107 | 7/7 |
| 197 | Goosebumps | goosebumps-personal.json | 21 | 0/2 |
| 198 | The Haunting Hour | haunting-hour-personal.json | 40 | 0/2 |
| 199 | Dick Van Dyke | dick-van-dyke-personal.json | 20 | 0/1 |
| 200 | M*A*S*H | mash-personal.json | 22 | 0/3 |
| 201 | The Golden Girls | golden-girls-personal.json | 20 | 0/1 |
| 205 | Green Acres | green-acres-personal.json | 22 | 0/3 |
| 206 | Leave It to Beaver | leave-it-to-beaver-personal.json | 20 | 0/1 |
| 207 | Barney Miller | barney-miller-personal.json | 21 | 0/2 |
| 208 | Murder She Wrote | murder-she-wrote-personal.json | 50 | 1/4 |
| 209 | Ozzie & Harriet | ozzie-harriet-personal.json | 50 | 0/3 |
| 210 | Tarantino | tarantino-personal.json | 9 | 2/9 |
| 211 | Ronin Warriors | ronin-warriors-personal.json | 31 | 1/4 |
| 212 | Blood Thirst | blood-thirst-personal.json | 25 | 4/18 |
| 213 | Classic Commercials | classic-commercials-personal.json | 51 | 36/51 |
| 214 | Casshan | casshan-personal.json | 21 | 0/2 |
| 215 | Mitch's Picks | mitchs-picks-personal.json | 47 | 1/15 |
| 216 | México — Noticias | mexican-news-novelas-personal.json | 50 | 0/20 |
| 217 | Storm Watch | storm-watch-personal.json | 15 | 0/12 |
| 218 | World News & Weather | world-news-weather-personal.json | 45 | 1/7 |

## Incompatible media containers

- `s-01-e-02-babysitter-blues-vall-hallens-room-dream-machine`

## Unavailable or restricted Archive items

- `13-hours-the-secret-soldiers-of-benghazi-2016-1080p-atvp-web-dl-h-264-pi-ra-te-s_202611`
- `91-starrcade-in-tokyo-dome-part-1-and-2`
- `diffrent-strokes-Lando18`
- `digimon-tamers-`
- `f-troop-1965-complete-series`
- `g.-i.-joe-extreme-s-01-e-08-crawling-from-the-wreckage`
- `g.i.-joe-a-real-american-hero-sunbow-dvd-rips`
- `ghost-in-the-shell-1995-3-d-sbs-japanese-english`
- `gi-joe_202502`
- `happy-days-season-4`
- `jem-truly-outrageous-extended`
- `macgyver-collection-1985--to-1994`
- `night-court-1984-tvland-biography-lifetime-network-logos-s2-s9`
- `rambo_202611`
- `rogue-one-a-star-wars-story-2016-1080p-blu-ray-h-264-aac-5.1_202610`
- `roseanne-tv-series`
- `s-03-e-04-video-wars`
- `spirited-away-2001-1080p-dual-2-mp-4_202609`
- `the-best-of-wcw-n-wo-the-great-american-bash`
- `the-golden-girls-complete-480p-x264`
- `the-truman-show-1998-web-dl-1080p-dual`
- `the.-twilight.-zone.-1959.-s-01-e-01.720p.-blu-ray.x-264`
- `tokeletes-celpont-1993-hard-target`
- `wcw-clash-of-the-champions-14-dixie-dynamite-30-01-1991`
- `wcw-clash-of-the-champions-15-knocksville-usa-12-06-1991`
- `wcw-clash-of-the-champions-16-fall-brawl-1991-05-09-1991`
- `wcw-clash-of-the-champions-17-19-11-1991`
- `wcw-clash-of-the-champions-18-21-01-1992`
- `wcw-clash-of-the-champions-19-nwa-world-tag-team-title-tournament-16-06-1992`
- `wcw-clash-of-the-champions-20-the-20th-anniversary-on-tbs-02-09-1992`
- `wcw-clash-of-the-champions-21-18-11-1992`
- `wcw-clash-of-the-champions-22-13-01-1993`
- `wcw-clash-of-the-champions-23-16-06-1993`
- `wcw-clash-of-the-champions-24-18-08-1993`
- `wcw-clash-of-the-champions-25-10-11-1993`
- `wcw-clash-of-the-champions-26-27-01-1994`
- `wcw-clash-of-the-champions-27-23-06-1994`
- `wcw-clash-of-the-champions-28-24-08-24`
- `wcw-clash-of-the-champions-29-16-11-1994`
- `wcw-halloween-havoc-1990`
- `wcw-halloween-havoc-1991-27-10-1991`
- `wcw-the-great-american-bash-1991-14-07-1991`
- `wcw-the-great-american-bash-1992-12-07-1992`
- `wcw.-saturday.-night.-1991.complete`
- `wcw.-saturday.-night.-complete_202406`
- `wcw.-saturday.-night.-complete_20240612`
- `wcw.-saturday.-night.-complete_20240614`
- `wcw.-saturday.-night.-incomplete`
- `wcw.-saturday.-night.-incomplete_202406`
- `wcw.-world.-championship.-wrestling.-complete`
- `world.-championship.-wrestling.-partial`
- `wrestlemania-collection-1-42`
- `wrestlemania-xv-live-ppv`
