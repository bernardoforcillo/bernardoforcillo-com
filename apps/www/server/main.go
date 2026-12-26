// Command server serves the prerendered bernardoforcillo.com build from inside
// the binary. The embed lives here rather than in the library because go:embed
// can only reach files inside its own module.
package main

import (
	"embed"
	"io/fs"
	"log"
	"os"

	staticserver "github.com/bernardoforcillo/bernardoforcillo-com/packages/static-server"
)

// dist is filled by the Docker build, which copies apps/www/dist/client here
// before compiling. The committed .gitkeep keeps this pattern matching - and so
// the package compiling - on a clean checkout.
//
//go:embed all:dist
var embedded embed.FS

func main() {
	site, err := fs.Sub(embedded, "dist")
	if err != nil {
		log.Fatalf("server: cannot open the embedded site: %v", err)
	}

	app := staticserver.New(site, staticserver.Options{
		NotFoundPath: "404/index.html",
		AssetPrefix:  "/assets/",
		ConfigEnv:    []string{"GTM_ID", "POSTHOG_KEY", "POSTHOG_HOST"},
		// Markdown twins (/blog/x.md) point search engines at their HTML page,
		// and www answers with a 301 to the apex. /x/ -> /x is on by default.
		CanonicalOrigin: "https://bernardoforcillo.com",
		AliasHosts:      []string{"www.bernardoforcillo.com"},
		// Cloud Run answers plain HTTP with its own 302 before the request gets
		// here, so this only matters if a proxy that forwards HTTP is ever put
		// in front. HSTS is what actually stops browsers from asking over HTTP.
		ForceHTTPS: true,
		// No includeSubDomains or preload yet: add them once every subdomain,
		// www included, is confirmed to serve HTTPS.
		StrictTransportSecurity: "max-age=31536000",
	})

	// app.Run installs the SIGTERM and interrupt handlers and gives in-flight
	// requests five seconds to finish, well inside the pod's 30s termination
	// grace period.
	if err := app.Run(listenPort(os.Getenv("PORT"))); err != nil {
		log.Fatalf("server: %v", err)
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
