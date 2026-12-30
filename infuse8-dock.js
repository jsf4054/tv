// Infuse 8 Dock (iPhone/iPad/Mac) — one sleek dark translucent dock panel with plain icons inside.
// Built for Yingxia 1.8.70+ (iPhone, iPad, Mac; Apple TV uses native tvOS player controls).
// Design notes:
// - Follows Apple WWDC25 Liquid Glass rule: "never glass on glass" — only the outer dock uses glass,
//   all controls inside are crisp plain symbols with warm Infuse orange seek accent.
// - 4-tier ViewThatFits adapts cleanly from Mac/iPad landscape down to iPhone portrait & inline mini player.
// - Safe 16pt bottom margin avoids accidental Home indicator swipes; dock fades cleanly while scrubbing.

export const name = "Infuse 8 Dock (iPhone/iPad/Mac)";
export const author = "Community";
export const version = "1.0";

const INFUSE_ORANGE = "#f97316";
const DOCK_GLASS = { style: "clear", radius: 22, tint: "#0d0f1470" };
const TOP_CHIP = { style: "clear" };

const look = {
  size: {
    back: 42,
    toolbar: 40,
    play: 40,
    skip: 36,
    lists: 36,
    choices: 36,
    fullScreen: 36,
    lock: 36,
    saveFrame: 36,
    inlinePlay: 36,
    inlineSkip: 34,
  },
  title: [17, "semibold"],
  time: [12, "medium"],
  seekBar: { thickness: 4, knob: 13 },
  liveBadge: 12,
  logo: 1,
  margin: { top: 16, bottom: 16, horizontal: 18 },
  inlineMargin: { top: 8, bottom: 8, horizontal: 8 },
  gap: { toolbar: 2, lists: 4, middle: 10, rows: 8 },
  shade: { top: 135, bottom: 165, inlineTop: 70, inlineBottom: 95 },
};

export default ({ player }) => {
  const { inline, upright, bottom } = player;
  const { size, gap } = look;
  const icon = (part, side) => part.size(side).color(null);
  const ownRow = upright && !inline && bottom !== "live";

  // Top bar: minimal floating back chip + toolbar capsule (no glass inside glass).
  const toolbar = audio => HStack({ spacing: gap.toolbar },
    Status(),
    [AirPlay(), PictureSize(), PictureAspect(), Favorite(), PictureInPicture(), ChangeSource(), SkipIntro(), audio && Audio(), Settings()]
      .filter(Boolean).map(part => icon(part, size.toolbar)),
  ).glass(TOP_CHIP);

  const back = () => icon(Back(), size.back).glass(TOP_CHIP);
  const title = () => HStack({ spacing: 12 }, Title().font(...look.title).color(null), Spacer(), TitleStatus());

  const topRows = audio => inline
    ? HStack({ spacing: 0 }, back(), Spacer(), toolbar(audio))
    : ViewThatFits(
        HStack({ spacing: 12 }, back(), title().minWidth(160), toolbar(audio)),
        VStack({ spacing: 8, align: "trailing" }, HStack({ spacing: 12 }, back(), Spacer(), toolbar(audio)), title()),
        VStack({ spacing: 8, align: "trailing" }, HStack(Spacer(), toolbar(audio)), HStack({ spacing: 12 }, back(), title())),
      );

  const top = ViewThatFits(
    topRows(true),
    VStack({ spacing: 8, align: "trailing" }, topRows(false), icon(Audio(), size.toolbar).glass(TOP_CHIP)),
  );

  // Plain controls INSIDE the single frosted dock — strictly NO glass on glass!
  const lists = names => HStack({ spacing: gap.lists },
    [Next(), Episodes({ names }), Channels({ names }), Guide({ names }), BackToLive({ names })].map(part => icon(part, size.lists)),
  );

  const choices = () => [
    HStack({ spacing: gap.lists },
      icon(Unmute(), size.choices),
      icon(Danmaku(), size.choices),
      Subtitles().size(size.choices),
      icon(Speed(), size.choices),
      icon(Rotate(), size.choices),
    ),
    icon(FullScreen(), size.fullScreen),
  ];

  const transportOnly = () => HStack({ spacing: gap.middle },
    icon(SkipBack(), inline ? size.inlineSkip : size.skip),
    icon(PlayPause(), inline ? size.inlinePlay : size.play).keepsPlace(),
    icon(SkipForward(), inline ? size.inlineSkip : size.skip),
  );

  const leftActions = () => HStack({ spacing: gap.middle },
    transportOnly(),
    icon(Lock(), size.lock),
    icon(SaveFrame(), size.saveFrame),
  );

  const rightActions = names => HStack({ spacing: gap.rows },
    lists(names),
    ...choices(),
  );

  const responsiveActions = ViewThatFits(
    HStack({ spacing: gap.rows }, leftActions(), Spacer(), rightActions(true)),
    HStack({ spacing: gap.rows }, leftActions(), Spacer(), rightActions(false)),
    VStack({ spacing: gap.rows, align: "center" },
      leftActions(),
      HStack({ spacing: gap.rows }, rightActions(false)),
    ),
    VStack({ spacing: gap.rows, align: "center" },
      HStack({ spacing: gap.middle }, transportOnly(), icon(Lock(), size.lock), icon(SaveFrame(), size.saveFrame)),
      HStack({ spacing: gap.rows }, lists(false), icon(FullScreen(), size.fullScreen)),
      HStack({ spacing: gap.lists },
        icon(Unmute(), size.choices),
        icon(Danmaku(), size.choices),
        Subtitles().size(size.choices),
        icon(Speed(), size.choices),
        icon(Rotate(), size.choices),
      ),
    ),
  ).hidesWhileScrubbing();

  const bar = SeekBar({ timeRow: !(player.timeBeside && ownRow), track: "#ffffff40", ...look.seekBar })
    .font(...look.time).color(INFUSE_ORANGE);

  const barOrReplay = (ownRow || bottom === "replay")
    ? VStack({ spacing: 6 }, bar, ReplayBar())
    : (bottom === "live"
        ? HStack({ spacing: gap.rows }, LiveBadge().size(look.liveBadge).color(null), bar)
        : bar);

  // One unified frosted Infuse 8 dock holding SeekBar + responsive actions.
  const dock = VStack({ spacing: gap.rows },
    barOrReplay,
    responsiveActions,
  ).padding({ top: 10, bottom: 10, horizontal: 14 }).glass(DOCK_GLASS);

  const badges = Tags({ look: "capsules", show: null }).size(12);

  const below = VStack({ spacing: 8 },
    HStack({ spacing: 8, align: "bottom" }, Logo().scale(look.logo), Spacer(), badges).hidesWhileScrubbing(),
    dock,
  );

  return ZStack(
    Shade("top", inline ? look.shade.inlineTop : look.shade.top),
    Shade("bottom", inline ? look.shade.inlineBottom : look.shade.bottom),
    ZStack(
      top.topBar().align("topTrailing"),
      below.align("bottomTrailing"),
    ).padding(inline ? look.inlineMargin : look.margin),
  );
};
