package server

import (
	"io"
	"net/http"
	"net/url"
	"os/exec"
	"path"
	"regexp"
	"runtime"
	"strings"
	"unicode"
)

func (s *Server) localNeovide() bool {
	return runtime.GOOS == "darwin" && isLoopbackHost(s.listenHost) && s.publicURLHost == ""
}

// NvimLink binds each absolute path to a specific Neovim process.
var neovideURL = regexp.MustCompile(`^nvim://[1-9][0-9]*/[^?#:]+(:[1-9][0-9]*){0,2}$`)

func validNeovideURL(raw string) bool {
	if !neovideURL.MatchString(raw) {
		return false
	}
	u, err := url.Parse(raw)
	if err != nil {
		return false
	}
	file, _, _ := strings.Cut(u.Path, ":")
	return file != "/" && path.Clean(file) == file && !strings.ContainsAny(file, "\\") &&
		strings.IndexFunc(u.Path, func(r rune) bool { return unicode.IsControl(r) || unicode.Is(unicode.Cf, r) }) < 0 &&
		neovideURL.MatchString("nvim://"+u.Host+u.Path)
}

func (s *Server) handleOpenNeovide(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "POST required", 405)
		return
	}
	// The opaque preview cannot send this header without a CORS preflight.
	if !s.localNeovide() || s.session.Load().ReviewType != "preview" ||
		r.Header.Get("Origin") != "http://"+r.Host || r.Header.Get("Sec-Fetch-Site") != "same-origin" ||
		r.Header.Get("X-Crit-Open") != "neovide" {
		http.Error(w, "Local preview required", 403)
		return
	}
	body, err := io.ReadAll(http.MaxBytesReader(w, r.Body, 8192))
	if err != nil || !validNeovideURL(string(body)) {
		http.Error(w, "Invalid Neovide link", 400)
		return
	}
	if err := exec.CommandContext(r.Context(), "/usr/bin/open", string(body)).Run(); err != nil {
		http.Error(w, "Could not launch NvimLink", 502)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}
