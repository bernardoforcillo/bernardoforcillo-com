---
title: 'From blocks to platform, and from a monolith to blocks'
seoTitle: 'From blocks to platform: an internal platform, or a monolith split'
description: 'When a set of blocks becomes an internal development platform, how to measure it, and how to reach the same place from an inherited monolith: security at the edge first, the contract as it is, a translation layer, shadow reads, routing, and the data last.'
date: 2026-12-06
tags:
  - platform engineering
  - internal developer platform
  - strangler fig
  - modular monolith
  - dora metrics
  - legacy modernisation
  - secure by design
  - minimum scalable product
about:
  - name: CNCF Platforms White Paper
    url: https://tag-app-delivery.cncf.io/whitepapers/platforms/
    type: CreativeWork
mentions:
  - name: Strangler Fig Application (Martin Fowler)
    url: https://martinfowler.com/bliki/StranglerFigApplication.html
    type: CreativeWork
  - name: Branch By Abstraction (Martin Fowler)
    url: https://martinfowler.com/bliki/BranchByAbstraction.html
    type: CreativeWork
  - name: DORA software delivery performance metrics
    url: https://dora.dev/guides/dora-metrics/
    type: CreativeWork
  - name: Team Topologies
    url: https://teamtopologies.com/key-concepts
    type: CreativeWork
  - name: "Hyrum's Law"
    url: https://www.hyrumslaw.com/
    type: DefinedTerm
---

**Key takeaways**

- A set of blocks becomes a **platform** when the work that keeps the
  blocks shared outgrows anyone's spare time. Shared work means the
  interceptors, the paved road, the keys and the schema options. At that
  point it needs an owner who treats it as a product, with the feature
  teams as its users.
- **Measure the platform by its users' delivery.** That means the DORA
  metrics, plus the adoption numbers the platform already produces: how
  many artefacts arrive with the road's provenance, how many procedures
  have policies, how many fields have classes.
- A platform change touches every block, so it is a **large-scale
  change**. It is safe only because the descriptor-driven tests of the
  earlier articles fail when a block is missed.
- **Blocks are not microservices.** A modular monolith with enforced
  boundaries is a valid, often better, way to run them. Split a block
  out when its scaling or release cadence demands it.
- From an inherited monolith, the order matters:
  1. security at the edge first, in report-only mode until every route
     has a rule;
  2. then the contract as the system behaves today, quirks included;
  3. then a translation between the old routes and the new procedures;
  4. then shadow reads compared on decoded messages;
  5. then routing, one procedure at a time;
  6. the data last.

_Part of a series on building digital products as small platforms of
secure blocks. Start with
[the manifesto](/blog/engineering/minimum-scalable-product); the previous
article is
[Data and privacy as a block](/blog/engineering/data-and-privacy-block)._

## What the blocks add up to

The [manifesto](/blog/engineering/minimum-scalable-product) made a
claim: build a few blocks with contracts and security inside them, and
the set of blocks grows into an internal development platform. Twelve
articles later, the platform can be listed.

| Capability | Where it lives | Article |
|------------|----------------|---------|
| Contracts, codegen and compatibility | `.proto` files, `buf` | [Contracts](/blog/engineering/protobuf-connect-contracts), [compounding value](/blog/engineering/compounding-value-of-contracts) |
| Identity, policy and tenancy | Interceptors, policy table, RLS | [Identity and authorization](/blog/engineering/identity-and-authorization-block) |
| Secrets, keys and rotation | Key service, key ring, envelope encryption | [Secrets, configuration and keys](/blog/engineering/secrets-configuration-keys) |
| Audit and observability | Interceptors, outbox, hash chain, OpenTelemetry | [Audit log and observability](/blog/engineering/audit-log-observability) |
| Threat model and review triggers | `THREATS.yaml`, surface file | [Threat model](/blog/engineering/threat-model-the-blocks) |
| Build, provenance, signing, SBOM | The paved road | [The paved road](/blog/engineering/paved-road) |
| Security properties as tests | Descriptor walks, race and fuzz tests | [Testing the blocks](/blog/engineering/testing-the-blocks) |
| Updates and deprecation | Signed manifests, cohorts, deprecation policy | [Updates and lifecycle](/blog/engineering/updates-and-lifecycle) |
| Data classes, export, erasure | Schema options, per-subject keys | [Data and privacy](/blog/engineering/data-and-privacy-block) |

