package staticserver

import (
	"net/http"
	"net/http/httptest"
	"testing"
	"testing/fstest"
)

const testOrigin = "https://example.com"

// canonicalSite is the shared fixture plus markdown twins: one with an HTML
// page, one for a directory index, and one orphan with no page at all.
func canonicalSite() fstest.MapFS {
	site := testSite()
	site["blog/hello.html"] = &fstest.MapFile{Data: []byte("<!doctype html><title>hello</title>")}
	site["blog/hello.md"] = &fstest.MapFile{Data: []byte("# Hello\n")}
	site["about/index.md"] = &fstest.MapFile{Data: []byte("# About\n")}
	site["orphan.md"] = &fstest.MapFile{Data: []byte("# Orphan\n")}
	return site
}

func TestMarkdownTwinLinksCanonicalHTML(t *testing.T) {
	app := New(canonicalSite(), Options{CanonicalOrigin: testOrigin + "/"})

	tests := []struct {
		target   string
		wantLink string
	}{
		{"/blog/hello.md", `<https://example.com/blog/hello>; rel="canonical"`},
		{"/about/index.md", `<https://example.com/about>; rel="canonical"`},
		{"/orphan.md", ""},
		{"/blog/hello", ""},
	}

	for _, tt := range tests {
		t.Run(tt.target, func(t *testing.T) {
			response := get(t, app, tt.target, nil)
			if response.Code != http.StatusOK {
				t.Fatalf("status = %d, want %d", response.Code, http.StatusOK)
			}
			if got := response.Header().Get("Link"); got != tt.wantLink {
				t.Errorf("Link = %q, want %q", got, tt.wantLink)
			}
		})
	}
}

func TestMarkdownTwinLinkSurvives304(t *testing.T) {
	app := New(canonicalSite(), Options{CanonicalOrigin: testOrigin})

	first := get(t, app, "/blog/hello.md", nil)
	second := get(t, app, "/blog/hello.md", http.Header{"If-None-Match": {first.Header().Get("ETag")}})

	if second.Code != http.StatusNotModified {
		t.Fatalf("status = %d, want %d", second.Code, http.StatusNotModified)
	}
	if got := second.Header().Get("Link"); got == "" {
		t.Error("304 dropped the Link header")
	}
}

func TestNoCanonicalOriginMeansNoLink(t *testing.T) {
	app := New(canonicalSite(), Options{})

	if got := get(t, app, "/blog/hello.md", nil).Header().Get("Link"); got != "" {
		t.Errorf("Link = %q, want none without CanonicalOrigin", got)
	}
}

