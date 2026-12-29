// Command server serves the prerendered bernardoforcillo.com build from inside
// the binary, with amaro's addons/vite and the build's site-manifest.json. The
// manifest owns the routes, redirects, alias hosts and 404 page.
package main

import (
	"embed"
	"encoding/json"
	"errors"
	"fmt"
	"io/fs"
	"log"
	"net/http"
	"os"
	"strconv"
	"strings"
	"time"

	"github.com/bernardoforcillo/amaro"
	"github.com/bernardoforcillo/amaro/addons/site"
	"github.com/bernardoforcillo/amaro/addons/vite"
	"github.com/bernardoforcillo/amaro/middlewares"
	"github.com/bernardoforcillo/amaro/routers"
)

// dist is filled by the Docker build, which copies apps/www/dist/client here
// before compiling. The committed .gitkeep keeps this pattern matching - and so
// the package compiling - on a clean checkout.
//
//go:embed all:dist
var embedded embed.FS

const healthPath = "/healthz"

// configEnv lists the environment variables /config.js exposes. Anything not
// listed here never reaches the browser.
var configEnv = []string{"GTM_ID", "POSTHOG_KEY", "POSTHOG_HOST"}

var siteOptions = site.Options{
	// No includeSubDomains or preload yet: add them once every subdomain,
	// www included, is confirmed to serve HTTPS.
	HSTS:       "max-age=31536000",
	HealthPath: healthPath,
	// Cloud Run answers plain HTTP itself before the request gets here, so this
	// only matters behind a proxy that forwards HTTP.
	ForceHTTPS: true,
}

func main() {
	dist, err := fs.Sub(embedded, "dist")
	if err != nil {
		log.Fatalf("server: cannot open the embedded site: %v", err)
	}
	app, err := newApp(dist, os.Getenv)
	if err != nil {
		log.Fatalf("server: %v", err)
	}

	// app.Run installs the SIGTERM and interrupt handlers and gives in-flight
	// requests five seconds to finish, well inside the pod's 30s termination
	// grace period.
	if err := app.Run(listenPort(os.Getenv("PORT"))); err != nil {
		log.Fatalf("server: %v", err)
	}
}

// newApp builds the application over a `vite build` output. It fails on a build
// without a valid site-manifest.json: serving it anyway would drop every
// redirect and answer unknown paths with the home page.
func newApp(dist fs.FS, env func(string) string) (*amaro.App, error) {
	manifest, err := vite.LoadManifest(dist)
	if err != nil {
		return nil, err
	}
	if manifest == nil {
		return nil, errors.New("the build has no site-manifest.json")
	}

	app := amaro.New(amaro.WithRouter(routers.NewTrieRouter()))
	app.Use(accessLog())

	// The manifest's middleware only wraps the site's own routes, so /config.js
	// takes it explicitly to get the same headers and host and https redirects.
	config := configHandler(renderConfigScript(configEnv, env))
	chain := []amaro.Middleware{securityHeaders, site.Middleware(manifest, siteOptions)}
	if err := app.GET("/config.js", config, chain...); err != nil {
		return nil, err
	}
	if err := app.HEAD("/config.js", config, chain...); err != nil {
		return nil, err
	}

	if err := vite.Register(app, vite.Config{Dist: dist, Manifest: manifest, Site: siteOptions}); err != nil {
		return nil, fmt.Errorf("cannot serve the site: %w", err)
	}
	return app, nil
}

// accessLog writes one plain line per request, leaving out the health probes.
// amaro's Logger has no skip option, and its default line carries ANSI colours.
func accessLog() amaro.Middleware {
	logger := middlewares.Logger(middlewares.WithLoggerLogFunc(
		func(logger *log.Logger, duration time.Duration, c *amaro.Context, status int) {
			logger.Printf("%s %s %d %s", c.Request.Method, c.Request.URL.EscapedPath(), status,
				duration.Round(time.Microsecond))
		}))

	return func(next amaro.Handler) amaro.Handler {
		logged := logger(next)
		return func(c *amaro.Context) error {
			if c.Request.URL.Path == healthPath {
				return next(c)
			}
			return logged(c)
		}
	}
}

// securityHeaders stamps the headers addons/site puts on the site's responses.
func securityHeaders(next amaro.Handler) amaro.Handler {
	return func(c *amaro.Context) error {
		c.SetHeader("X-Content-Type-Options", "nosniff")
		c.SetHeader("Referrer-Policy", "strict-origin-when-cross-origin")
		c.SetHeader("X-Frame-Options", "DENY")
		return next(c)
	}
}

// renderConfigScript renders the allowlisted environment into a frozen global,
// so that values such as GTM_ID reach the browser without being baked into the
// image at build time.
//
// An empty variable is omitted, so the bootstrap can tell "not configured" and
// no-op cleanly. Values go through encoding/json, whose HTML escaping rewrites
// <, > and & as \u escapes, so a value can never close the script element.
func renderConfigScript(names []string, env func(string) string) string {
	var entries []string
	for _, name := range names {
		value := env(name)
		if value == "" {
			continue
		}
		// Marshalling a string cannot fail.
		key, _ := json.Marshal(name)
		encoded, _ := json.Marshal(value)
		entries = append(entries, string(key)+":"+string(encoded))
	}
	return "globalThis.__APP_CONFIG__=Object.freeze({" + strings.Join(entries, ",") + "});"
}

// configHandler serves a script rendered once at startup: the environment of a
// pod does not change while it runs.
func configHandler(script string) amaro.Handler {
	body := []byte(script)

	return func(c *amaro.Context) error {
		c.SetHeader("Content-Type", "application/javascript")
		c.SetHeader("Cache-Control", "no-cache")
		c.SetHeader("Content-Length", strconv.Itoa(len(body)))
		c.Writer.WriteHeader(http.StatusOK)
		if c.Request.Method == http.MethodHead {
			return nil
		}
		_, err := c.Writer.Write(body)
		return err
	}
}

// listenPort turns the PORT environment variable into the address amaro's Run
// expects, which prefixes a colon itself when one is missing.
func listenPort(port string) string {
	if port == "" {
		return "3000"
	}
	return port
}
