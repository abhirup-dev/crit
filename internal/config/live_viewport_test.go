package config

import "testing"

func TestValidLiveViewport(t *testing.T) {
	for _, tc := range []struct {
		in   string
		want bool
	}{
		{"", true},
		{"mobile", true},
		{"tablet", true},
		{"desktop", true},
		{"fit", true},
		{"custom", false},
		{"Mobile", false},
		{"mobile&x=1", false},
	} {
		if got := ValidLiveViewport(tc.in); got != tc.want {
			t.Errorf("ValidLiveViewport(%q) = %v, want %v", tc.in, got, tc.want)
		}
	}
}

func TestLivePath(t *testing.T) {
	if got := LivePath(""); got != "/live" {
		t.Errorf("LivePath(\"\") = %q", got)
	}
	if got := LivePath("mobile"); got != "/live?viewport=mobile" {
		t.Errorf("LivePath(mobile) = %q", got)
	}
}