func TestCanonicalRedirects(t *testing.T) {
	app := New(canonicalSite(), Options{
		CanonicalOrigin: testOrigin,
		AliasHosts:      []string{"www.example.com"},
		ForceHTTPS:      true,
	})

	tests := []struct {
		name         string
		method       string
		target       string
		host         string
		proto        string
		wantStatus   int
		wantLocation string
	}{
		{"trailing slash is removed", http.MethodGet, "/about/", "", "", http.StatusMovedPermanently, "/about"},
		{"query string is kept", http.MethodGet, "/about/?a=1&b=2", "", "", http.StatusMovedPermanently, "/about?a=1&b=2"},
		{"repeated trailing slashes collapse", http.MethodGet, "/about//", "", "", http.StatusMovedPermanently, "/about"},
		{"HEAD is redirected too", http.MethodHead, "/about/", "", "", http.StatusMovedPermanently, "/about"},
		{"slash on an unknown path still redirects", http.MethodGet, "/nope/", "", "", http.StatusMovedPermanently, "/nope"},
		{"double leading slash cannot escape the host", http.MethodGet, "//evil.example/", "", "", http.StatusMovedPermanently, "/evil.example"},
		{"backslash cannot escape the host", http.MethodGet, "/%5Cevil.example/", "", "", http.StatusMovedPermanently, "/%5Cevil.example"},
		{"tab cannot escape the host", http.MethodGet, "/%09/evil.example/", "", "", http.StatusMovedPermanently, "/%09/evil.example"},
		{"backslash stays encoded on the alias host", http.MethodGet, "/%5Cevil.example", "www.example.com", "", http.StatusMovedPermanently, "https://example.com/%5Cevil.example"},
		{"root is left alone", http.MethodGet, "/", "", "", http.StatusOK, ""},
		{"path without slash is served", http.MethodGet, "/about", "", "", http.StatusOK, ""},
		{"alias host moves to origin", http.MethodGet, "/about?x=1", "www.example.com", "", http.StatusMovedPermanently, "https://example.com/about?x=1"},
		{"alias host with port and case", http.MethodGet, "/", "WWW.Example.com:443", "", http.StatusMovedPermanently, "https://example.com/"},
		{"alias host and slash in one hop", http.MethodGet, "/about/", "www.example.com", "", http.StatusMovedPermanently, "https://example.com/about"},
		{"other hosts are served", http.MethodGet, "/about", "service-abc.a.run.app", "", http.StatusOK, ""},
		{"forwarded http moves to https", http.MethodGet, "/about?x=1", "example.com", "http", http.StatusMovedPermanently, "https://example.com/about?x=1"},
		{"forwarded http and slash in one hop", http.MethodGet, "/about/", "example.com", "http", http.StatusMovedPermanently, "https://example.com/about"},
		{"first forwarded value wins", http.MethodGet, "/about", "example.com", "https, http", http.StatusOK, ""},
		{"forwarded https is served", http.MethodGet, "/about", "example.com", "https", http.StatusOK, ""},
		{"other methods are not redirected", http.MethodPost, "/about/", "www.example.com", "http", http.StatusNotFound, ""},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			request := httptest.NewRequest(tt.method, tt.target, nil)
			if tt.host != "" {
				request.Host = tt.host
			}
			if tt.proto != "" {
				request.Header.Set("X-Forwarded-Proto", tt.proto)
			}

			response := app.Test(request)

			if response.Code != tt.wantStatus {
				t.Fatalf("status = %d, want %d", response.Code, tt.wantStatus)
			}
			if got := response.Header().Get("Location"); got != tt.wantLocation {
				t.Errorf("Location = %q, want %q", got, tt.wantLocation)
			}
			if tt.wantStatus == http.StatusMovedPermanently {
				if got := response.Header().Get("X-Content-Type-Options"); got != "nosniff" {
					t.Errorf("redirect lost the security headers")
				}
			}
		})
	}
}

func TestKeepTrailingSlashServesDirectoryIndex(t *testing.T) {
	app := New(canonicalSite(), Options{KeepTrailingSlash: true})

	response := get(t, app, "/about/", nil)

	if response.Code != http.StatusOK {
		t.Fatalf("status = %d, want %d", response.Code, http.StatusOK)
	}
}

func TestForceHTTPSOffIgnoresForwardedProto(t *testing.T) {
	app := New(canonicalSite(), Options{})

	response := get(t, app, "/about", http.Header{"X-Forwarded-Proto": {"http"}})

	if response.Code != http.StatusOK {
		t.Fatalf("status = %d, want %d", response.Code, http.StatusOK)
	}
}

func TestStrictTransportSecurity(t *testing.T) {
	const hsts = "max-age=31536000"

	with := get(t, New(canonicalSite(), Options{StrictTransportSecurity: hsts}), "/does-not-exist", nil)
	if got := with.Header().Get("Strict-Transport-Security"); got != hsts {
		t.Errorf("Strict-Transport-Security = %q, want %q", got, hsts)
	}

	without := get(t, newTestApp(t), "/", nil)
	if got := without.Header().Get("Strict-Transport-Security"); got != "" {
		t.Errorf("Strict-Transport-Security = %q, want none by default", got)
	}
}
