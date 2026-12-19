/** Page chrome for the north-star notebook. Injected by the ui-shell mount. */
export const UI_SHELL_CSS = `
.ui-shell-page {
  position: relative;
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 100%;
  background: #fff;
  color: #1c1915;
  -webkit-tap-highlight-color: transparent;
  -webkit-touch-callout: none;
  -webkit-user-select: none;
  user-select: none;
}

.ui-shell-bar {
  display: flex;
  align-items: center;
  gap: 4px;
  height: 44px;
  padding: 0 8px;
  border-bottom: 1px solid #e6e2da;
  background: #fff;
  box-sizing: border-box;
}

.ui-shell-tools-left,
.ui-shell-tools-center,
.ui-shell-tools-right {
  display: flex;
  align-items: center;
  gap: 4px;
}

.ui-shell-tools-center {
  margin: 0 auto;
}

.ui-shell-tool {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  padding: 0;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: inherit;
}

.ui-shell-tool[aria-pressed='true'] {
  background: #f3f1eb;
}

.ui-shell-scroll {
  flex: 1;
  min-height: 0;
  overflow: auto;
  background: #fff;
}

.ui-shell-canvas {
  display: block;
  width: 100%;
  height: 100%;
  min-height: 100%;
  background: #fff;
}

.ui-shell-popover,
.ui-shell-more {
  position: absolute;
  top: 48px;
  z-index: 2;
  padding: 8px;
  border: 1px solid #e6e2da;
  border-radius: 12px;
  background: #fff;
  box-shadow: 0 10px 28px rgb(28 25 21 / 0.08);
}

.ui-shell-popover {
  left: 50%;
  transform: translateX(-50%);
}

.ui-shell-more {
  right: 8px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.ui-shell-swatches,
.ui-shell-sizes,
.ui-shell-subjects {
  display: flex;
  gap: 6px;
}

.ui-shell-swatch {
  width: 24px;
  height: 24px;
  padding: 0;
  border: 1px solid rgb(28 25 21 / 0.2);
  border-radius: 50%;
}

.ui-shell-size,
.ui-shell-menu-item,
.ui-shell-subject {
  width: auto;
  height: 32px;
  padding: 0 10px;
  border: 0;
  border-radius: 8px;
  background: #f6f4ef;
  color: inherit;
}

.ui-shell-size[aria-pressed='true'],
.ui-shell-menu-item[aria-pressed='true'],
.ui-shell-subject[aria-pressed='true'] {
  background: #e7e2d6;
}

.ui-shell-slider {
  display: grid;
  gap: 6px;
  margin-top: 8px;
  color: #625e56;
  font: 600 0.72rem/1 -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
}

.ui-shell-slider input {
  width: 11rem;
  accent-color: #1c1915;
}

.ui-shell-copilot {
  position: absolute;
  top: 44px;
  right: 0;
  bottom: 0;
  width: min(22rem, 88vw);
  padding: 16px;
  overflow: auto;
  border-left: 1px solid #e6e2da;
  background: #fff;
  box-shadow: -12px 0 32px rgb(28 25 21 / 0.06);
  box-sizing: border-box;
}

.ui-shell-page [hidden] {
  display: none;
}

.ui-shell-title {
  margin: 0 0 8px;
  font-size: 1.15rem;
}

.ui-shell-copy {
  margin: 0 0 12px;
  line-height: 1.4;
}

.ui-shell-check {
  width: 100%;
  min-height: 42px;
  margin: 0 0 10px;
  border: 0;
  border-radius: 10px;
  background: #1c1915;
  color: #fff;
  font: 600 0.86rem/1 -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
}
`
