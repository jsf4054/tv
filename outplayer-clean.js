// Outplayer Clean (iPhone/iPad/Mac) — zero heavy glass, crisp white symbols over a subtle bottom scrim.
// Built for Yingxia 1.8.70+ (iPhone, iPad, Mac; Apple TV uses native tvOS player controls).
// Design notes:
// - Inspired by Outplayer & iOS 18's unobtrusive controls: keeps the picture completely clear.
// - Always keeps 10s SkipBack alongside Play/Pause, plus full VOD/Live controls.
// - 4-tier ViewThatFits prevents crowding on Mac, iPad, iPhone landscape/portrait, and inline mini player.
// - Safe 16pt bottom margin avoids accidental Home indicator swipes; controls auto-hide while scrubbing.

export const name = "Outplayer Clean (iPhone/iPad/Mac)";
export const author = "Community";
export const version = "1.0";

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
  color: {
    icons: null,
    title: null,
    played: "#ffffff",
    track: "#ffffff45",
    live: null,
  },
  title: [17, "semibold"],
  time: [12, "medium"],
  seekBar: { thickness: 4, knob: 12 },
  liveBadge: 12,
  logo: 1,
  margin: { top: 16, bottom: 16, horizontal: 18 },
  inlineMargin: { top: 8, bottom: 8, horizontal: 10 },
  gap: { toolbar: 4, lists: 4, middle: 10, rows: 8 },
  shade: { top: 140, bottom: 185, inlineTop: 70, inlineBottom: 110 },
};

export default ({ player }) => {
  const { inline, upright, bottom } = player;
  const { size, color, gap } = look;
  const icon = (part, side) => part.size(side).color(color.icons);
  const ownRow = upright && !inline && bottom !== "live";

  // Top bar: no glass capsules — plain crisp symbols over a gentle top scrim.
  const toolbar = audio => HStack({ spacing: gap.toolbar },
    Status(),
    [AirPlay(), PictureSize(), PictureAspect(), Favorite(), PictureInPicture(), ChangeSource(), SkipIntro(), audio && Audio(), Settings()]
      .filter(Boolean).map(part => icon(part, size.toolbar)),
  );
  const back = () => icon(Back(), size.back);
  const title = () => HStack({ spacing: 12 }, Title().font(...look.title).color(color.title), Spacer(), TitleStatus());

  const topRows = audio => inline
    ? HStack({ spacing: 0 }, back(), Spacer(), toolbar(audio))
    : ViewThatFits(
        HStack({ spacing: 12 }, back(), title().minWidth(160), toolbar(audio)),
        VStack({ spacing: 8, align: "trailing" }, HStack({ spacing: 12 }, back(), Spacer(), toolbar(audio)), title()),
        VStack({ spacing: 8, align: "trailing" }, HStack(Spacer(), toolbar(audio)), HStack({ spacing: 12 }, back(), title())),
      );

  const top = ViewThatFits(
    topRows(true),
    VStack({ spacing: 8, align: "trailing" }, topRows(false), icon(Audio(), size.toolbar)),
  );

  // Bottom controls: pure white icons, Subtitles retains native active orange highlight.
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
  ).hidesWhileScrubbing();

  const leftActions = () => HStack({ spacing: gap.middle },
    transportOnly(),
    icon(Lock(), size.lock),
    icon(SaveFrame(), size.saveFrame),
  ).hidesWhileScrubbing();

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
  );

  const bar = SeekBar({ timeRow: !(player.timeBeside && ownRow), track: color.track, ...look.seekBar })
    .font(...look.time).color(color.played);

  let controls;
  if (ownRow || bottom === "replay") {
    controls = VStack({ spacing: gap.rows }, bar, ReplayBar(), responsiveActions);
  } else {
    const barRow = bottom === "live"
      ? HStack({ spacing: gap.rows }, LiveBadge().size(look.liveBadge).color(color.live), bar)
      : bar;
    controls = VStack({ spacing: gap.rows }, barRow, responsiveActions);
  }

  const badges = Tags({ look: "plain", show: null }).size(12);

  const below = VStack({ spacing: 8 },
    HStack({ spacing: 8, align: "bottom" }, Logo().scale(look.logo), Spacer(), badges).hidesWhileScrubbing(),
    controls,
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
