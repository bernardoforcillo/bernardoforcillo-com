---
title: Amaro
seoTitle: 'Amaro: zero-allocation Go web framework for net/http'
description: 'Amaro is an open-source Go web framework with zero-allocation hot paths and secure defaults, compatible with net/http, ConnectRPC, gRPC and React/Vite.'
date: 2026-06-11
updated: 2026-12-16
stack:
  - Go
  - net/http
  - ConnectRPC
  - gRPC
  - React
  - Vite
repoUrl: https://github.com/bernardoforcillo/amaro
demoUrl: https://pkg.go.dev/github.com/bernardoforcillo/amaro
source:
  language: Go
  version: 0.5.0
  license: https://opensource.org/license/mit
---

**Amaro is an open-source web framework for Go** with a Hono-like API. Its request hot paths make no allocations, security protections are on by default, and it is plain `net/http`, so any `http.Handler` plugs in. I maintain it.

| | |
| --- | --- |
| Latest version | v0.5.0, released 8 December 2026 |
| Module | `github.com/bernardoforcillo/amaro` |
| Requires | Go 1.25 or newer |
| Licence | MIT |
| Core dependencies | Go standard library only |

## Architecture and trade-offs

Amaro uses the standard Go HTTP abstraction to stay compatible with existing handlers. Its core focuses on routing, middleware and secure defaults while applications retain responsibility for their own service contracts and business logic.

<div class="not-prose grid gap-2 rounded-xl border border-deep-blue-200 p-4 text-sm" role="img" aria-label="Request passes through net/http, Amaro middleware and routing, then an application handler">
  <div class="rounded-lg bg-deep-blue-100 p-3">net/http request</div>
  <div aria-hidden="true">↓</div>
  <div class="rounded-lg bg-deep-blue-100 p-3">Amaro middleware and routing</div>
  <div aria-hidden="true">↓</div>
  <div class="rounded-lg bg-deep-blue-100 p-3">Application handler or RPC service</div>
</div>

The standard-library interface makes it possible to benchmark the framework in isolation. Clone the [source repository](https://github.com/bernardoforcillo/amaro), then run the test suites and benchmarks with:

```sh
go test ./...
go test -bench=. -benchmem ./...
```

Compare allocations per operation and latency on the same machine and Go version. Read the [single-binary Go and React architecture guide](/blog/engineering/go-react-connectrpc-single-binary) for a related deployment pattern. Track releases on [GitHub](https://github.com/bernardoforcillo/amaro/releases).

## Install

```sh
go get github.com/bernardoforcillo/amaro
```

## Quick start

```go
package main

import (
	"log"
	"net/http"

	"github.com/bernardoforcillo/amaro"
	"github.com/bernardoforcillo/amaro/routers"
)

func main() {
	app := amaro.New(amaro.WithRouter(routers.NewTrieRouter()))

	app.GET("/users/:id", func(c *amaro.Context) error {
		return c.JSON(http.StatusOK, map[string]string{"id": c.PathParam("id")})
	})

	log.Fatal(app.Run("8080"))
}
```

## Routing and groups

Path parameters (`:id`), catch-all segments (`*path`) and static routes can be combined; a static route such as `/users/me` wins over `/users/:id`. A group adds a prefix and its own middleware.

```go
api := app.Group("/api")
api.Use(requireKey)

api.GET("/users/me", currentUser)
api.GET("/users/:id", showUser) // c.PathParam("id")

app.GET("/files/*path", serveFile) // c.PathParam("path")
```

## Errors

A handler returns an `error`. Return an `HTTPError` to choose the status and the message the client sees; any other error is logged and answered with a generic status text.

```go
func requireKey(next amaro.Handler) amaro.Handler {
	return func(c *amaro.Context) error {
		if c.GetHeader("X-API-Key") == "" {
			return amaro.NewHTTPError(http.StatusUnauthorized, "missing API key")
		}
		return next(c)
	}
}
```

A middleware is just a function from `Handler` to `Handler`. This one only checks that a key is present; a real one must compare it, in constant time.

## Testing

`app.Test` serves a request in memory and returns the recorded response, so handler tests need no network:

```go
req := httptest.NewRequest(http.MethodGet, "/api/users/42", nil)
res := app.Test(req)
// res.Code, res.Body
```

## Zero-allocation hot paths

Routing, path and query parameters, `String` and `HTML` responses and 404s do not allocate, and an allocation test in the repository checks it on every run. The router is a trie with lock-free lookups.

The repository's own benchmark, run on v0.5.0 with Go 1.26.0 on an Apple M4:

| Request | Time | Allocations |
| --- | --- | --- |
| Static route | 58 ns | 0 |
| Path parameter | 77 ns | 0 |
| `String` response | 68 ns | 0 |
| Query parameter | 200 ns | 0 |
| Small JSON response | 211 ns | 0 |
| Not found | 154 ns | 0 |

These time the framework's in-memory request handling, not a server under load, and larger JSON values do allocate. Reproduce them with `go test -run '^$' -bench BenchmarkHotPaths -benchmem .`

## Secure by default

Every `amaro.New()` application gets these without configuration:

- a panicking handler returns a generic 500, and the stack is logged;
- internal errors never reach clients, only `*amaro.HTTPError` messages do;
- request bodies are limited to 4 MiB;
- slow clients are cut off by header and idle timeouts.

Browser-facing applications should also add the `Secure` and `CSRF` middleware. The [security notes](https://github.com/bernardoforcillo/amaro/blob/main/security.md) list every default and how to change it.

## ConnectRPC and gRPC

`app.Mount` serves a ConnectRPC handler to Connect, gRPC and gRPC-Web clients from one server, with your middleware in front. gRPC needs HTTP/2: `RunTLS` provides it, and `WithH2C()` adds it over plain TCP behind a proxy that terminates TLS.

## React, Vite and TanStack in one binary

The `addons/vite` package serves a Vite-built single-page application, embedded in the Go binary, from the same origin as the API. In development it proxies the Vite dev server with hot reload. Server-side rendering with TanStack Start still needs a Node server. The [step-by-step guide](/blog/engineering/go-react-connectrpc-single-binary) shows the whole setup.

## Middleware and addons

Basic, key, session and role-based authentication, JWT, OAuth2, CORS, CSRF, rate limiting, compression, caching, sessions, WebSocket, server-sent events, static files and OpenAPI v3 generation.

## Upgrading to v0.5.0

Versions up to v0.4.x were published as `github.com/buildwithgo/amaro`. Change your imports to the new path, then check the breaking changes in the [release notes](https://github.com/bernardoforcillo/amaro/releases/tag/v0.5.0): error responses, the body limit and several middleware defaults changed.

```sh
grep -rl 'github.com/buildwithgo/amaro' --include='*.go' . \
  | xargs sed -i 's#github.com/buildwithgo/amaro#github.com/bernardoforcillo/amaro#g'
go get github.com/bernardoforcillo/amaro@v0.5.0
go mod tidy
```

On macOS, use `sed -i ''`.

## Frequently asked questions

### What is Amaro?

An open-source web framework for Go, licensed under MIT, with a Hono-like API on top of `net/http`.

### Is Amaro compatible with net/http?

Yes. Any `http.Handler` can be mounted, including ConnectRPC, grpc-gateway and existing middleware.

### Does Amaro support gRPC?

Yes, through ConnectRPC handlers, which answer Connect, gRPC and gRPC-Web clients over HTTP/2.

### Why did the module path change?

The project moved to `github.com/bernardoforcillo/amaro` with v0.5.0. The older versions are retracted under the new path, so dependencies and imports have to be updated.
