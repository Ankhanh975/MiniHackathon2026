// The pixel art of every item, drawn for this game. One letter is one pixel,
// and a dot is empty. A drawing is up to 14 x 14; it is centered on 16 x 16 and
// gets a dark outline, so all of them look alike.
const SPRITE_SIZE = 16;
const OUTLINE = "#11152a";
const COLORS = {
  k: "#1d2036", w: "#ffffff", l: "#c3cbe0", g: "#7b84a6",
  r: "#ec4a50", d: "#9c2533", o: "#f58a2c", y: "#ffd04f",
  c: "#ffe2b0", b: "#a8602a", n: "#5b2f12",
  G: "#4cc764", D: "#1f7a45", B: "#3f8ff2", N: "#1d4a9c", s: "#7fdcf7",
  p: "#8a5cf0", P: "#ff9ac8", m: "#e0479f",
};

const SPRITES = {
  // A scroll with a skull.
  doomScroller: `
    .yyyyyyyyyyyy.
    yccccccccccccy
    .yyyyyyyyyyyy.
    ..cccccccccc..
    ..cckkkkkkcc..
    ..ckwwwwwwkc..
    ..ckwkwwkwkc..
    ..ckwwwwwwkc..
    ..cckwkkwkcc..
    ..ccckkkkccc..
    ..cccccccccc..
    .yyyyyyyyyyyy.
    yccccccccccccy
    .yyyyyyyyyyyy.`,
  // A die that shows 2.
  even: `
    ..wwwwwwwwww..
    .wwwwwwwwwwwl.
    .wwrrrwwwwwwl.
    .wwrrrwwwwwwl.
    .wwrrrwwwwwwl.
    .wwwwwwwwwwwl.
    .wwwwwwwwwwwl.
    .wwwwwwrrrwwl.
    .wwwwwwrrrwwl.
    .wwwwwwrrrwwl.
    .wwwwwwwwwwwl.
    .wlllllllllll.
    ..llllllllll..`,
  // The same person twice.
  doppelganger: `
    .......pppp...
    ......pppppp..
    ..BBBBkppppp..
    .BBBBBBkpkpp..
    .BBBBBBkpkpp..
    .BkBBkBkpppp..
    .BkBBkBkppp...
    .BBBBBBkppp...
    ..BBBBkpppppp.
    .BBBBBBkpppppp
    BBBBBBBBkppppp
    BBBBBBBBkppppp
    BBBBBBBBkppppp`,
  thesaurusRex: `
    ......GGGGGGG.
    ......GkGGGGGG
    ......GGGGGGGG
    ......GGGwGwGw
    ......GGGG....
    G....GGGGGGG..
    G...GGGccG.G..
    GG.GGGGccG....
    GGGGGGcccGG...
    .GGGGGccG.G...
    ..GGGGGGG.....
    ...GG.GG......
    ...G...G......
    ...GG..GG.....`,
  tinyViolin: `
    .l.....bb.....
    .l....nnnn....
    .l.....nn.....
    .l....nnnn....
    .l.....nn.....
    .l...oonnoo...
    .l..ooonnooo..
    .l..oookkooo..
    .l...onkkno...
    .l...onkkno...
    .l..ooonnooo..
    .b.oooonnoooo.
    .b.ooowwwwooo.
    ....oooooooo..`,
  // One bubble has been popped.
  bubbleWrap: `
    .ss...ss...ss.
    swss.swss.swss
    ssss.ssss.ssss
    .ss...ss...ss.
    ..............
    .ss...gg...ss.
    swss.gkkg.swss
    ssss.gkkg.ssss
    .ss...gg...ss.
    ..............
    .ss...ss...ss.
    swss.swss.swss
    ssss.ssss.ssss
    .ss...ss...ss.`,
  vowelMovement: `
    ...rrr..rrr...
    ..rrrrrrrrrr..
    .rrkkkkkkkkrr.
    rrkwwwwwwwwkrr
    rrkwwwwwwwwkrr
    rrkkkkkkkkkkrr
    rrkkkkkkkkkkrr
    rrkkkPPPPkkkrr
    .rrkPPPPPPkrr.
    .rrrkPPPPkrrr.
    ..rrrrrrrrrr..
    ....rrrrrr....`,
  // Curled up like a comma.
  commaChameleon: `
    ....GGGGG.....
    ..GGGGGGGGG...
    .GGwwwGGGGGG..
    .GGwkwGyGGGGG.
    GGGwwwGGyGGGG.
    GGGGGGGGGyGGG.
    rkkkGGGGGGGGG.
    .GGGGGGGGyGGG.
    ...GGGGGyGGGG.
    ........GGGG..
    .......GGGG...
    ......GGGG....
    ....GGGG......
    ...GGG........`,
  // A crown with an exclamation mark.
  dramaQueen: `
    ......rr......
    .....yrry.....
    y....yrry....y
    yy...yrry...yy
    yyy.yyrryy.yyy
    yyyyyyrryyyyyy
    yyyyyyrryyyyyy
    yyyyyyyyyyyyyy
    yyByyyrryyyByy
    yyByyyrryyyByy
    yyyyyyyyyyyyyy
    oooooooooooooo
    .oooooooooooo.`,
  curiousCat: `
    oo..........oo
    ooo........ooo
    oPoo......ooPo
    oPPooooooooPPo
    oooonoonoonooo
    oooooooooooooo
    ooGkooooookGoo
    ooGkooooookGoo
    ooooooPPoooooo
    wwooowwwwoooww
    .ooowkwwkwooo.
    ..ooowwwwooo..
    ...oooooooo...`,
  nightOwl: `
    b..........b..
    bb........bb..
    bbbbbbbbbbbb..
    byyyybbyyyyb..
    bykkybbykkyb..
    bykkyooykkyb..
    byyyyooyyyyb..
    bbbbccccbbbb..
    nbccnccnccbn..
    nbccccccccbn..
    nbcnccnccnbn..
    .bbccccccbb...
    ...oo..oo.....`,
  // Holds a letter tile with a Z.
  scrabbleGoblin: `
    ....DDDDDD....
    G..GGGGGGGG..G
    GGGGGGGGGGGGGG
    .GGyyGGGGyyGG.
    ..GykGDDGkyG..
    .cccccccccccc.
    .ckkkkkkkkkkc.
    GccccccckkkccG
    GcccccckkccccG
    .cccckkkccccc.
    .cckkkccccccc.
    .ckkkkkkkkkkc.
    .cccccccccccc.
    .bbbbbbbbbbbb.`,
  coffeeBreak: `
    ...l...l......
    ....l...l.....
    ...l...l......
    ..............
    wwwwwwwwwww...
    wnnnnnnnnnwww.
    wwwwwwwwwww.ww
    wwwrrwrrwww..w
    wwrrrrrrrww..w
    wwwrrrrrwww.ww
    wwwwrrrwwwwww.
    lwwwwrwwwwl...
    .lllllllll....`,
  // A key with a mountain on it.
  shortcutSherpa: `
    .wwwwwwwwwwww.
    wwwwwwwwwwwwww
    wwwwwwwrrrwwww
    wwwwwwwrrwwwww
    wwwwwwwbwwwwww
    wwwwwwBBwwwwww
    wwwwwBssBwwwww
    wwwwBBBBBBwwww
    wwwBBBBNBBBwww
    wwBBNBBBBNBBww
    wwwwwwwwwwwwww
    gwwwwwwwwwwwwg
    gggggggggggggg
    .gggggggggggg.`,
  tabHoarder: `
    ....pppppppppp
    ....pwpwpppppp
    ....pccccccccp
    ..BBBBBBBBBBcp
    ..BwBwBBBBBBcp
    ..BccccccccBcp
    rrrrrrrrrrcBcp
    rwrwrrrrrrcBpp
    rccccccccrcB..
    rcggggggcrcB..
    rccccccccrBB..
    rcggggcccr....
    rccccccccr....
    rrrrrrrrrr....`,
  eraserHead: `
    ..PPPPPPPPPP..
    .PPPPPPPPPPPP.
    .PPPPPPPPPPPP.
    .PPwkPPPPwkPP.
    .PPkkPPPPkkPP.
    .PPPPPPPPPPPP.
    .PPPkPPPPkPPP.
    .PPPPkkkkPPPP.
    .BBBBBBBBBBBB.
    .BwwwwwwwwwwB.
    .BBBBBBBBBBBB.
    .BBBBBBBBBBBB.
    .NNNNNNNNNNNN.`,
  alliterator: `
    ..DDD.........
    .DwwDD........
    .DkwDDDDDDDD..
    DDDDDDDDDDDkDD
    DDDDDDDDDDDDDD
    DDDDDwDwDwDwDw
    DDDDrrrrrrrrr.
    DDDDrrrrrrrrr.
    DDDDwrwrwrwrw.
    DDDDDDDDDDDDD.
    .DDDDDDDDDDDD.
    ..GGGGGGGGGG..`,
  luckyPenny: `
    ....oooooo....
    ..oobbbbbboo..
    .obbbbbbbbbbo.
    .obbGGbbGGbbo.
    obbGGGGGGGGbbo
    obbGGGGGGGGbbo
    obbbbGGGGbbbbo
    obbGGGGGGGGbbo
    obbGGGGGGGGbbo
    obbbGGbbGGbbbo
    .obbbbDDbbbbo.
    .obbbbbDbbbbo.
    ..oobbbbbboo..
    ....oooooo....`,
  // Each step is higher than the one before.
  streak: `
    ..........rrrr
    ..........rrrr
    ..........rrrr
    ..........rrrr
    .....oooo.rrrr
    .....oooo.rrrr
    .....oooo.rrrr
    .....oooo.rrrr
    .....oooo.rrrr
    yyyy.oooo.rrrr
    yyyy.oooo.rrrr
    yyyy.oooo.rrrr
    yyyy.oooo.rrrr`,
  // A crash helmet.
  stuntman: `
    ....wwwwww....
    ..wwwwrrwwww..
    .wwwwwrrwwwww.
    .wwwwwrrwwwww.
    wwwwwwrrwwwwww
    wwwkkkkkkkkkkk
    wwkkksskkkkkkk
    wwkkssskkkkskk
    wwkkkkkkkkkkkk
    wwwkkkkkkkkkkk
    .wwwwwwwwwwww.
    .wwwrrrrrrwww.
    ..llllllllll..`,
  // A microphone and a note.
  rhymeTime: `
    ..gggg........
    .gwglgl.yyyyyy
    .glglgl.yyyyyy
    .glglgl.y....y
    .glglgl.y....y
    ..gggg..y....y
    ..yyyy.yy...yy
    ..BBBB.yy...yy
    ..BBBB........
    ...BB.........
    ...BB.........
    ...BB.........
    ...BB.........
    ...BB.........`,
  wordSnake: `
    ...GyGGyGGG...
    ..GGyGGyGGGG..
    ..GGG....GkGG.
    ..yyy....GGGGr
    ..GGG.....GG..
    ..GGyGGyGG....
    ...GyGGyGGGG..
    .........yyyy.
    ..........GGG.
    ..........GGG.
    .GG......yyyy.
    ..GGyGGyGGGG..
    ...GyGGyGGG...`,
  metronome: `
    .....bbbb..rr.
    ....bbbbbb.rr.
    ....bccccbrr..
    ....bccccrr...
    ...bccccrrb...
    ...bnccrrcb...
    ...bcccrccb...
    ..bnccrrcccb..
    ..bcccrccccb..
    ..bnccrccccb..
    ..bbbbbbbbbb..
    .bbbbbbbbbbbb.
    .bbbbbyybbbbb.
    .nnnnnnnnnnnn.`,
  // A devil in front of a lightning bolt.
  speedDemon: `
    y............y
    yy..........yy
    yyyrrrrrrrryyy
    .rrrrrrrrrrrr.
    .rkkrrrrrrkkr.
    .rrkkrrrrkkrr.
    .rryyrrrryyrr.
    .rryyrrrryyrr.
    .rrrrrrrrrrrr.
    .rrkwkwwkwkrr.
    ..rrkkkkkkrr..
    ...rrrrrrrr...
    ....rddddr....
    .....dddd.....`,
  // Someone hangs from the edge.
  cliffhanger: `
    GGGGGGGG......
    GGGGGGGGGcc...
    bbbbbbbb.cc...
    bbbbbbb..cc...
    bbnbbbb..cnnn.
    bbbbbbb..cnkc.
    bbbbbb...ccccc
    bbbbbb...rrrrc
    bbbnbb...rrrrc
    bbbbbb...rrrr.
    bbbbb....BBBB.
    bnbbb....B..B.
    bbbbb....B..B.
    bbbbb....k..k.`,
  // A slice of pizza.
  leftovers: `
    .bbbbbbbbbbbb.
    bbbbbbbbbbbbbb
    .yyyyyyyyyyyy.
    .yrryyyyyyyyy.
    ..rryyyyrryy..
    ..yyyyyyrryy..
    ...yyGyyyyy...
    ...yyyyyGyy...
    ....yrryyy....
    ....yrryyy....
    .....yyyy.....
    .....yyyy.....
    ......yy......`,
  // It is made of glass and already has a crack.
  glassCannon: `
    ..........ss..
    ........swssk.
    ......swwssskk
    ....swwskssskk
    ..swwsskssssk.
    .swwsskssss...
    .swssskss.....
    .ssssskss.....
    ..bbbbbs......
    .bbybybb......
    .byybyyb......
    .bbbybbb......
    .byybyyb......
    ..bbbbb.......`,
  tacoCat: `
    ...g......g...
    ...gg....gg...
    ...gggggggg...
    ...gykggkyg...
    ...gggPPggg...
    .GGrwwwwwwrGG.
    GGrrGGwwGGrrGG
    .yyyyyyyyyyyy.
    yyyyyyyyyyyyyy
    yyoyyyyyyyyoyy
    yyyyyyoyyyyyyy
    yyyyyyyyyoyyyy
    .oooooooooooo.`,
  fibonacciRabbit: `
    ..ww.....ww...
    .wPPw...wPPw..
    .wPPw...wPPw..
    .wPPw...wPPw..
    ..wPw...wPw...
    ..wwwwwwwww...
    .wwwwwwwwwww..
    .wwkwwwwwkww..
    .wwkwwwwwkww..
    .wPPwwPwwPPw..
    .wwwwkwkwwww..
    ..wwwwwwwww...
    ....wwwww.....`,
  // A dragon asleep on its gold.
  dragonsHoard: `
    ..y..y........
    ..pppp....mm..
    .pppppp..mmm..
    ppykppppmmmm..
    pppppppmmmmmm.
    pppppppmmmmm..
    .w.wpppppmm...
    ....ppppppp..p
    ...ppppppppppp
    ..yypppppppyy.
    .yyyyyyoyyyyy.
    yyoyyyyyyywyyy
    yyyywyyoyyyyoy
    yoyyyyyyyyyyyy`,
  // Chips blue and multiplier red in balance.
  plasma: `
    ....BBBrrr....
    ..BBBBBwrrrr..
    .BBssBwwrrorr.
    .BsssBwwrooor.
    BBssBwwwrrooor
    BBBBBwwrrrrrrr
    BBBBwwwwwwrrrr
    BBBBwwwwwwrrrr
    BBBBBBBwwrrrrr
    BBBBBBwwwrrrrr
    .BBBBBwwrrrrr.
    .BBBBBwwrrrrr.
    ..BBBBwrrrrr..
    ....BBBrrr....`,
  // A cherry blossom.
  haikuMaster: `
    .....PP.PP....
    ....PPPPPPP...
    ....PPPPPPP...
    .PPP.PPmPP.PPP
    PPPPPPPmPPPPPP
    PPPPmmyyymmPPP
    .PPPPPyyyPPPP.
    ..PPPPyyyPPP..
    ...PPPmPmPPP..
    ..PPPmPPPmPPP.
    ..PPPPPPPPPPP.
    ..PPPPP.PPPPP.
    ...PPP...PPP..`,
  goldenRetriever: `
    ...yyyyyyyy...
    ..yyyyyyyyyy..
    ooyyyyyyyyyyoo
    ooykwyyyykwyoo
    ooykkyyyykkyoo
    ooyyyyccyyyyoo
    oooyccccccyooo
    ooocckkkkccooo
    .oocckkkkccoo.
    ...ccckkccc...
    ...cckcckcc...
    ....krrrrk....
    .....rrrr.....
    ......rr......`,
  // A letter that falls apart, underlined as a mistake.
  autocorrupt: `
    ....wwwwww....
    ...wwwwwwww...
    ...www..www...
    sswww..wwwss..
    sswww..wwwss..
    ....www..wwwmm
    ....wwwwwwwwmm
    ...wwwwwwww...
    ...www..www...
    ...www..www...
    ..............
    rr..rr..rr..rr
    ..rr..rr..rr..`,
  // A cabinet full of finds.
  collector: `
    bbbbbbbbbbbbb.
    bnrnbnynbnnnb.
    brrrbyyybnsnb.
    bnrnbnynbsssb.
    bbbbbbbbbbbbb.
    bGGGbnpnbwnwb.
    bnGnbpppbnwnb.
    bGGGbnpnbwnwb.
    bbbbbbbbbbbbb.
    bnonbnPnbBBBb.
    booobPPPbBnBb.
    bnonbnPnbBBBb.
    bbbbbbbbbbbbb.`,
  // Dynamite with a burning fuse.
  chainReaction: `
    ..........y.y.
    .......cc..o..
    ......c..cowoy
    ......c....o..
    ......c...y.y.
    .rrr.rrr.rrr..
    .rPr.rPr.rPr..
    .rPr.rPr.rPr..
    .kkkkkkkkkkk..
    .kkkkkkkkkkk..
    .rrr.rrr.rrr..
    .rrr.rrr.rrr..
    .rrr.rrr.rrr..
    .ddd.ddd.ddd..`,
};

