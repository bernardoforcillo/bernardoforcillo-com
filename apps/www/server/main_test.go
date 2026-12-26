package main

import (
	"bytes"
	"io/fs"
	"log"
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"testing"
	"testing/fstest"

	"github.com/bernardoforcillo/amaro"
)

const testManifest = `{
  "version": 2,
  "origin": "https://bernardoforcillo.com",
  "trailingSlash": "never",
  "aliasHosts": ["www.bernardoforcillo.com"],
  "generatedAt": "2026-12-26T10:00:00Z",
  "routes": [
    {"path": "/", "file": "index.html", "kind": "static", "index": true},
    {"path": "/about", "file": "about/index.html", "kind": "static", "index": true,
     "canonical": "/about", "alternates": [{"path": "/about.md", "type": "text/markdown"}]},
    {"path": "/blog/security/cra-engineering", "file": "blog/security/cra-engineering/index.html",
     "kind": "static", "index": true}
  ],
  "redirects": [
    {"from": "/blog/security/cra-for-ctos", "to": "/blog/security/cra-engineering", "status": 301}
  ],
  "notFound": "404/index.html"
}`

func testDist() fstest.MapFS {
	file := func(body string) *fstest.MapFile { return &fstest.MapFile{Data: []byte(body)} }
	return fstest.MapFS{
		"site-manifest.json": file(testManifest),
		"index.html":         file("<!doctype html><title>home</title>"),
		"about/index.html":   file("<!doctype html><title>about</title>"),
		"about.md":           file("# About\n"),
		"blog/security/cra-engineering/index.html": file("<!doctype html><title>cra</title>"),
		"404/index.html":   file("<!doctype html><title>not found</title>"),
		"assets/app.js":    file("console.log('identity')"),
		"assets/app.js.br": file("brotli bytes"),
	}
}

func testEnv(values map[string]string) func(string) string {
	return func(name string) string { return values[name] }
}

func testApp(t *testing.T) *amaro.App {
	t.Helper()
	app, err := newApp(testDist(), testEnv(map[string]string{
		"GTM_ID":       "GTM-TEST",
		"POSTHOG_KEY":  "phc_test",
		"POSTHOG_HOST": "https://eu.i.posthog.com",
		"SECRET":       "must not leak",
	}))
	if err != nil {
		t.Fatalf("newApp: %v", err)
	}
	return app
}

// serve runs one request. host and header are optional.
func serve(app *amaro.App, method, target, host string, header map[string]string) *httptest.ResponseRecorder {
	request := httptest.NewRequest(method, target, nil)
	if host != "" {
		request.Host = host
	}
	for name, value := range header {
		request.Header.Set(name, value)
	}
	return app.Test(request)
}

func wantStatus(t *testing.T, response *httptest.ResponseRecorder, status int) {
	t.Helper()
	if response.Code != status {
		t.Fatalf("status = %d, want %d", response.Code, status)
	}
}

func wantHeader(t *testing.T, response *httptest.ResponseRecorder, name, want string) {
	t.Helper()
	if got := response.Header().Get(name); got != want {
		t.Errorf("%s = %q, want %q", name, got, want)
	}
}

func TestConfigJS(t *testing.T) {
	app := testApp(t)
	response := serve(app, http.MethodGet, "/config.js", "", nil)

	wantStatus(t, response, http.StatusOK)
	want := `globalThis.__APP_CONFIG__=Object.freeze({"GTM_ID":"GTM-TEST","POSTHOG_KEY":"phc_test","POSTHOG_HOST":"https://eu.i.posthog.com"});`
	if got := response.Body.String(); got != want {
		t.Errorf("body = %q, want %q", got, want)
	}
	wantHeader(t, response, "Content-Type", "application/javascript")
	wantHeader(t, response, "Cache-Control", "no-cache")
	wantHeader(t, response, "Strict-Transport-Security", "max-age=31536000")
	wantHeader(t, response, "X-Content-Type-Options", "nosniff")
	wantHeader(t, response, "X-Frame-Options", "DENY")
	wantHeader(t, response, "Referrer-Policy", "strict-origin-when-cross-origin")

	head := serve(app, http.MethodHead, "/config.js", "", nil)
	wantStatus(t, head, http.StatusOK)
	if head.Body.Len() != 0 {
		t.Errorf("HEAD body has %d bytes, want none", head.Body.Len())
	}
}

func TestRenderConfigScript(t *testing.T) {
	got := renderConfigScript([]string{"GTM_ID", "UNSET"}, testEnv(map[string]string{
		"GTM_ID": `</script><script>`,
	}))
	want := `globalThis.__APP_CONFIG__=Object.freeze({"GTM_ID":"\u003c/script\u003e\u003cscript\u003e"});`
	if got != want {
		t.Fatalf("renderConfigScript = %s, want %s", got, want)
	}
}

func TestOldSlugRedirect(t *testing.T) {
	response := serve(testApp(t), http.MethodGet, "/blog/security/cra-for-ctos?utm_source=x", "", nil)

	wantStatus(t, response, http.StatusMovedPermanently)
	wantHeader(t, response, "Location", "/blog/security/cra-engineering?utm_source=x")
}

func TestNotFound404(t *testing.T) {
	response := serve(testApp(t), http.MethodGet, "/does-not-exist", "", nil)

	wantStatus(t, response, http.StatusNotFound)
	if got := response.Body.String(); got != "<!doctype html><title>not found</title>" {
		t.Errorf("body = %q, want 404/index.html", got)
	}
	wantHeader(t, response, "Content-Type", "text/html; charset=utf-8")
}

func TestHealthz(t *testing.T) {
	response := serve(testApp(t), http.MethodGet, "/healthz", "", nil)

	wantStatus(t, response, http.StatusOK)
	if got := response.Body.String(); got != "ok" {
		t.Errorf("body = %q, want ok", got)
	}
}

