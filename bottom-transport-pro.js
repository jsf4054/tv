// Standard Bottom Transport Pro — iPhone & iPad adapted layout for Yingxia 1.8.70+.
// Upgraded from Code_20261230q.js:
// 1) Fixes narrow/portrait/inline crowding with 3-tier ViewThatFits (1 row w/ names -> 1 row icons -> 2 clean rows);
// 2) Removes the brittle negative spacing (-52) that overlapped Logo/Tags with SeekBar on different screens;
// 3) Raises bottom margin from 8pt to 16pt to avoid accidental iPhone/iPad Home indicator swipes;
// 4) Keeps all bottom actions at crisp 36pt and keeps the video frame above the seek bar uncluttered.

export const name = "Bottom Transport Pro (iPhone/iPad/Mac)";
export const author = "Community";
export const version = "1.0";

const look = {
  glass: {
    back: true,
    toolbar: true,
    middle: true,
    lists: true,
    choices: true,
    fullScreen: true,
    lock: true,
    saveFrame: true,
    time: true,
  },
  size: {
    back: 44,
    toolbar: 44,
    play: 36,
    skip: 36,
    lists: 36,
    choices: 36,
    fullScreen: 36,
    lock: 36,
    saveFrame: 36,
    inlinePlay: 34,
    inlineSkip: 34,
  },
  color: {
    icons: null,
    title: null,
    played: "#ffffff",
    track: "#ffffff40",
    live: null,
  },
  title: [17, "semibold"],
  time: [12, "medium"],
  seekBar: { thickness: 4, knob: 12 },
  badges: {
    size: null,
    look: null,
    tiles: null,
    show: null,
  },
  liveBadge: 12,
  logo: 1,
  margin: { top: 16, bottom: 16, horizontal: 18 },
  inlineMargin: { top: 8, bottom: 8, horizontal: 8 },
  gap: { toolbar: 0, lists: 0, middle: 8, rows: 8 },
  shade: { top: 150, bottom: 170, inlineTop: 70, inlineBottom: 100 },
};

export default ({ player }) => {
  const { inline, upright, bottom } = player;
  const { glass, size, color, gap } = look;
  const icon = (part, side) => part.size(side).color(color.icons);
  const ownRow = upright && !inline && bottom !== "live";

  // ---- Top bar: Back, title, and toolbar capsule ----
  const toolbar = audio => HStack({ spacing: gap.toolbar },
    Status(),
    [AirPlay(), PictureSize(), PictureAspect(), Favorite(), PictureInPicture(), ChangeSource(), SkipIntro(), audio && Audio(), Settings()]
      .filter(Boolean).map(part => icon(part, size.toolbar)),
  ).glass(glass.toolbar);

  const back = () => icon(Back(), size.back).glass(glass.back);
  const title = () => HStack({ spacing: 12 }, Title().font(...look.title).color(color.title), Spacer(), TitleStatus());

  const topRows = audio => inline
    ? HStack({ spacing: 0 }, back(), Spacer(), toolbar(audio))
    : ViewThatFits(
        HStack({ spacing: 12 }, back(), title().minWidth(160), toolbar(audio)),
        VStack({ spacing: 10, align: "trailing" }, HStack({ spacing: 12 }, back(), Spacer(), toolbar(audio)), title()),
        VStack({ spacing: 10, align: "trailing" }, HStack(Spacer(), toolbar(audio)), HStack({ spacing: 12 }, back(), title())),
      );

  const top = ViewThatFits(
    topRows(true),
    VStack({ spacing: 10, align: "trailing" }, topRows(false), icon(Audio(), size.toolbar).glass(glass.toolbar)),
  );

  // ---- Bottom groups ----
  const lists = names => HStack({ spacing: gap.lists },
    [Next(), Episodes({ names }), Channels({ names }), Guide({ names }), BackToLive({ names })].map(part => icon(part, size.lists)),
  ).glass(glass.lists);

  // Keep Subtitles' native active orange color.
  const choices = () => [
    HStack({ spacing: gap.lists },
      icon(Unmute(), size.choices),
      icon(Danmaku(), size.choices),
      Subtitles().size(size.choices),
      icon(Speed(), size.choices),
      icon(Rotate(), size.choices),
    ).glass(glass.choices),
    icon(FullScreen(), size.fullScreen).glass(glass.fullScreen),
  ];

  const transportOnly = () => HStack({ spacing: gap.middle },
    icon(SkipBack(), inline ? size.inlineSkip : size.skip).glass(glass.middle),
    icon(PlayPause(), inline ? size.inlinePlay : size.play).glass(glass.middle).keepsPlace(),
    icon(SkipForward(), inline ? size.inlineSkip : size.skip).glass(glass.middle),
  ).hidesWhileScrubbing();

  const leftActions = () => HStack({ spacing: gap.middle },
    transportOnly(),
    icon(Lock(), size.lock).glass(glass.lock),
    icon(SaveFrame(), size.saveFrame).glass(glass.saveFrame),
  ).hidesWhileScrubbing();

  const rightActions = names => HStack({ spacing: gap.rows },
    lists(names),
    ...choices(),
  );

  // 3-tier responsive layout for iPad wide / iPhone landscape / iPhone portrait & inline:
  const responsiveActions = ViewThatFits(
    HStack({ spacing: gap.rows }, leftActions(), Spacer(), rightActions(true)),
    HStack({ spacing: gap.rows }, leftActions(), Spacer(), rightActions(false)),
    VStack({ spacing: gap.rows, align: "center" },
      HStack({ spacing: gap.middle }, leftActions()),
      HStack({ spacing: gap.rows }, rightActions(false)),
    ),
    VStack({ spacing: gap.rows, align: "center" },
      HStack({ spacing: gap.middle }, transportOnly(), icon(Lock(), size.lock).glass(glass.lock), icon(SaveFrame(), size.saveFrame).glass(glass.saveFrame)),
      HStack({ spacing: gap.rows }, lists(false), icon(FullScreen(), size.fullScreen).glass(glass.fullScreen)),
      HStack({ spacing: gap.lists },
        icon(Unmute(), size.choices),
        icon(Danmaku(), size.choices),
        Subtitles().size(size.choices),
        icon(Speed(), size.choices),
        icon(Rotate(), size.choices),
      ).glass(glass.choices),
    ),
  );

  const bar = SeekBar({ timeRow: !(player.timeBeside && ownRow), track: color.track, ...look.seekBar })
    .font(...look.time).color(color.played).glass(glass.time);

  let controls;
  if (ownRow || bottom === "replay") {
    controls = VStack({ spacing: gap.rows }, bar, ReplayBar(), responsiveActions);
  } else {
    const barRow = bottom === "live"
      ? HStack({ spacing: gap.rows }, LiveBadge().size(look.liveBadge).color(color.live), bar)
      : bar;
    controls = VStack({ spacing: gap.rows }, barRow, responsiveActions);
  }

  const badges = Tags({ look: look.badges.look, show: look.badges.show }).size(look.badges.size);
  if (look.badges.tiles !== null) badges.glass(look.badges.tiles);

  // Positive spacing avoids overlapping Logo/Tags with SeekBar on different screen heights & font sizes.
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
