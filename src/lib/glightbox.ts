import type GLightboxFactory from "glightbox";

export type LightboxInstance = ReturnType<typeof GLightboxFactory>;
export type LightboxOptions = Parameters<typeof GLightboxFactory>[0];

type LightboxModule = { default: typeof GLightboxFactory };
type LightboxPlayer = { media: HTMLMediaElement; elements: { container: HTMLElement }; playing: boolean };
type LightboxVideo = {
  getActiveSlideIndex(): number;
  getSlidePlayerInstance(index: number): LightboxPlayer | false;
  slidePlayerPlay(slide: HTMLElement | number): void;
  settings: { autofocusVideos?: boolean; plyr: { config?: { muted?: boolean } } };
};

// Match GLightbox's existing mobile autoplay policy.
const mobileBrowser = /iPad|iPhone|iPod|Android|PlayBook|BB10|BlackBerry|Opera Mini|IEMobile|webOS|MeeGo/i;

let modulePromise: Promise<LightboxModule> | null = null;

const playerLabels = {
  play: "播放",
  pause: "暂停",
  restart: "重新播放",
  rewind: "后退 {seektime} 秒",
  fastForward: "前进 {seektime} 秒",
  seek: "播放进度",
  seekLabel: "已播放 {currentTime}，共 {duration}",
  played: "已播放",
  buffered: "已缓冲",
  currentTime: "当前时间",
  duration: "总时长",
  volume: "音量",
  mute: "静音",
  unmute: "取消静音",
  enableCaptions: "开启字幕",
  disableCaptions: "关闭字幕",
  enterFullscreen: "全屏",
  exitFullscreen: "退出全屏",
  frameTitle: "{title} 播放器",
  captions: "字幕",
  settings: "设置",
  pip: "画中画",
  menuBack: "返回上一级菜单",
  speed: "播放速度",
  normal: "正常",
  quality: "画质",
  loop: "循环播放",
  start: "开始",
  end: "结束",
  all: "全部",
  reset: "重置",
  disabled: "关闭",
  enabled: "开启",
  download: "下载",
  qualityBadge: { 2160: "4K", 1440: "高清", 1080: "高清", 720: "高清", 576: "标清", 480: "标清" },
};

export function preloadGLightbox() {
  modulePromise ??= import("glightbox") as Promise<LightboxModule>;
  return modulePromise;
}

function bindCenterPlay(player: LightboxPlayer) {
  const { media, elements: { container } } = player;
  const button = container.querySelector<HTMLButtonElement>(".plyr__control--overlaid");
  if (!button || !(media instanceof HTMLVideoElement)) return;

  button.style.visibility = "visible";
  button.style.transitionProperty = "opacity";
  button.style.transitionDuration = "var(--archive-motion-fast)";

  function show(visible: boolean) {
    if (!button) return;
    if (!visible && document.activeElement === button) {
      container.querySelector<HTMLElement>(".plyr__controls [data-plyr=play]")?.focus({ preventScroll: true });
    }
    button.inert = !visible;
    button.style.pointerEvents = visible ? "" : "none";
    button.style.opacity = visible ? "1" : "0";
    button.style.transitionTimingFunction = visible ? "var(--archive-motion-enter)" : "var(--archive-motion-exit)";
  }

  return show;
}

export async function loadGLightbox() {
  const { default: factory } = await preloadGLightbox();
  return (options: LightboxOptions) => {
    const playerConfig = { ...options?.plyr?.config, i18n: playerLabels };
    const instance = factory({
      ...options,
      moreText: "展开全文",
      plyr: {
        ...options?.plyr,
        config: playerConfig,
      },
    });
    if (options?.autoplayVideos) {
      const lightbox = instance as unknown as LightboxVideo;
      const defaultPlay = lightbox.slidePlayerPlay.bind(lightbox);
      const bound = new WeakMap<HTMLMediaElement, ReturnType<typeof bindCenterPlay>>();
      let overlayObserver: MutationObserver | undefined;

      const prepare = (player: LightboxPlayer) => {
        if (bound.has(player.media)) return bound.get(player.media);
        const show = bindCenterPlay(player);
        if (show) {
          player.media.addEventListener("play", () => show(false));
          player.media.addEventListener("pause", () => show(true));
          player.media.addEventListener("ended", () => show(true));
        }
        bound.set(player.media, show);
        return show;
      };

      const canAutoplay = () => !mobileBrowser.test(navigator.userAgent) || Boolean(lightbox.settings.plyr.config?.muted);
      instance.on("open", () => {
        const dialog = document.getElementById("glightbox-body");
        if (!dialog || !canAutoplay()) return;

        // Plyr inserts its controls ahead of its ready event. Hide the center play
        // control before paint so the pending autoplay cannot leave a visible flash.
        const hidePendingControls = () => {
          dialog.querySelectorAll<HTMLButtonElement>(".plyr__control--overlaid").forEach((button) => {
            if (button.style.opacity) return;
            button.style.opacity = "0";
            button.inert = true;
          });
        };
        overlayObserver?.disconnect();
        overlayObserver = new MutationObserver(hidePendingControls);
        overlayObserver.observe(dialog, { childList: true, subtree: true });
        hidePendingControls();
      });
      instance.on("close", () => overlayObserver?.disconnect());

      lightbox.slidePlayerPlay = (slide) => {
        const index = typeof slide === "number" ? slide : Number(slide.querySelector(".gvideo-wrapper")?.getAttribute("data-index") ?? Number.NaN);
        const player = lightbox.getSlidePlayerInstance(index);
        if (!player || !(player.media instanceof HTMLVideoElement)) {
          defaultPlay(slide);
          return;
        }
        const show = prepare(player);
        if (!canAutoplay() || player.playing) return;
        show?.(false);
        void player.media.play().catch(() => {
          if (player.media.paused) show?.(true);
        });
        if (lightbox.settings.autofocusVideos) player.elements.container.focus();
      };

      instance.on("slide_after_load", () => {
        const player = lightbox.getSlidePlayerInstance(lightbox.getActiveSlideIndex());
        if (player) prepare(player)?.(!canAutoplay());
      });
    }
    instance.on("open", () => {
      const dialog = document.getElementById("glightbox-body");
      dialog?.setAttribute("aria-label", "媒体预览");
      dialog?.querySelector(".gclose")?.setAttribute("aria-label", "关闭媒体预览");
      dialog?.querySelector(".gprev")?.setAttribute("aria-label", "上一项媒体");
      dialog?.querySelector(".gnext")?.setAttribute("aria-label", "下一项媒体");
    });
    return instance;
  };
}
