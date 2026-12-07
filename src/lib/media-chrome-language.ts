import { ZhCn } from "media-chrome/lang/zh-CN.js";
import { addTranslation, setLanguage } from "media-chrome/utils/i18n.js";

addTranslation("zh-CN", {
  ...ZhCn,
  Unmute: "取消静音",
  unmute: "取消静音",
  "Enter fullscreen mode": "全屏",
  "enter fullscreen mode": "全屏",
  "Enter picture in picture mode": "画中画",
  "enter picture in picture mode": "画中画",
  "Exit picture in picture mode": "退出画中画",
  "exit picture in picture mode": "退出画中画",
  "media loading": "正在加载",
  seek: "播放进度",
  "{currentTime} of {totalTime}": "已播放 {currentTime}，共 {totalTime}",
  "video not loaded, unknown time.": "媒体尚未加载，播放时间未知。",
});
setLanguage("zh-CN");
