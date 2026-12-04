package config

import "strings"

// LiveViewports are the live-mode viewport presets a session can start in.
// Keep in sync with VIEWPORTS in web/live-mode.js ("custom" is drag-resize only).
var LiveViewports = []string{"mobile", "tablet", "desktop", "fit"}

// ValidLiveViewport reports whether v is empty (no preset requested) or a known preset.
func ValidLiveViewport(v string) bool {
	if v == "" {
		return true
	}
	for _, k := range LiveViewports {
		if v == k {
			return true
		}
	}
	return false
}

// LivePath is the live review page path, carrying the starting viewport when one is set.
// The page reads ?viewport= on load, so the preset travels with the link (e.g. to a phone).
func LivePath(viewport string) string {
	if viewport == "" {
		return "/live"
	}
	return "/live?viewport=" + viewport
}

// LiveViewportsUsage is the preset list for flag help and errors.
func LiveViewportsUsage() string { return strings.Join(LiveViewports, "|") }
