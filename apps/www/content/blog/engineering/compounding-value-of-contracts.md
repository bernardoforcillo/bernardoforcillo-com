---
title: 'The compounding value of a contract: why each block makes the next one cheaper'
seoTitle: 'The compounding value of contract-first APIs'
description: 'Why every contract-first building block makes the next feature cheaper and safer, with Protobuf and ConnectRPC as the mechanism, and where the compounding stops.'
date: 2026-12-05
tags:
  - connectrpc
  - protobuf
  - protovalidate
  - buf
  - secure by design
  - platform engineering
  - minimum scalable product
about:
  - name: ConnectRPC
    url: https://connectrpc.com/
    type: Thing
mentions:
  - name: Buf
    url: https://buf.build/docs/
    type: Thing
  - name: Protovalidate
    url: https://protovalidate.com/
    type: Thing
  - name: Cyber Resilience Act, Regulation (EU) 2024/2847
    url: https://eur-lex.europa.eu/eli/reg/2024/2847/oj
    type: Legislation
    identifier: 'Regulation (EU) 2024/2847'
  - name: Why Google Stores Billions of Lines of Code in a Single Repository (Potvin and Levenberg, 2016)
    url: https://research.google/pubs/why-google-stores-billions-of-lines-of-code-in-a-single-repository/
    type: CreativeWork
  - name: 'Sapling: Source control that is user-friendly and scalable (Meta, 2022)'
    url: https://engineering.fb.com/2022/11/15/open-source/sapling-source-control-scalable/
    type: CreativeWork
  - name: The largest Git repo on the planet (Microsoft, 2017)
    url: https://devblogs.microsoft.com/bharry/the-largest-git-repo-on-the-planet/
    type: CreativeWork
  - name: Building Uber's Go Monorepo with Bazel (Uber, 2020)
    url: https://www.uber.com/blog/go-monorepo-bazel/
    type: CreativeWork
---

**Key takeaways**

- In a product built feature by feature, the cost of each new feature rises
  with the size of the product. In a product built from contract-first
  blocks, the cost of each new block stays roughly flat, while what you can
  build from the blocks keeps growing.
- Three mechanisms drive the compounding: **generated clients** (every
  block is immediately usable by every consumer), **interceptors** (a
  security control written once runs on every call, including calls added
  later) and **machine-checked compatibility** (a breaking change fails the
  build instead of failing in the field).
- Validation belongs in the contract. With **protovalidate**, the rules sit
  next to the fields they constrain and are enforced the same way in every
  language.
- `buf breaking` compares the schema against its last released version.
  For a product with devices and mobile apps in the field, `WIRE_JSON` is
  the sensible minimum.
- Keep the contracts, the blocks and the generated clients in **one
  repository**. A contract change then lands everywhere in a single atomic
  change. Google, Meta, Microsoft and Uber all chose a monorepo for that
  kind of reason. At their scale it took custom tooling, but at a minimum
  scalable product's scale it takes a workspace file.
- The compounding has limits. A bad contract compounds too, and code
  generation is tooling someone has to own.

_Part of a series on building digital products as small platforms of
secure blocks. Start with
[the manifesto](/blog/engineering/minimum-scalable-product); the previous
article is
[Protobuf and Connect](/blog/engineering/protobuf-connect-contracts)._

## Linear cost, multiplying value

The [manifesto](/blog/engineering/minimum-scalable-product) claimed that a
product built from blocks gets faster to change as it grows, while a
product built feature by feature gets slower. That is a strong claim, and
it deserves an argument rather than a slogan.

Start with the feature-by-feature product. Each new feature is written
against the code that already exists. It reads the same tables, repeats
the same checks and works around the same shortcuts. The more features
there are, the more each new one has to know about, so the cost of the
*n*th feature grows with *n*. Teams feel this as the familiar slowdown:
the first release took three months, and now a small change takes three
weeks.

Now take a product built from blocks with explicit contracts. Adding a
block costs roughly the same each time: a schema, an implementation, a
place in the security path. What the new block is *worth*, though, depends
on everything already there:

- It can be **combined with every existing block**. With *b* blocks, the
  number of distinct subsets a feature could draw on is two to the power
  *b*.
  Most of those combinations are meaningless, of course, but the space of
  possible features grows much faster than the number of blocks.
- It is **immediately available to every consumer**: the web app, the
  mobile apps, other blocks and later a partner integration. With *b*
  blocks and *l* client languages there are *b* × *l* typed client libraries, and
  none of them was written by hand.
- It **inherits every cross-cutting control** already in place, such as
  authentication, authorization, audit, validation and rate limiting,
  without writing any of them.