func TestWwwToApex(t *testing.T) {
	app := testApp(t)
	tests := []struct{ target, want string }{
		{"/about?x=1", "https://bernardoforcillo.com/about?x=1"},
		{"/about/", "https://bernardoforcillo.com/about"},
		{"/config.js", "https://bernardoforcillo.com/config.js"},
	}
	for _, tt := range tests {
		response := serve(app, http.MethodGet, tt.target, "www.bernardoforcillo.com", nil)
		wantStatus(t, response, http.StatusMovedPermanently)
		wantHeader(t, response, "Location", tt.want)
	}
}

func TestForceHTTPS(t *testing.T) {
	app := testApp(t)
	for _, target := range []string{"/about", "/config.js"} {
		response := serve(app, http.MethodGet, target, "bernardoforcillo.com",
			map[string]string{"X-Forwarded-Proto": "http"})
		wantStatus(t, response, http.StatusMovedPermanently)
		wantHeader(t, response, "Location", "https://bernardoforcillo.com"+target)
	}
}

func TestTrailingSlash(t *testing.T) {
	response := serve(testApp(t), http.MethodGet, "/about/", "", nil)

	wantStatus(t, response, http.StatusMovedPermanently)
	wantHeader(t, response, "Location", "/about")
}

func TestRedirectStaysOnSite(t *testing.T) {
	app := testApp(t)
	tests := []struct{ target, want string }{
		{"/%5Cevil.example/", "/%5Cevil.example"},
		{"/%09/evil.example/", "/%09/evil.example"},
		{"//evil.example/", "/evil.example"},
		{"/%2F%2Fevil.example/", "/evil.example"},
	}
	for _, tt := range tests {
		t.Run(tt.target, func(t *testing.T) {
			response := serve(app, http.MethodGet, tt.target, "", nil)

			wantStatus(t, response, http.StatusMovedPermanently)
			location := response.Header().Get("Location")
			if !strings.HasPrefix(location, "/") || strings.HasPrefix(location, "//") || strings.HasPrefix(location, `/\`) {
				t.Fatalf("Location %q leaves the site", location)
			}
			wantHeader(t, response, "Location", tt.want)
		})
	}
}

func TestMarkdownTwinCanonical(t *testing.T) {
	response := serve(testApp(t), http.MethodGet, "/about.md", "", nil)

	wantStatus(t, response, http.StatusOK)
	wantHeader(t, response, "Link", `<https://bernardoforcillo.com/about>; rel="canonical"`)
}

func TestAssetsAreImmutableAndPrecompressed(t *testing.T) {
	app := testApp(t)

	identity := serve(app, http.MethodGet, "/assets/app.js", "", nil)
	wantStatus(t, identity, http.StatusOK)
	wantHeader(t, identity, "Cache-Control", "public, max-age=31536000, immutable")
	wantHeader(t, identity, "Content-Encoding", "")

	brotli := serve(app, http.MethodGet, "/assets/app.js", "", map[string]string{"Accept-Encoding": "br"})
	wantStatus(t, brotli, http.StatusOK)
	wantHeader(t, brotli, "Content-Encoding", "br")
	if got := brotli.Body.String(); got != "brotli bytes" {
		t.Errorf("body = %q, want the .br sidecar", got)
	}
}

func TestAccessLog(t *testing.T) {
	app := testApp(t)
	tests := []struct{ target, want string }{
		{"/about", "GET /about 200"},
		{"/does-not-exist", "GET /does-not-exist 404"},
		{"/healthz", ""},
	}
	for _, tt := range tests {
		var captured bytes.Buffer
		log.SetOutput(&captured)
		serve(app, http.MethodGet, tt.target, "", nil)
		log.SetOutput(os.Stderr)

		logged := captured.String()
		if tt.want == "" && logged != "" {
			t.Errorf("%s logged %q, want nothing", tt.target, logged)
		}
		if !strings.Contains(logged, tt.want) {
			t.Errorf("%s log = %q, want %q", tt.target, logged, tt.want)
		}
	}
}

// A build without a manifest would lose every redirect and the 404 page, and
// fall back to single-page-app serving: the server must refuse to start.
func TestNewAppRequiresManifest(t *testing.T) {
	dist := testDist()
	delete(dist, "site-manifest.json")

	for name, fsys := range map[string]fs.FS{"missing": dist, "corrupt": fstest.MapFS{
		"site-manifest.json": &fstest.MapFile{Data: []byte("{")},
	}} {
		if _, err := newApp(fsys, testEnv(nil)); err == nil {
			t.Errorf("%s manifest: newApp returned no error", name)
		}
	}
}

func TestListenPort(t *testing.T) {
	tests := []struct {
		name string
		env  string
		want string
	}{
		{"defaults to 3000", "", "3000"},
		{"honours PORT", "8080", "8080"},
		{"passes through a port with a colon", ":9000", ":9000"},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if got := listenPort(tt.env); got != tt.want {
				t.Fatalf("listenPort(%q) = %q, want %q", tt.env, got, tt.want)
			}
		})
	}
}

// The decoded path may hold a newline: logged as is, a request could forge
// log lines.
func TestAccessLogEscapesPath(t *testing.T) {
	app := testApp(t)
	var captured bytes.Buffer
	log.SetOutput(&captured)
	defer log.SetOutput(os.Stderr)

	serve(app, http.MethodGet, "/a%0Aforged", "", nil)

	logged := captured.String()
	if !strings.Contains(logged, "GET /a%0Aforged 404") || strings.Count(logged, "\n") != 1 {
		t.Fatalf("log = %q, want one line with the escaped path", logged)
	}
}
