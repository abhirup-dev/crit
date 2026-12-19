package server

import (
	"net/http/httptest"
	"strings"
	"testing"
)

func TestNeovideURL(t *testing.T) {
	for _, link := range []string{"nvim://51257/Users/me/a.go:23", "nvim://1/tmp/a%20b", "nvim://123/go/%21share%21chat/mod%40v1/file.go:2:4"} {
		if !validNeovideURL(link) {
			t.Errorf("rejected %q", link)
		}
	}
	for _, link := range []string{"https://123/tmp/a", "nvim://file/tmp/a", "nvim://0/tmp/a", "nvim://12/", "nvim://12//tmp/a", "nvim://12/tmp/%2e%2e/a", "nvim://12/tmp/a%0A", "nvim://12/tmp/a?cmd=x", "nvim://12/tmp/a:0", "nvim://12/tmp/a:1:x", "nvim://12/tmp/%E2%80%AEa"} {
		if validNeovideURL(link) {
			t.Errorf("accepted %q", link)
		}
	}
}

func TestNeovideRequestGuard(t *testing.T) {
	s := newPreviewContentTestServer(t, "test.html")
	s.SetListenHost("127.0.0.1")
	for _, drop := range []string{"Origin", "Sec-Fetch-Site", "X-Crit-Open", ""} {
		r := httptest.NewRequest("POST", "http://localhost:3000/api/open-neovide", strings.NewReader("invalid"))
		r.Header.Set("Origin", "http://localhost:3000")
		r.Header.Set("Sec-Fetch-Site", "same-origin")
		r.Header.Set("X-Crit-Open", "neovide")
		r.Header.Del(drop)
		w := httptest.NewRecorder()
		s.handleOpenNeovide(w, r)
		want := 403
		if drop == "" && s.localNeovide() {
			want = 400
		}
		if w.Code != want {
			t.Errorf("without %q got %d, want %d", drop, w.Code, want)
		}
	}
}