This is the sense in which the value grows faster than the cost. The cost
of the platform grows with the number of blocks. What you can build from
it grows with the number of *useful combinations* of blocks, and in the
best case that is exponential. In practice, the useful combinations are a
small fraction of the possible ones, so the honest claim is
"super-linear": every block makes the next feature cheaper, and the effect
grows as blocks accumulate. I have no benchmark to offer for that, and I
would distrust anyone who claimed one. What I can offer is the mechanism,
in three parts.

```tikz Cost of the next feature as the product grows (qualitative).
% Alt: A qualitative chart with no numbers. The horizontal axis is product size (features shipped); the vertical axis is the cost of the next feature. One curve, labelled "feature by feature", starts low and rises steadily, getting steeper. A second curve, labelled "contract-first blocks", starts slightly higher, because of the up-front cost of contracts, then stays roughly flat and slowly falls as more blocks exist to assemble from. The curves cross after the first few features.
\begin{tikzpicture}[x=1cm, y=1cm]
  \draw[flow] (0,0) -- (8,0) node[note, anchor=north east, yshift=-0.1cm] {product size (features shipped)};
  \draw[flow] (0,0) -- (0,4.5) node[note, anchor=south west, xshift=0.1cm] {cost of the next feature};
  \draw[thick, draw opacity=0.55] (0.2,0.6) .. controls (3,1.0) and (5.5,2.0) .. (7.6,4.2);
  \node[note, anchor=west] at (4.2,3.6) {feature by feature};
  \draw[very thick, draw=accent] (0.2,1.3) .. controls (2.5,1.4) and (5,1.2) .. (7.6,0.9);
  \node[note, anchor=west] at (5.0,0.55) {contract-first blocks};
\end{tikzpicture}
```

## Security applied once, everywhere

The first mechanism is the one that makes this series about security as
much as about speed.

Connect has **interceptors**: functions that wrap every call on its way
into a server, or out of a client. In Connect's Go implementation they
"work the same way for unary and streaming RPCs" and "come in client and
server flavors". An interceptor sees which procedure is being called, the
request headers and the message, and can reject the call before the
handler runs, or record what happened after it returns.

That makes interceptors the natural home for the security blocks from
[Finding the blocks](/blog/engineering/finding-the-blocks):

- **Authentication.** Verify the caller's token or device credential and
  attach the identity to the request context. A call without a valid
  identity never reaches a handler and fails with `unauthenticated`.
- **Authorization.** Look up the procedure name (for example
  `/devices.v1.DeviceService/ClaimDevice`) in a policy and check it against
  the caller's roles and tenant. If the policy has no rule for a procedure,
  deny it. A new operation added next year is denied until somebody writes
  a rule that allows it.
- **Audit.** After every state-changing call, record who called what, on
  which resource, with which outcome. The feature author does not have to
  remember to log.
- **Rate limiting and quotas**, keyed by caller and procedure.

The important property is the default. In a feature-by-feature product,
security is opt-in: each handler has to remember its checks, and a
forgotten check is an open door that nobody notices. With interceptors in
front of every block, security is opt-out: a handler gets authentication,
authorization and audit unless someone deliberately removes them, in a
change a reviewer can see.

This is also why securing the second, tenth and fiftieth block costs far
less than securing the first. Each new block still needs its policy rules
and its own resource-level checks, but the mechanism (authentication,
enforcement, audit) was written once. The value of writing it grows with
every block that inherits it.

## Validation at the edge of every block

The second mechanism moves input validation from the client into the
contract.

In most products, validation is duplicated: once in the web form, once in
the mobile app, sometimes once in the handler, and never in the script a
support engineer wrote to fix data by hand. The copies drift, and the
handler ends up trusting input that only one of the clients ever checked.

**Protovalidate** is "the semantic validation library for Protobuf". The
rules are annotations on the fields themselves:

```protobuf
import "buf/validate/validate.proto";

message ClaimDeviceRequest {
  string claim_code = 1 [(buf.validate.field).string.min_len = 8];
  string site_id = 2 [(buf.validate.field).string.uuid = true];
  string serial = 3 [(buf.validate.field).string.min_len = 1];
}
```

Rules that the built-in annotations cannot express are written in CEL,
Google's Common Expression Language. Protovalidate runs in Go, JavaScript
and TypeScript, Java, Python and C++. So the same rule, written once in
the schema, is enforced by an interceptor on the server and can be checked
before sending by any client written in a supported language, such as the
web app. Clients in other languages, such as Swift or Dart mobile apps,
rely on the server's answer.

Two consequences follow. First, the server's interceptor is the
authority. Client-side checks are a convenience for the user, never a
control. Second, the rule is part of the reviewed contract. Tightening or
loosening a constraint is a visible schema change, not an edit buried in a
handler.

## Breaking changes become a CI failure

The third mechanism protects everything you have already shipped.

