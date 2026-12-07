---
title: 'Build a minimum scalable product, not a minimum viable one'
seoTitle: 'Minimum scalable product: a small platform, not a small app'
description: 'Why the MVP that is code rarely gets thrown away, and how to start the codebase you keep with a few secure, contract-first building blocks.'
date: 2026-12-05
tags:
  - minimum scalable product
  - mvp
  - platform engineering
  - secure by design
  - protobuf
  - connectrpc
  - product engineering
about:
  - name: CISA Secure by Design
    url: https://www.cisa.gov/securebydesign
    type: CreativeWork
mentions:
  - name: Cyber Resilience Act, Regulation (EU) 2024/2847
    url: https://eur-lex.europa.eu/eli/reg/2024/2847/oj
    type: Legislation
    identifier: 'Regulation (EU) 2024/2847'
  - name: Minimum Viable Product, a guide (Eric Ries, 2009)
    url: https://www.startuplessonslearned.com/2009/08/minimum-viable-product-guide.html
    type: CreativeWork
  - name: ConnectRPC
    url: https://connectrpc.com/
    type: Thing
  - name: Protocol Buffers
    url: https://protobuf.dev/
    type: Thing
---

**Key takeaways**

- An MVP is an experiment, and the best ones are often no code at all.
  When it is code, it often ships, gains users and becomes the foundation.
  Its shortcuts become everyone's starting point.
- A minimum scalable product applies from the **first codebase you intend
  to keep**. It is a bet that the product survives, and its cost is paid
  even when it doesn't.
- A **minimum scalable product** keeps the feature scope just as small but
  builds a different thing: a small **platform** of a few building blocks,
  each a domain concept behind a clear contract. Features are assembled
  from blocks.
- The value of that shape compounds, in a precise sense: code generation,
  security checks and compatibility checks are built once and reused by
  every block. The cost of the next feature stays roughly flat instead of
  rising, and falls as the blocks cover more of the domain, because the
  next feature is mostly assembly.
- Security belongs **inside** the blocks: identity, authorization, audit
  and validation are blocks too, and update signing keys have exactly one
  owner. Whoever assembles a feature
  inherits them, so the fast path and the secure path are the same path.
- Contracts are the studs that let blocks click together. In this series
  the contract language is Protocol Buffers and the transport is
  ConnectRPC, because they make a contract cheap to define, hard to break
  and usable from every client.
- None of this means "microservices and Kubernetes on day one". A minimum
  scalable product can be one binary and one database. What it may not be
  is a single tangle with no edges.