// The drawing as rows of colors, or undefined for an empty pixel.
function spritePixels(id) {
  const rows = SPRITES[id].trim().split("\n").map((row) => row.trim());
  // Leave out empty edges, so that the drawing ends up in the middle.
  const used = rows.flatMap((row) =>
    [...row].flatMap((letter, x) => (letter === "." ? [] : [x])),
  );
  const width = Math.max(...used) - Math.min(...used) + 1;
  const left = Math.floor((SPRITE_SIZE - width) / 2) - Math.min(...used);
  const top = Math.floor((SPRITE_SIZE - rows.length) / 2);
  const colorAt = (x, y) => COLORS[rows[y - top]?.[x - left]];
  return Array.from({ length: SPRITE_SIZE }, (_, y) =>
    Array.from({ length: SPRITE_SIZE }, (_, x) => {
      const nextToColor =
        colorAt(x - 1, y) || colorAt(x + 1, y) || colorAt(x, y - 1) || colorAt(x, y + 1);
      return colorAt(x, y) ?? (nextToColor ? OUTLINE : undefined);
    }),
  );
}

function createSprite(id) {
  const canvas = document.createElement("canvas");
  canvas.className = "sprite";
  canvas.width = SPRITE_SIZE;
  canvas.height = SPRITE_SIZE;
  canvas.setAttribute("aria-hidden", "true");
  const context = canvas.getContext("2d");
  spritePixels(id).forEach((row, y) =>
    row.forEach((color, x) => {
      if (color) {
        context.fillStyle = color;
        context.fillRect(x, y, 1, 1);
      }
    }),
  );
  return canvas;
}

// The tests run without a page.
if (typeof module !== "undefined") {
  module.exports = { SPRITES, COLORS, spritePixels };
}