[The previous article](/blog/engineering/protobuf-connect-contracts) listed
protobuf's rules for evolving a schema safely: add fields freely, never
reuse a field number, reserve what you delete. Rules that people must
remember get forgotten. Rules a machine checks do not.

`buf breaking` "compares the current version of your Protobuf schema
against a past version". The past version can be a Git branch or tag, a
module in the Buf Schema Registry, a tarball or a built image. The check
has four levels of strictness:

| Category | What it protects |
|----------|------------------|
| `FILE` (the default) | Generated source code, file by file |
| `PACKAGE` | Generated source code, package by package |
| `WIRE_JSON` | The binary wire format and the JSON encoding |
| `WIRE` | The binary wire format only |

Each stricter level implies the looser ones. Buf calls `WIRE_JSON` "the
recommended minimum level". For a product whose web app speaks JSON and
whose devices speak binary protobuf, that is the floor. Use `FILE` when
other teams compile against your generated code. The configuration is a
few lines of `buf.yaml`:

```yaml
version: v2
modules:
  - path: proto
deps:
  - buf.build/bufbuild/protovalidate
lint:
  use:
    - STANDARD
breaking:
  use:
    - WIRE_JSON
    - SERVICE_NO_DELETE
    - RPC_NO_DELETE
```

The two extra rules matter. The wire categories protect how *messages*
are encoded. They do not stop you deleting an operation, because removing
an RPC does not change any message's encoding, even though every client
still calling it will fail. `SERVICE_NO_DELETE` and `RPC_NO_DELETE` belong
to the stricter source-code categories (`FILE`, and for `RPC_NO_DELETE`
also `PACKAGE`), not to the wire ones, and `use` accepts individual rules as
well as categories, so you can add them on their own.

In CI, the check runs against the last released version, and a pull
request that would break a client in the field fails before it is merged.
`buf lint` runs in the same step with its `STANDARD` rule set, which
enforces naming and structure conventions like the ones from the previous
article.

For connected products this is more than hygiene. Devices and mobile apps
on old versions are exactly the clients you cannot fix the same day. From December 2027, the
EU's Cyber Resilience Act also expects manufacturers to keep shipping
[security updates](/blog/security/cra-secure-updates) for the whole
[support period](/blog/compliance/cra-support-period), which is often
years. A machine-checked compatibility guarantee is what lets you update
the back end continuously without stranding the products already out
there.

## One repository: the multiplier on all three

The three mechanisms above have one thing in common: they work best when
the contract, the block that implements it and every client generated from
it are in the same place. That place is a single repository, a
**monorepo**.

Consider what a contract change costs when they are not. The `.proto`
files live in one repository, the server in another, and the generated
clients are published as packages that the web app, the mobile apps and
other blocks import at some version. Adding a field means changing the
schema, releasing it, regenerating and publishing the clients, then
opening a pull request in every consumer to bump the version. Each step
waits for the one before. Meanwhile, different consumers run different
versions of the same contract, and whether it all still fits together is
discovered in production.

In a monorepo the same change is **one pull request**:

- the schema change, the server implementation and the updated clients
  are reviewed together, by the people who own each part;
- `buf breaking` runs against the main branch of the same repository, so
  "the last released version" is never ambiguous;
- the generated code cannot be out of date, because it is regenerated in
  the same build that tests it;
- there is exactly one version of each contract inside the product, so no
  consumer is stranded on an old one.

The security mechanisms gain too. The authentication, authorization and
audit interceptors are a library inside the same repository, so a fix to
one of them reaches every block in the same change. Every block also shares
one dependency graph: a vulnerable library is upgraded once, scanned once
and listed once in the
[SBOM](/blog/security/cra-sbom-requirements), instead of chasing the same
fix through a dozen repositories at a dozen paces.

### How the largest engineering organisations use it

This is not a fringe choice. Some of the largest engineering
organisations in the world keep most of their code in one repository, and
they have written about why.

- **Google.** Rachel Potvin and Josh Levenberg described Google's model in
  *Communications of the ACM* in 2016: "Google's monolithic repository
  provides a common source of truth for tens of thousands of developers
  around the world." The article reviews the advantages and the
  trade-offs of that choice.
- **Meta.** Meta's main codebase is a monorepo. When it outgrew existing
  source control, Meta built its own, Sapling, which now serves "tens of
  millions of files, tens of millions of commits, and tens of millions of
  branches". Splitting the repository was not considered an option:
  "Breaking up the repository was also out of the question, as it would
  mean losing monorepo's benefits."
- **Microsoft.** In 2017 Microsoft moved Windows into a single Git
  repository: about 3.5 million files, roughly 300 GB, already used by
  about 3,500 of Windows' roughly 4,000 engineers. To make Git cope, it built GVFS, the Git Virtual File System.