_This is the first article in a series on building digital products as
small platforms of secure blocks. The full list is
[at the end](#the-series)._

## Why the MVP often doesn't get thrown away

Eric Ries defined the minimum viable product as "that version of a new
product which allows a team to collect the maximum amount of validated
learning about customers with the least effort". That is a definition of an
*experiment*, and Ries is explicit that it "is not about creating minimal
products". The point is to learn, not to ship something small.

Many good MVPs involve no product code at all. In *The Lean Startup*
(2011, chapter 6), Ries describes a "concierge" MVP at Food on the Table,
whose founder served the first customers by hand, and Aardvark, where
people did the work behind what users took for software. A landing page
or a smoke test does the same job. Nothing in
this series argues against them. Before you know anyone wants the product,
run the experiment without code, or with code you actually mean to throw
away.

The trouble starts when the MVP is code. What often happens then is
different. The experiment works, or works
well enough, and the team is asked to keep going. Nobody schedules the
rewrite, because the product is now earning, and a rewrite earns nothing
until it is finished. So the experiment becomes the product, and every
decision made under "least effort" becomes a constraint on what comes next:

- Authentication was a session cookie checked in three handlers. Now there
  are forty handlers, and nobody is sure all of them check it.
- The API was whatever the web front end needed that week. Now a mobile app
  and a device consume it, and every change has to be coordinated by hand
  across three release cycles.
- Logging was `print` statements. Now a customer asks who changed a setting
  last Tuesday, and there is no answer.
- Validation lived in the form. Now the same data arrives from a script, a
  partner integration and an old firmware version, and none of them use the
  form.

None of these were wrong decisions on the day they were made. They became
wrong because the product outlived the assumption that it would be thrown
away. The cost of that assumption is paid in every later iteration, and it
grows: each feature is built on top of the shortcuts, so each one adds more
to the pile it has to work around.

The usual answer is "we'll pay down the debt later". That works well when
the debt is local. Shortcuts in the *shape* of the system, such as where
security is enforced or how components talk to each other, are not local.
They are in every feature. Shape debt can still be paid down, step by
step, as the [last article](/blog/engineering/from-blocks-to-platform#from-an-inherited-monolith-to-blocks)
of the series shows, but each step touches every feature that depends on
the shape, and the bill is far larger than drawing the edges at the start.

That sets the scope of the idea. A minimum scalable product applies from
the first codebase you intend to keep. It is a bet that the product
survives. Like any bet, its cost is paid even when it loses, which is why
the scope of what is built up front stays as small as the series can make
it.

## A small platform, not a small app

A minimum scalable product changes what "minimum" applies to. The feature
scope stays as small as an MVP's: one user journey, one paying use case,
the least you can ship to learn. What changes is the internal shape. Instead
of one application with features written directly into it, you build a few
**blocks** and assemble the first features out of them.

A block is a domain concept with a clear boundary and a contract: *devices*,
*accounts*, *orders*, *telemetry*, *billing*. It owns its data, exposes a
small set of operations, and hides how it does them. A feature is a
composition: "a customer registers a device and sees its readings" is the
*accounts*, *devices* and *telemetry* blocks wired together with a screen on
top.

At the start this looks almost the same as an MVP. You have three to six
blocks and two or three features. The difference shows on the fifth feature,
and the tenth. In an app built feature by feature, each new feature reaches
into the internals of the ones before it, and the cost of change rises with
the number of features. In a product built from blocks, each new feature is
mostly assembly of blocks that already exist. The cost of change should
stay roughly flat, and can fall while the blocks come to cover more of the
domain, then level off once they cover it. That is a claim worth arguing
properly, limits included, and the
[fourth article](/blog/engineering/compounding-value-of-contracts) does.

Over time the set of blocks turns into something larger than any one
product: an internal development platform. The CNCF's platforms white paper
defines a platform as "an integrated collection of capabilities defined and
presented according to the needs of the platform's users". The users are
the teams building features. A minimum scalable product is that idea at its
smallest viable size. The same paper's advice to "seek to build the thinnest
viable platform layer" is a useful brake: the platform grows only as fast as
features need it to.

```tikz Two ways to spend the same first months.
% Alt: Two columns compared. On the left, a minimum viable product: three features (F1, F2, F3) stacked directly on a layer labelled "shortcuts: auth, API, logging, validation per feature". On the right, a minimum scalable product: the same three features sit on a row of blocks (accounts, devices, telemetry), which sit on a shared layer labelled "inside every block: identity, validation, audit, contract". Below the left column the note reads "next feature: works around the shortcuts"; below the right column it reads "next feature: mostly assembly".
\begin{tikzpicture}[f/.style={box, text width=1.0cm, font=\footnotesize}, b/.style={box, text width=1.35cm, font=\footnotesize}, lay/.style={box, text width=5.4cm, font=\scriptsize}, h/.style={note, font=\footnotesize\bfseries, align=center}]
  % MVP
  \node[h] at (2.6,3.4) {Minimum viable product};
  \node[f] at (0.9,2.3) {F1};
  \node[f] at (2.6,2.3) {F2};
  \node[f] at (4.3,2.3) {F3};
  \node[lay] (s) at (2.6,0.7) {shortcuts: auth, API, logging and validation, written per feature};
  \node[note, align=center, text width=5.4cm] at (2.6,-0.8) {next feature: works around the shortcuts};
  % MSP
  \node[h] at (9.8,3.4) {Minimum scalable product};
  \node[f] at (8.1,2.3) {F1};
  \node[f] at (9.8,2.3) {F2};
  \node[f] at (11.5,2.3) {F3};
  \node[b] at (7.8,1.2) {accounts};
  \node[b] at (9.8,1.2) {devices};
  \node[b] at (11.8,1.2) {telemetry};
  \node[hot, text width=5.4cm, font=\scriptsize] at (9.8,0.1) {inside every block: identity, validation, audit, contract};
  \node[note, align=center, text width=5.4cm] at (9.8,-0.8) {next feature: mostly assembly};
\end{tikzpicture}
```

## The blocks and their studs

Building blocks only work if they click together the same way every time.
The part that makes that possible is the contract: a precise, versioned
description of what a block accepts and returns, written down once and used
by everyone who calls it.

Most teams have an implicit contract: whatever the handler happens to
accept, documented in a wiki page that drifted months ago. An implicit
contract is fine while one team writes both sides. It breaks as soon as a
second client appears, and a digital product has a second client very early:
a web app and a mobile app, an app and a device, a product and a partner
integration.

In this series the contract language is **Protocol Buffers** and the
transport is **ConnectRPC**. I picked them for properties, not fashion:

- The contract is a file in the repository, reviewed like code, from which
  typed servers and clients are generated. Connect has stable
  implementations for Go, TypeScript and JavaScript, Swift and Dart, with
  Kotlin and Python in beta.
- Connect speaks plain HTTP. Its own protocol works over HTTP/1.1, HTTP/2
  and HTTP/3, and Connect servers handle gRPC-Web requests from browsers
  "without a translating proxy". A minimum scalable product does not need
  new infrastructure to adopt it.
- Tooling such as `buf breaking` compares a schema against its released
  version and fails the build when a change would break the wire format
  or the generated code of existing clients. It checks structure, not
  meaning: a tightened validation rule or a field whose meaning changed
  still needs a reviewer who treats it as breaking. The contract's shape
  cannot drift silently. Its meaning is guarded by review.

The argument does not depend on these two tools. The same case can be made
with OpenAPI or GraphQL and a strict compatibility check. What matters is
that the contract is explicit, generated from one source, and checked by a
machine. The [third article](/blog/engineering/protobuf-connect-contracts)
covers the contract in detail. The
[fourth](/blog/engineering/compounding-value-of-contracts) explains why its
value compounds.

## Security lives inside the blocks

CISA describes products built to its Secure by Design principles as ones
that "prioritize the security of customers as a core business requirement,
rather than merely treating it as a technical feature". In a feature-by-feature product,
security *is* a feature, written over and over: an authorization check in
this handler, input validation in that form, an audit line in the third.
Every new feature is a new chance to forget one of them.

In a minimum scalable product, those checks are blocks of their own, or
properties every block has:

- **Identity and authorization** are a block that every call passes
  through. A new operation is denied until a rule allows it.
- **Validation** is declared in the contract, next to the field it
  constrains, and enforced at the edge of every block.
- **Audit** is recorded by shared infrastructure for every state-changing
  call, not by each feature remembering to log.
- **Secrets, keys and updates** have one way to store, rotate and ship
  them, provided by the platform. Each key still has one owning block.

The effect is that the person assembling a feature does not have to be a
security expert to get it right. They inherit the security of the blocks
they use. The secure path becomes the default path, and also the fastest
one, because it is the one that is already built.

For products sold in the EU this is not only good practice. The Cyber
Resilience Act turns secure by design into a legal requirement for products
with digital elements placed on the market from 11 December 2027; its
reporting obligations have applied since 11 September 2026. It reaches
the back-end blocks only as remote data processing for a connected
product, not as a separate SaaS product.
[Annex I](/blog/security/cra-annex-i-requirements) reads like a list of
block properties: secure by default configuration, protection from
unauthorised access, integrity, security logging of relevant internal
activity, security updates. I have
written about it from the
[engineering side](/blog/security/cra-engineering) and as a
[field guide](/blog/security/cra-field-guide). A product built from secure
blocks can trace most Part I requirements to the block that meets them, once,
instead of re-proving them for every feature.

## What this is not

The fastest way to misread this idea is as permission to over-engineer.
Here is what a minimum scalable product does **not** require:

- **Microservices.** Blocks are boundaries in the code and in the contract,
  not necessarily separate processes. One binary serving five Connect
  services from one database is a perfectly good minimum scalable product.
- **Kubernetes, a service mesh or an event bus.** Infrastructure is chosen
  for the load you have, not the load you imagine. The contract is what has
  to scale on day one, not the cluster.
- **A complete platform team.** At the start, the "platform" is a handful of
  blocks maintained by the same people who build features.
- **Every block up front.** Blocks are found, not planned in a workshop.
  You extract one when a second feature needs it, or when it carries a
  security property that must not be re-implemented. Before
  product–market fit the business itself is the unknown, so the first
  boundaries are guesses. Keep the first contracts few and narrow:
  moving an operation from one block to another later has no compatible
  path, only a migration of every client.

The discipline is the reverse of gold-plating: build the *edges* early and
the *volume* late. Edges are boundaries, contracts and the security
properties attached to them. They are cheap at the start and expensive to
add later. Volume is scale, redundancy and infrastructure. It is expensive
at the start and cheap to add once you know what you need.

## The series

The articles follow the life of a product, from finding its first blocks to
the point where the blocks become a platform:

1. **Build a minimum scalable product, not a minimum viable one** (this
   article)
2. [Finding the blocks](/blog/engineering/finding-the-blocks)
3. [Protobuf and Connect](/blog/engineering/protobuf-connect-contracts)
4. [The compounding value of a contract](/blog/engineering/compounding-value-of-contracts)
5. [Identity and authorization as a block](/blog/engineering/identity-and-authorization-block)
6. [Secrets, configuration and keys](/blog/engineering/secrets-configuration-keys)
7. [Audit log and observability](/blog/engineering/audit-log-observability)
8. [Threat-model the blocks, not the app](/blog/engineering/threat-model-the-blocks)
9. [The paved road: CI/CD, signing and SBOM as a platform service](/blog/engineering/paved-road)
10. [Testing the blocks](/blog/engineering/testing-the-blocks)
11. [Updates and lifecycle](/blog/engineering/updates-and-lifecycle)
12. [Data and privacy as a block](/blog/engineering/data-and-privacy-block)
13. [From blocks to platform](/blog/engineering/from-blocks-to-platform)

Each article ends with the same two lists: what has to be in place from the
first release, and what can safely wait, with the signal that tells you it
can't wait any longer.

## From day one

This list is short, and so is each later article's. Added up across the
series, though, the day-one lists are not small. For a team of two or
three, take the lists of the first four articles on day one, and treat
the rest as the next quarter's work, in the order the
[threat model](/blog/engineering/threat-model-the-blocks)'s attack trees
rank the risks they close.

- **A short list of blocks**, three to six, each named after a domain
  concept, with a written boundary: what it owns and what it doesn't.
- **An explicit contract for every block**, in one schema language, kept in
  the repository and reviewed like code.
- **One identity and authorization path** that every call goes through,
  denying by default.
- **Validation declared in the contract**, not in the client.
- **A compatibility check in CI** that fails when a contract change would
  break an existing client, plus a review rule for the changes it cannot
  see.
- **One way to log state-changing calls**, shared by every block.
- **One repository** for the contracts, the blocks and the clients, so a
  contract change lands in every client you deploy yourself at once. The
  [fourth article](/blog/engineering/compounding-value-of-contracts#one-repository-the-multiplier-on-all-three)
  explains why that suits a small team, and where the case for it ends.

## Can wait

- **Separate deployments per block.** Wait until one block's scaling or
  release cadence clearly differs from the rest, for example when a release
  of one is regularly blocked by another.
- **Kubernetes and a service mesh.** Wait until the number of services or
  the load makes manual operation the bottleneck, not before.
- **A dedicated platform team.** Wait until feature teams spend a
  noticeable share of their time maintaining shared blocks, or start
  copying them instead of reusing them.
- **Asynchronous messaging between blocks.** Wait until a synchronous call
  chain becomes a measured latency or availability problem.
- **A public API for third parties.** Wait until a partner actually needs
  it. The internal contract will already be most of the way there.

The next article is about the first practical question: how to
[find the blocks](/blog/engineering/finding-the-blocks) in a product that
doesn't exist yet.
