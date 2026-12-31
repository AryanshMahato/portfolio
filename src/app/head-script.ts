export const THEME_KEY = "theme";
export const RICH_MOTION_QUERY =
  "(min-width: 1024px) and (prefers-reduced-motion: no-preference)";

/**
 * Runs before first paint: applies the saved theme (dark by default), the
 * motion tier, and `data-platform="mac"` on Apple platforms (it picks the
 * shortcut label). Every browser API call is guarded so blocked storage or a
 * throwing navigator never stops the rest.
 */
export const HEAD_SCRIPT = `(function(){var d=document.documentElement.dataset;var t="dark";try{var s=localStorage.getItem(${JSON.stringify(THEME_KEY)});if(s==="light"||s==="dark")t=s;}catch(e){}d.theme=t;var m="lite";try{if(matchMedia(${JSON.stringify(RICH_MOTION_QUERY)}).matches)m="rich";}catch(e){}d.motion=m;try{var n=navigator,p=(n.userAgentData&&n.userAgentData.platform)||n.platform||"";if(/mac|iphone|ipad|ipod/i.test(p))d.platform="mac";}catch(e){}})();`;