- **Uber.** Uber had developed its Go services "in many small and isolated
  repositories". Early in 2018 it launched a Go monorepo built with Bazel.
  By 2020 it held over 70,000 files, and Go commits had grown from fewer
  than 100 to nearly 10,000 a month.

The pattern in these stories matters more than the logos. Each company
chose one repository for the reasons above: one source of truth, changes
that land atomically, and code that can be reused instead of copied. Each
then paid for that choice in **tooling**: a new source-control system at
Meta, a virtual file system at Microsoft, a new build system at Uber.
Those costs come from scale: tens of millions of files and thousands of
engineers.

A minimum scalable product has the benefits without that bill. At the
scale of a few blocks and a few clients, a monorepo needs only the
standard workspace features of the languages you already use, such as a
`go.work` file for Go modules and a pnpm or npm workspace for TypeScript.
The repository behind this site is a small example: a Go server and a
TypeScript front end in one repository, with a Go workspace, a pnpm
workspace and a task runner on top. Heavy build systems like Bazel or
Buck2 are something to adopt when build times or repository size become
the bottleneck, not on day one.

## Where the compounding stops

An argument that only lists benefits is a sales pitch. Here is where this
one stops working.

**A bad contract compounds too.** Every block that depends on a poorly
designed operation, and every client generated from it, makes the mistake
more expensive to fix. A wrong boundary in a contract with fifty consumers
is far worse than a wrong boundary in a handler with one. The compounding
amplifies whatever the contracts are, good or bad. That is why
[finding the blocks](/blog/engineering/finding-the-blocks) carefully, and
keeping the first versions small, matters more than any tool.

**Compatibility rules cost freedom.** Once `buf breaking` guards the
schema, you can no longer rename a field because the new name reads
better. Renames become additions plus deprecations, and old fields linger.
That is the price of not breaking clients, and it is worth paying, but it
is a real cost.

**Code generation is tooling someone has to own.** Generators, plugin
versions, the generated code's place in the repository and the build
steps all need maintenance. In a very small team this is a real share of
the effort, carried by the same people who build features until a
platform team is justified.

**A monorepo needs discipline at the boundaries.** One repository makes it
easy to import another block's internals instead of its generated client.
Without a rule that blocks only talk through their contracts, enforced
by visibility rules or a lint, the monorepo quietly rebuilds the tangle
the blocks were meant to prevent.

**Interceptors do not replace domain authorization.** An interceptor can
decide "may this caller call `ClaimDevice` at all". It usually cannot
decide "may this caller claim *this* device", because that depends on the
block's own data. Resource-level checks still live inside the block. The
interceptor guarantees they are never the *only* line of defence.

**Not everything is a block.** Static pages, webhooks and file downloads
stay plain HTTP, as the previous article argued. Forcing them into
contracts adds cost and no compounding.

None of these limits undoes the argument. They are the reasons the
compounding has to be earned: by drawing good boundaries, keeping
contracts small and treating the tooling as part of the product.

## From day one

- **An authentication interceptor and an authorization interceptor** in
  front of every block, with deny as the default for any procedure without
  a policy rule.
- **An audit interceptor** recording every state-changing call: caller,
  procedure, resource and outcome.
- **Protovalidate rules** on every request field that has a constraint,
  enforced by a server-side interceptor.
- **`buf lint` and `buf breaking`** in CI, with breaking checks at
  `WIRE_JSON` or stricter plus the no-delete rules for services and RPCs,
  run against the last released version.
- **Resource-level authorization inside each block**, behind the
  interceptors, not instead of them.
- **One repository** for the contracts, the blocks, the interceptors and
  every client you own, using your languages' standard workspaces, with a
  rule that blocks import each other only through generated clients.

## Can wait

- **Client-side validation from the same rules.** Wait until form errors
  become a user-experience problem. The server-side check is the control.
- **The Buf Schema Registry or another hosted registry.** Wait until
  schemas are consumed from outside the repository. Comparing against a
  Git tag works until then.
- **A policy engine for authorization.** Wait until the rules no longer fit
  in a reviewed table in code. The signal is rules that depend on
  attributes from several blocks.
- **Rate limiting per procedure.** Wait until a caller can hurt others,
  for example once you expose an API to partners or devices can flood the
  ingest. Start with a global limit.
- **A monorepo build system such as Bazel or Buck2.** Wait until CI time
  or local build time becomes the bottleneck, and caching per package no
  longer helps. The signal is engineers waiting on builds for code they
  did not touch.
- **The `FILE` breaking category.** Wait until another team compiles
  against your generated code and needs source compatibility, not just
  wire compatibility.

The next articles in this series take the security blocks one at a time,
starting with [identity and authorization](/blog/engineering/identity-and-authorization-block). The
[manifesto](/blog/engineering/minimum-scalable-product#the-series) has the
full list.
