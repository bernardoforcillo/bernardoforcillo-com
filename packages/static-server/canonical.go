package staticserver

import (
	"net"
	"net/http"
	"net/url"
	"path"
	"strings"

	"github.com/buildwithgo/amaro"
)

// markdownExt is the extension of the markdown twins the build emits next to
// each content page: /blog/x is the HTML, /blog/x.md its source.
const markdownExt = ".md"

// canonicalRedirect answers, with a single 301, every GET or HEAD that is not
// already on its canonical URL:
//
//   - a request on one of aliasHosts (www.example.com) moves to origin, with
//     the same path and query;
//   - a path with a trailing slash (/blog/) loses it, unless keepSlash is set.
//     "/" is left alone;
//   - when forceHTTPS is set, a request a proxy reports as plain HTTP
//     (X-Forwarded-Proto: http) moves to https on the same host.
//
// All rules are folded into one Location so a request that breaks several costs
// one hop, not two. The path is cleaned first, so "//evil.example/" becomes
// "/evil.example", and re-encoded, so "/%5Cevil.example/" stays
// "/%5Cevil.example": neither can turn into a protocol-relative Location.
//
// On Cloud Run the HTTPS rule is a guard, not the fix: the platform answers
// plain HTTP itself, with a 302, before the request reaches the container. It
// matters only behind a proxy that forwards HTTP, such as a load balancer
// without its own redirect.
func canonicalRedirect(origin string, aliasHosts []string, keepSlash, forceHTTPS bool) amaro.Middleware {
	aliases := make(map[string]bool, len(aliasHosts))
	for _, host := range aliasHosts {
		aliases[strings.ToLower(host)] = true
	}

	return func(next amaro.Handler) amaro.Handler {
		return func(c *amaro.Context) error {
			request := c.Request
			if request.Method != http.MethodGet && request.Method != http.MethodHead {
				return next(c)
			}

			moveHost := origin != "" && aliases[requestHost(request)]

			urlPath := request.URL.Path
			moveSlash := !keepSlash && len(urlPath) > 1 && strings.HasSuffix(urlPath, "/")

			moveScheme := forceHTTPS && forwardedInsecure(request)

			if !moveHost && !moveSlash && !moveScheme {
				return next(c)
			}

			// path.Clean drops the trailing slash and collapses repeated ones.
			target := path.Clean("/" + urlPath)
			if !moveSlash && strings.HasSuffix(urlPath, "/") && target != "/" {
				// Only the host or scheme is moving: keep the path as asked for.
				target += "/"
			}
			// Re-encode the decoded path: a raw "\" or control character in
			// Location (from /%5Cevil.example/) is read by browsers as "//" and
			// would leave the site.
			target = (&url.URL{Path: target}).EscapedPath()
			switch {
			case moveHost:
				target = origin + target
			case moveScheme:
				target = "https://" + request.Host + target
			}
			if request.URL.RawQuery != "" {
				target += "?" + request.URL.RawQuery
			}

			// A permanent redirect may be cached by browsers and crawlers alike,
			// which is the point: the canonical URL is not going to change.
			c.Writer.Header().Set("Cache-Control", "public, max-age=3600")
			return c.Redirect(http.StatusMovedPermanently, target)
		}
	}
}

// forwardedInsecure reports whether the nearest proxy says the client spoke
// plain HTTP. Only the first X-Forwarded-Proto value is read: that is the one
// the outermost proxy wrote.
func forwardedInsecure(request *http.Request) bool {
	proto, _, _ := strings.Cut(request.Header.Get("X-Forwarded-Proto"), ",")
	return strings.EqualFold(strings.TrimSpace(proto), "http")
}

// requestHost returns the lowercase host the client asked for, without a port.
func requestHost(request *http.Request) string {
	host := request.Host
	if h, _, err := net.SplitHostPort(host); err == nil {
		host = h
	}
	return strings.ToLower(host)
}

// linkCanonicalMarkdown gives every markdown twin a Link: rel="canonical"
// header pointing at the HTML page it was generated from, so a search engine
// that crawls /blog/x.md consolidates it into /blog/x instead of indexing a
// duplicate. A twin whose HTML page is not in the build gets no header: a
// canonical pointing at a 404 is worse than none.
func linkCanonicalMarkdown(index map[string]*asset, origin string) {
	if origin == "" {
		return
	}

	for name, prepared := range index {
		if !strings.HasSuffix(name, markdownExt) {
			continue
		}

		htmlPath := "/" + strings.TrimSuffix(name, markdownExt)
		if strings.HasSuffix(htmlPath, "/index") {
			// /blog/index.md describes /blog.
			htmlPath = strings.TrimSuffix(htmlPath, "/index")
			if htmlPath == "" {
				htmlPath = "/"
			}
		}

		page, ok := lookup(index, htmlPath)
		if !ok || page == prepared || !strings.HasPrefix(page.contentType, "text/html") {
			continue
		}

		prepared.link = "<" + origin + htmlPath + `>; rel="canonical"`
	}
}