None of these rows is a product feature. Each one is something every
feature gets without asking, and most of them work by reading the same
schema. That is the platform.

What the table does not show is who owns it. In the first months, the
answer is "whoever built the first blocks", and that is right: a
platform team for five blocks would be the over-engineering the
[manifesto](/blog/engineering/minimum-scalable-product) warned against.
This article is about the point where that answer stops working, and
about the other way to arrive here, from a system that already exists.

## When the blocks become a platform

The manifesto put "a dedicated platform team" under "can wait", with a
signal: feature teams spend a noticeable share of their time maintaining
shared blocks, or start copying them instead of reusing them. Copying is
the clearer of the two. When a team forks the authorization interceptor
because changing the shared one takes too long, the platform has users
who are not being served.

Team Topologies describes the team that serves them. A platform team is
"a grouping of other team types that provide a compelling internal
product to accelerate delivery by Stream-aligned teams". The CNCF's
[platforms white paper](https://tag-app-delivery.cncf.io/whitepapers/platforms/)
makes the same point as an instruction: "Platform teams must treat their
platforms like products and develop them together with users".

Treating it as a product has concrete consequences for the platform this
series built:

- **It has a roadmap driven by its users.** The interceptors, generators
  and road change because feature teams need them to, not because the
  platform team finds them interesting. Team Topologies' idea of a
  thinnest viable platform describes the discipline: "just enough
  capability without unnecessary complexity".
- **It has interfaces, not just code.** The descriptor options
  (`data_class`, `deprecated`, `idempotency_level`) are the
  platform's API to feature teams. They are versioned and documented like
  any contract.
- **It keeps its promises in tests.** Every guarantee the platform makes,
  such as "every procedure has a policy" or "every field has a class",
  is a test that fails in the feature team's pull request, with a message
  that says how to fix it.

### Measure it by its users' delivery

A platform that cannot show its effect gets cut or grows without limit.
The [DORA metrics](https://dora.dev/guides/dora-metrics/) measure what
it is for, the delivery performance of the teams that use it:

- **Change lead time**: "The amount of time it takes for a change to go
  from committed to version control to deployed in production."
- **Deployment frequency**: "The number of deployments over a given
  period or the time between deployments."
- **Change fail rate**: "The ratio of deployments that require immediate
  intervention following a deployment."
- **Failed deployment recovery time**: "The time it takes to recover
  from a deployment that fails and requires immediate intervention."
- **Deployment rework rate**, the newest of the five: "The ratio of
  deployments that are unplanned but happen as a result of an incident
  in production."

The paved road produces the first two as a side effect. Each
deployment is a verified artefact with provenance naming its commit, so
lead time is the difference between two timestamps the road already
records. The other three need incidents linked to the deployments that
caused them, which is a habit of the incident process rather than a
feature of the pipeline.

The metrics show trends, not causes. A better lead time does not say
whether the platform or a quieter quarter produced it. With a handful of
deployments a week, the numbers are noisy: read them over quarters, not
weeks, and next to the adoption numbers below.

The platform's own health has numbers too, and the earlier articles
already produce them:

- **Adoption**: the share of deployed artefacts whose provenance names
  the road's builder. Leaving the road was allowed. This shows how often
  teams chose to.
- **Coverage**: procedures with a policy rule and fields with a data
  class, from descriptor walks that already exist. Once threat files
  link their tests, threats with a test as well.
- **Deprecation debt**: deprecated procedures still called, from the
  [lifecycle article](/blog/engineering/updates-and-lifecycle)'s metric.

The CNCF's platform engineering maturity model organises the same
ground into five aspects: investment, adoption, interfaces, operations
and measurement. It is a useful checklist for what the numbers above do
not yet cover.

### Changes to every block at once

A platform change, such as a new rule in the authorization interceptor
or a new required option, touches every block. *Software Engineering at
Google* calls this kind of work a large-scale change: "any set of
changes that are logically related but cannot practically be submitted
as a single atomic unit". Google splits such changes into shards and
lands them independently, with a tool it calls Rosie.

At the scale of a minimum scalable product, one pull request usually
still fits. What makes it safe at any scale is what the earlier articles
built in. The descriptor walks fail when a procedure is missed, the
affected-target selection of the
[paved road](/blog/engineering/paved-road) runs every block's tests when
shared code changes, and the surface file shows what moved. A platform
whose guarantees are tests can change all its blocks at once, because a
missed block breaks the build instead of production.

### A portal can wait

Developer portals are the most visible part of many platforms.
[Backstage](https://backstage.io/docs/overview/what-is-backstage),
"an open source framework for building developer portals", is a CNCF
incubating project. A minimum scalable product doesn't need one yet. Its
catalogue already exists, generated from the descriptors:

- the procedures;
- the policy rules;
- the data classes;
- the threat files;
- the owners.

A portal is worth it when the number of blocks and teams makes that
generated catalogue hard to navigate, and not before.

## Blocks are not microservices

A recurring misreading of this kind of architecture is that every block
must be a separate service. The series never required it. The
manifesto put separate deployments per block under "can wait", and
every mechanism since works whether the blocks run in one process or
many:

- an interceptor is the same code in front of an in-process handler as
  in front of a network one;
- the outbox works between modules as well as between services;
- the policy table does not care where a procedure runs.

Shopify described this shape in 2019: "A modular monolith is a system
where all of the code powers a single application and there are strictly
enforced boundaries between different domains." The important words are
*strictly enforced*. In a block platform the boundaries are the
contracts, and they are enforced by the same tools that enforce them
between services. A block calls another only through its generated
client, and the import graph shows every edge.

Martin Fowler's
[MonolithFirst](https://martinfowler.com/bliki/MonolithFirst.html)
observed in 2015 that "Almost all the successful microservice stories
have started with a monolith that got too big and was broken up". A
platform of blocks is a monolith that was built to be broken up. Split a
block into its own deployment when its scaling, its release cadence or
its failure isolation clearly differs from the rest. The contract makes
the split a deployment change for the interface, not a rewrite. It does
not make it free. A call that was in-process now has latency and can
fail partially, so timeouts, retries and the caller's failure handling
need redesign, and any transaction that spanned the two blocks has to
become something else, such as an outbox and a compensating step.

## From an inherited monolith to blocks

Most teams do not start from an empty repository. They inherit a
system that grew feature by feature: one database, authentication
scattered across controllers, logs written where someone needed them.
The series has assumed a fresh start. The same destination is reachable
from an inherited system, but the order of the steps is different, and
it matters.

Fowler's
[Strangler Fig](https://martinfowler.com/bliki/StranglerFigApplication.html)
names the overall approach: "a gradual process of modernization", in
which "we move bits of behavior from the legacy system into the new code
base". The steps below apply it with the tools of this series.

```tikz Extracting a block from an inherited monolith, in order.
% Alt: Six stages in a vertical flow. First, put the platform's edge in front of the monolith: authentication, policy and audit interceptors, in report-only mode until every route has a rule, so security improves before anything moves. Second, write the contract for one capability as the system behaves today, including its quirks. Third, translate between the monolith's old routes and the new procedures, by transcoding at the gateway or by limiting the next steps to callers moved to the generated client. Fourth, build the new block and shadow read-only calls to it, comparing decoded responses without serving them. Fifth, route procedures to the new block one at a time, with internal callers moved behind an abstraction. Sixth, move the data last, filled from the monolith through an outbox or change capture, never by dual writes.
\begin{tikzpicture}[node distance=0.4cm, st/.style={box, text width=4.2cm, font=\footnotesize}, side/.style={note, anchor=west, text width=3.6cm}]
  \node[st] (a) {1. Edge first: identity, policy, audit};
  \node[st, below=of a] (b) {2. Contract as it behaves today};
  \node[st, below=of b] (t) {3. Translate old routes to procedures};
  \node[st, below=of t] (c) {4. Shadow reads, compare decoded};
  \node[st, below=of c] (d) {5. Route procedures one by one};
  \node[hot, text width=4.2cm, font=\footnotesize, below=of d] (e) {6. Data last: outbox or change capture};
  \foreach \u/\v in {a/b, b/t, t/c, c/d, d/e}{\draw[flow] (\u) -- (\v);}
  \node[side] at ([xshift=0.3cm]a.east) {report-only until every route has a rule};
  \node[side] at ([xshift=0.3cm]b.east) {Hyrum's law: quirks are part of it};
  \node[side] at ([xshift=0.3cm]t.east) {transcode, or migrated callers only};
  \node[side] at ([xshift=0.3cm]c.east) {only NO\_SIDE\_EFFECTS procedures};
  \node[side] at ([xshift=0.3cm]e.east) {never dual writes};
\end{tikzpicture}
```

### 1. Security at the edge first

The first step moves nothing. It puts the platform's edge in front of
the monolith: the authentication interceptor, the policy table and the
audit interceptor from the
[identity](/blog/engineering/identity-and-authorization-block) and
[audit](/blog/engineering/audit-log-observability) articles, running in
a gateway that every request passes through.

This step comes first because it is the only one that improves security
before any code moves. Tokens are validated the same way for every
route, from the first day. Every route needs a policy rule, and the
descriptor walk becomes a walk over the monolith's routes. Every denied
call is recorded on the audit log's best-effort path, and any drop is
counted. The routes nobody can account for show up immediately,
as policy entries with no owner in the code-owners rules.

Deny by default cannot be switched on in front of a system that already
serves traffic, because on the first day most routes have no rule. The
gateway starts in report-only mode: it evaluates every policy and
records what it would have denied, but lets the call through. When
every route has a rule and the report has stayed clean, it starts to
enforce.

### 2. The contract as the system behaves today

The next step writes the `.proto` contract for one capability, starting
with the one whose boundary is clearest in the domain, as in
[finding the blocks](/blog/engineering/finding-the-blocks). The
temptation is to write the contract the capability *should* have. Hyrum's
law explains why that fails: "With a sufficient number of users of an
API, it does not matter what you promise in the contract: all observable
behaviors of your system will be depended on by somebody."

The first version of the contract therefore describes the system as it
behaves, including its quirks. A field that is sometimes empty, or an
error that comes back as a success with a message, goes into the first
version too. Improvements come later, through the deprecation
process of the [lifecycle article](/blog/engineering/updates-and-lifecycle),
once the callers can be counted.

### 3. Translate between the old routes and the new procedures

The existing callers speak the monolith's REST shape, not Connect. A
request to `GET /api/devices/42` is not a call to
`/devices.v1.DeviceService/GetDevice`, and nothing in the later steps
works until something maps one to the other. There are two ways to do
it.

- **Transcode at the gateway.** HTTP annotations (`google.api.http`) on
  the contract map each procedure to the old route, and a transcoder such
  as [Vanguard](https://github.com/connectrpc/vanguard-go), from the
  Connect project and still marked alpha, serves the old REST shape in front of the new
  procedures. Old callers do not change.
- **Move callers first.** The shadow and routing steps apply only to
  callers moved to the generated client. The rest keep calling the
  monolith's routes until they move.

For callers that still speak the old shape, step 4 compares REST answers
instead: the candidate is the transcoder with the new block behind it,
and `readOnly` maps each old route to its procedure.

### 4. Shadow the reads, compare decoded messages

Before any caller depends on the new block, it can be tested against
real traffic. For read-only unary procedures, the gateway serves every
request from the monolith and also sends a copy to the new block,
compares the two answers, and never returns the new block's answer. The
`NO_SIDE_EFFECTS` marking in the contract decides which procedures may
be shadowed. Writes are never duplicated. Streaming calls, and the gRPC
protocol with its trailers, are left out: the handler admits only GET
and the Connect unary content types, because the recorder below only
captures unary responses.

```go
type shadowKey struct{} // in the context: audit records it as a shadow call

// shadow serves every call from primary. Small read-only calls are also
// sent to candidate in the background, and both responses go to compare.
func shadow(primary, candidate http.Handler, readOnly func(string) bool,
	compare func(path string, want, got []byte)) http.Handler {
	sem := make(chan struct{}, 64) // bounded: shadowing is best effort
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		ct, _, _ := mime.ParseMediaType(r.Header.Get("Content-Type"))
		unary := r.Method == http.MethodGet || ct == "application/json" || ct == "application/proto"
		if !unary || !readOnly(r.URL.Path) || r.ContentLength < 0 || r.ContentLength > 1<<20 {
			primary.ServeHTTP(w, r) // writes, streams and large bodies are never shadowed
			return
		}
		body, err := io.ReadAll(r.Body)
		if err != nil {
			http.Error(w, "unreadable body", http.StatusBadRequest)
			return
		}
		r.Body = io.NopCloser(bytes.NewReader(body))
		want := httptest.NewRecorder()
		primary.ServeHTTP(want, r)
		maps.Copy(w.Header(), want.Header())
		w.WriteHeader(want.Code)
		w.Write(want.Body.Bytes())

		select {
		case sem <- struct{}{}:
		default:
			return // too many shadow calls in flight: drop this one
		}
		ctx, cancel := context.WithTimeout(context.WithoutCancel(r.Context()), 2*time.Second)
		r2 := r.Clone(context.WithValue(ctx, shadowKey{}, true))
		r2.Body = io.NopCloser(bytes.NewReader(body))
		go func() {
			defer func() { cancel(); <-sem }()
			got := httptest.NewRecorder()
			candidate.ServeHTTP(got, r2)
			compare(r2.URL.Path, want.Body.Bytes(), got.Body.Bytes())
		}()
	})
}
```

The marker travels in the request's context, not in a header, so no
caller from outside can set it. The audit interceptor reads it and
records shadow calls apart from real ones, so a denied read is not
recorded twice. Denied calls are audited, best-effort, even on read-only
procedures, as the
[audit article](/blog/engineering/audit-log-observability) required.

The `compare` function must decode both responses into messages and
compare those, not the bytes. The
[lifecycle article](/blog/engineering/updates-and-lifecycle) quoted
protobuf's documentation: serialisation "is not (and cannot be)
canonical", and the same is true of field order in JSON. A byte
comparison reports differences that are not there. The differences that
remain after decoding are the quirks from step 2, found before a caller
finds them.

### 5. Route procedures one at a time

When a procedure's shadow differences reach zero, the gateway routes it
to the new block. Routing is per procedure, so a rollback is a one-line
change. Read procedures move first. A write procedure can move too, but
until step 6 the new block implements it by calling back into the
monolith, which stays the only writer of the data.

External callers move by routing. Code inside the monolith that
calls the capability directly moves by
[branch by abstraction](https://martinfowler.com/bliki/BranchByAbstraction.html),
"a technique for making a large-scale change to a software system in
gradual way". The monolith's internal callers go through an interface
first, the interface switches to the new block's generated client, and
the old implementation is deleted when nothing uses it.

### 6. The data last

The hardest part of every extraction is the data, which is why it comes
last. Until this step, the new block reads the monolith's data through
the old code or a read-only view, and the monolith remains the only
writer.

The tempting shortcut is **dual writes**: have the monolith write to
both its own database and the new block's. Two writes to two systems
without a shared transaction will eventually disagree, and nothing
records which one is right. The
[identity article](/blog/engineering/identity-and-authorization-block)'s
outbox applies here as well. The monolith writes an event in the same
transaction as the change, or a change-capture stream reads its
database log, and the new block builds its own store from those events.
When the new store has caught up and the shadow comparisons agree,
writes switch over, and the new block becomes the only writer of its
data, as
[finding the blocks](/blog/engineering/finding-the-blocks) requires.

### The organisation moves too

Conway's observation from 1968 is the last constraint: organisations
"are constrained to produce designs which are copies of the
communication structures of these organizations." A block extracted
from a monolith, with no team that owns it, will drift back into being
part of whatever the nearest team works on. Each extracted block needs
an owner whose name is in the threat file and the code-owners
rules. That makes the ownership as visible as the contract.

## From day one

- **A named owner for the shared parts** (interceptors, road, keys,
  schema options), even if it is one engineer's explicit responsibility
  rather than a team.
- **The DORA metrics from the road's own records**, and the three
  platform numbers: adoption, coverage and deprecation debt.
- **Boundaries enforced inside one deployment**: blocks call each other
  only through generated clients, checked from the import graph.
- **For an inherited system**:
  - the edge interceptors in front of it before any extraction, in
    report-only mode until every route has a rule;
  - a contract written from current behaviour;
  - a translation between old routes and new procedures, or a scope
    limited to callers moved to the generated client;
  - shadowing for read-only procedures;
  - the outbox or change capture instead of dual writes.

## Can wait

- **A dedicated platform team.** Wait until feature teams fork shared
  blocks or wait on changes to them. Forking is the clearest signal.
- **A developer portal.** Wait until the generated catalogue is too large
  to navigate. Backstage and similar tools then build on it, rather than
  replace it.
- **Separate deployments per block.** Wait until a block's scaling,
  release cadence or failure isolation clearly differs from the rest.
- **Sharded large-scale changes.** Wait until a platform change no
  longer fits one reviewable pull request.
- **A formal maturity assessment.** Wait until the platform has several
  teams as users and needs to argue for investment. The CNCF model is a
  ready-made frame for that conversation.

## Where the series ends

The thesis of this series fits in one sentence. Build the smallest
product that can grow, not the smallest one that can be shown. In
practice that means a few blocks with explicit contracts and security
inside them, in one repository, with every shared guarantee enforced by
the build. Each article added one capability to that platform, and each
one reused what the earlier articles had built. The table at the top of
this article is the result.

The price of building it this way is paid early, and it is mostly
discipline rather than infrastructure. Each "From day one" list in the
series is short on its own. Added up, they are not small. For a team of
two or three, take on day one the lists of the first five articles:
[the manifesto](/blog/engineering/minimum-scalable-product),
[finding the blocks](/blog/engineering/finding-the-blocks),
[protobuf and Connect](/blog/engineering/protobuf-connect-contracts),
[the compounding value of contracts](/blog/engineering/compounding-value-of-contracts)
and [identity and authorization](/blog/engineering/identity-and-authorization-block).
Treat the rest as the next quarter's work, in the order the
[threat model](/blog/engineering/threat-model-the-blocks)'s attack trees
rank the risks they close.

This is the last article of the series. The
[manifesto](/blog/engineering/minimum-scalable-product#the-series) lists
all thirteen.

Every "Can wait" list names the signal that ends the wait. That pairing
is the method: build the blocks that are expensive to add later, defer
everything else, and know what will tell you it is time.
