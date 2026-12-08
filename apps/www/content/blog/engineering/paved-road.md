---
title: 'The paved road: CI/CD, signing and SBOM as a platform service'
seoTitle: 'The paved road: CI/CD, provenance, signing and SBOM as a block'
description: 'One pipeline every block gets for free: contract checks, affected-only builds from the import graph, reachability-aware vulnerability scans, SLSA provenance, keyless signatures, an SBOM from the binary, and a separate road for firmware.'
date: 2026-12-06
tags:
  - ci/cd
  - software supply chain
  - slsa
  - sigstore
  - sbom
  - platform engineering
  - secure by design
  - minimum scalable product
about:
  - name: SLSA, Supply-chain Levels for Software Artifacts
    url: https://slsa.dev/spec/v1.2/
    type: CreativeWork
mentions:
  - name: Sigstore
    url: https://www.sigstore.dev/
    type: Thing
  - name: in-toto attestation framework
    url: https://github.com/in-toto/attestation
    type: CreativeWork
  - name: govulncheck
    url: https://go.dev/blog/govulncheck
    type: Thing
  - name: NIST SP 800-218, Secure Software Development Framework
    url: https://csrc.nist.gov/pubs/sp/800/218/final
    type: CreativeWork
    identifier: 'NIST SP 800-218'
  - name: Cyber Resilience Act, Regulation (EU) 2024/2847
    url: https://eur-lex.europa.eu/eli/reg/2024/2847/oj
    type: Legislation
    identifier: 'Regulation (EU) 2024/2847'
---

**Key takeaways**

- The pipeline is a **block** like any other. Each product block
  provides three things (lint, test, build) and gets everything else
  for free: contract checks, vulnerability scans, provenance, signatures
  and an SBOM.
- "Paved" means **the default, not a mandate**. Leaving the road is
  allowed, but whoever leaves it owns everything the road did for them.
- In a monorepo, build and test **only what a change affects**, computed
  from the import graph. Contracts and shared interceptors are imported
  by everything, so a change to them rightly rebuilds everything.
- **Build once, then promote the same artefact.** Attach SLSA provenance
  and a keyless Sigstore signature to it, and verify both before it
  runs.
- The **SBOM comes from the build**, which knows exactly what went into
  the binary. A scan after the fact can only guess.
- **Firmware takes a separate lane**: one approved release workflow, the
  only one allowed to use the firmware signing key, and a human approval.
  Every device ships with a root key that authorises that signing key.

_Part of a series on building digital products as small platforms of
secure blocks. Start with
[the manifesto](/blog/engineering/minimum-scalable-product); the previous
article is
[Threat-model the blocks, not the app](/blog/engineering/threat-model-the-blocks)._

## From a pull request to a running block

The [previous article](/blog/engineering/threat-model-the-blocks) ended
its attack tree at a leaf that leads out of the *devices* block: ship
malicious firmware to a sensor. The way in is not through any RPC. It is
through the path code takes from a developer's commit to a running
service or a device in the field. If that path can be subverted, every
control the earlier articles built into the blocks can be removed before
it ships.

The same threat model also produced a change. `ClaimDevice` needs
back-off per serial and throttling per account. That change is now a
pull request, and this article follows it until it runs in production. On
the way, it follows the firmware build that the attack tree pointed at.

The path is usually called CI/CD, and in most young products it grows by
accretion. Each service gets a pipeline copied from the last one and
adjusted, until there are as many pipelines as services and no two do
the same thing. A minimum scalable product treats the pipeline the way it
treats identity or audit: as a **block**, built once, owned by the
platform and inherited by every product block.

## What "paved" means

The term was popularised by Netflix. In a talk on the subject, Dianne Marsh described
[the Paved Road](https://www.slideshare.net/diannemarsh/the-paved-road-at-netflix)
as "formalizing a set of expectations and commitments between the
centralized teams and our engineering customers". In 2018, InfoQ
[reported](https://www.infoq.com/news/2018/06/netflix-full-cycle-developers/)
Netflix "developing a common ("Paved Road") platform and tooling to solve
problems that every development team has." Spotify's version is the
[Golden Path](https://engineering.atspotify.com/2020/8/how-we-use-golden-paths-to-solve-fragmentation-in-our-software-ecosystem),
"the 'opinionated and supported' path to 'build something'".

Both definitions have the same two halves, and both matter:

- **Opinionated.** There is one way to build, test, sign and ship a
  block. A new block that follows the conventions gets all of it without
  writing a pipeline.
- **Supported, and a commitment.** The platform owns the road and keeps
  it working, including the parts nobody else wants to own: signing identities,
  attestation formats, scanner updates.

What neither describes is a mandate. A block can leave the road, for a
good reason such as a different language or an unusual build. But
whoever leaves it takes over everything the road did, and the platform
can measure that: a block whose artefacts arrive without provenance is
visible at deploy time, as the sections below show. That keeps the road
the default because it is cheaper, not because it is compulsory.

For a product with five blocks, the paved road is not a team. It is a
directory in the monorepo and a few hundred lines of CI configuration.
What makes it a road rather than a script is the contract between it and
the blocks.

## The pipeline's contract with a block

The same idea from the
[contracts article](/blog/engineering/protobuf-connect-contracts)
applies here: a small, explicit interface, and everything behind it
shared. Each product block provides three things:

| A block provides | The road does the rest |
|------------------|------------------------|
| `lint`: its own linters, if any beyond the shared ones | Contract checks, generated-code drift, the surface review trigger |
| `test`: its tests, runnable with no network beyond localhost | Affected-target selection, the race detector, coverage of security tests |
| `build`: a single command producing one artefact | Vulnerability scan, provenance, signature, SBOM, promotion |

In a Go monorepo these are three targets in a task runner, with the same
names in every block. The road never needs to know what is inside a
block. It needs to know that `build` produces one artefact, and that
`test` fails when something is wrong.

```tikz The paved road from a pull request to a running block, with a separate lane for firmware.
% Alt: A vertical flow of six stages. A pull request goes through contract checks (buf lint, buf breaking, generated-code drift and a surface diff), then affected-only tests chosen from the import graph, then a vulnerability scan that prioritises reachable code, then a single build of one artefact, then provenance, a keyless signature and an SBOM attached to that artefact, and finally verification at deploy time before it runs. A side lane on the right shows firmware: an approved release workflow, the only one allowed to use the HSM-backed firmware signing key, with a human approval.
\begin{tikzpicture}[node distance=0.4cm, st/.style={box, text width=3.9cm, font=\footnotesize}, side/.style={note, anchor=west, text width=3.5cm}]
  \node[st] (a) {Pull request};
  \node[st, below=of a] (b) {Contracts: lint, breaking, drift, surface diff};
  \node[st, below=of b] (c) {Affected tests, from the import graph};
  \node[st, below=of c] (d) {Vulnerability scan: reachable first};
  \node[st, below=of d] (e) {Build once: one artefact, one digest};
  \node[st, below=of e] (f) {Provenance + keyless signature + SBOM};
  \node[hot, text width=3.9cm, font=\footnotesize, below=of f] (g) {\textbf{Deploy}: verify, then run};
  \foreach \u/\v in {a/b, b/c, c/d, d/e, e/f, f/g}{\draw[flow] (\u) -- (\v);}
  \node[side] at ([xshift=0.3cm]b.east) {new RPC or public rule: security review};
  \node[side] at ([xshift=0.3cm]c.east) {shared code changed: everything};
  \node[box, text width=3.3cm, font=\scriptsize, anchor=west] (fw) at ([xshift=0.45cm]f.east) {\textbf{Firmware lane}: release job, HSM-backed signing key, human approval};
  \draw[flow] (e.east) -| (fw.north);
\end{tikzpicture}
```

## Stage 1: the contracts

The first stage is the one the
[compounding-value article](/blog/engineering/compounding-value-of-contracts)
already argued for: `buf lint`, and `buf breaking` at `WIRE_JSON` plus
the two rules against deleting services and RPCs. In a monorepo,
`buf breaking` runs against the main branch of the same repository,
using buf's `#key=value` input syntax for Git references (for example
`--against '.git#branch=main'`). The road adds two checks that the
earlier articles left implicit.

**Generated code must not drift.** If generated code is committed, the
road regenerates it and fails when the result differs from what was
committed. A hand edit to a generated client, or a schema change
whose clients were not regenerated, fails here instead of in production.

**The attack surface is a checked-in file.** The
[threat-model article](/blog/engineering/threat-model-the-blocks) listed
diff patterns that should trigger a security review. The first was a new
RPC, which `buf breaking` does not flag, because adding is compatible.
The road closes the gap with a generated file: one line per procedure,
with its policy rule and its idempotency level, written by the same
descriptor walk that tests the policy table. The file is committed, so
a pull request that adds a procedure, makes one `Public` or marks one
`NO_SIDE_EFFECTS` shows a one-line change to it. A code-owners rule on
that one file routes the pull request to security review. The review
happens because the surface changed, not because someone remembered to
ask for it.

The throttling change from the threat model adds no procedure, so the
surface file does not change. It passes this stage without a security
review, which is the intended result: the review was spent on the
model, and the change is ordinary code.

## Stage 2: build and test only what changed

A monorepo that rebuilds and retests everything on every pull request
gets slower with every block. The usual answer is a heavy build system,
which the [compounding-value article](/blog/engineering/compounding-value-of-contracts)
put under "can wait". There is a lighter answer that works for the first
few dozen packages: compute what a change affects from the import graph,
and run only that.

`go list -deps -test -json ./...` reports every package with its
imports. Merge each package's `Imports`, `TestImports` and `XTestImports`,
so that a test that imports a changed package is selected too. Invert
that map, and a walk from the changed packages finds everything that
depends on them:

```go
// affected returns every package that imports one of changed,
// directly or transitively. imports maps a package to its imports.
func affected(changed []string, imports map[string][]string) map[string]bool {
	importers := map[string][]string{}
	for pkg, deps := range imports {
		for _, d := range deps {
			importers[d] = append(importers[d], pkg)
		}
	}
	out := map[string]bool{}
	queue := append([]string(nil), changed...)
	for len(queue) > 0 {
		p := queue[0]
		queue = queue[1:]
		if out[p] {
			continue
		}
		out[p] = true
		queue = append(queue, importers[p]...)
	}
	return out
}
```

The interesting property is what happens to shared code. The generated
contracts, the interceptor library and the policy table are imported by
every block, so a change to any of them selects every block. That is
the correct answer, not a cost to optimise away. A change to the
authorization interceptor *should* run every block's tests, including
the descriptor walk and the tenant-isolation tests. Fine-grained
selection saves time on the changes that are local, and gives up nothing
on the ones that are not.

Selection must fail closed. Four rules keep it honest:

- **Every changed file is mapped to a package, or everything runs.** The
  same `go list` output gives each package's directory and its
  `GoFiles`, `TestGoFiles`, `XTestGoFiles`, `EmbedFiles` and
  `TestEmbedFiles`. A file in a package's directory and in one of those
  lists selects that package. A file that maps to no package selects
  everything: a Dockerfile, `buf.gen.yaml`, a file under `testdata`, a
  Go file behind a build tag the CI does not set.
- **Non-Go inputs are mapped explicitly, or they select everything.** The
  import graph cannot see SQL migrations, where the row-level security
  policies live, or `.proto` files. A change to a block's migrations
  selects that block. A change to a `.proto` file selects everything
  generated from it. A non-Go file with no explicit mapping falls under
  the previous rule.
- **Some changes select everything.** These are a change to `go.mod`,
  the lockfile or the CI configuration itself.
- **The full suite runs on the main branch after merge**, and an
  artefact from that commit is promoted only once it has passed. A
  mistake in the selection logic costs one late signal, not a hole.

Tests run with the race detector. Go's documentation is precise about
its limits: it "only finds races that happen at runtime, so it can't find
races in code paths that are not executed." It is cheap, and it pairs with
the concurrent claim test from the article on testing.

## Stage 3: dependencies and known vulnerabilities

Annex I point 2(a) of the Cyber Resilience Act asks that products ship
without known exploitable vulnerabilities. I cover the requirement in
the [Annex I reference](/blog/security/cra-annex-i-requirements). The
key word for a pipeline is *exploitable*. A scanner that matches every
dependency version against an advisory database produces a long list,
most of it about functions the product never calls. Teams learn to
ignore long lists.

For Go, [govulncheck](https://go.dev/blog/govulncheck) attacks exactly
this problem. The Go team describes it as reducing "noise by prioritizing
vulnerabilities in functions that your code is actually calling". It
works from the call graph, and handles interface and function-pointer
calls conservatively, so it narrows the list rather than proving
anything unreachable. That is the right input for a pipeline gate:

- **A reachable vulnerability fails the build** of the affected block.
- **An unreachable one is reported, not blocking.** It goes to the
  dependency update queue and is recorded, because "not reachable today"
  can change with the next commit.
- **The decision is recorded** as a vulnerability status for the
  release, not only in a CI log. That record is what the SBOM article
  calls [VEX](/blog/security/cra-sbom-requirements#vex-where-the-vulnerability-status-lives), and it answers the
  question a customer will ask when an advisory makes the news.

The gate has a known edge. govulncheck reads only the Go vulnerability
database, and it sees only Go code. A container's base image and system
packages are outside it, and so is firmware. Those are covered by the
SBOM in Stage 6 and by its daily rescan.

The same stage runs the secret scanner from the
[secrets article](/blog/engineering/secrets-configuration-keys), as the
backstop for the pre-commit hook. In a monorepo, dependencies are shared,
so one upgrade fixes every block at once. That was one of the
[arguments for the monorepo](/blog/engineering/compounding-value-of-contracts)
in the first place.

## Stage 4: build once, promote the same bytes

The artefact that runs in production must be the artefact that was
tested. Rebuilding per environment breaks that link: a staging build
and a production build from the same commit can differ, through a
dependency fetched at a different time or a different build machine.

The road builds each affected block once, on the main branch, and
identifies the result by its digest. That digest becomes promotable only
after the full suite has passed on the same commit, so the affected-only
selection of a pull request never decides what reaches production.
Promotion from staging to production moves the digest, never the
source.

Reproducibility is the next step beyond that. The
[Reproducible Builds](https://reproducible-builds.org/docs/definition/)
project defines it: "A build is reproducible if given the same source
code, build environment and build instructions, any party can recreate
bit-by-bit identical copies of all specified artifacts." Go gets close
with little effort: a pinned toolchain version, `-trimpath` to remove
local paths, and modules fetched by checksum. Full reproducibility, where
an independent party rebuilds and compares, is under "can wait". Building
once is not.

## Stage 5: provenance and signatures

Building once proves nothing to the deploy step unless the artefact
carries a claim about where it came from, and the claim is hard to
forge. That claim is **provenance**.

[SLSA](https://slsa.dev/spec/v1.2/build-track-basics), now at version
1.2, grades provenance in levels on its Build track:

- **Build L1**: the package has provenance, which "Can be used to prevent
  mistakes but is trivial to bypass or forge."
- **Build L2**: a hosted build platform generates the provenance, so
  forging it "requires an explicit 'attack', though this may be easy to
  perform."
- **Build L3**: the provenance "MUST be strongly resistant to forgery by
  tenants", which requires, among other things, that each build runs in
  an isolated environment.

The first two summaries come from SLSA's Build track basics. The L3
wording comes from its
[build requirements](https://slsa.dev/spec/v1.2/build-requirements).

The provenance itself is an
[in-toto attestation](https://github.com/in-toto/attestation), which the
spec defines as "authenticated metadata about one or more software
artifacts". It names the source repository and commit, the build
workflow and the builder, and the digest of what came out.

The "authenticated" part needs a signature, and the road should not
need a long-lived key to make one. [Sigstore](https://docs.sigstore.dev/cosign/signing/overview/)'s
keyless signing works the other way round: it "associates identities,
rather than keys, with an artifact signature." The CI job's own OpenID
Connect identity is the signer. "Fulcio issues short-lived certificates
binding an ephemeral key to an OpenID Connect identity", and "Signing
events are logged in Rekor, a signature transparency log". The pipeline
holds no long-lived signing key. It holds something shorter-lived: a
stolen OIDC token is a signing credential for as long as it is valid. So
`id-token: write` is granted only to a signing job that runs no project
code, and every merge to main is reviewed.

Hosted CI platforms increasingly offer this as a feature. GitHub's
[artifact attestations](https://docs.github.com/en/actions/concepts/security/artifact-attestations),
for example, are built on Sigstore. GitHub states that they provide
"SLSA v1.0 Build Level 2" on their own, and that a reusable workflow that
isolates the build can meet Build Level 3. For private repositories,
they use GitHub's own Sigstore instance rather than the public
transparency log. Build L2 from a hosted feature is the right day-one
target for a minimum scalable product. It costs a few lines of
configuration. Its limit should be stated as plainly: L2 shows where an
artefact was built. It does not defend against someone who can change
main or the workflow, because the platform will build and sign whatever
they put there. Review on main covers that, not provenance.

### Verify before it runs

Provenance that nobody checks is decoration. The last stage of the road
is at the other end, in the deploy job. It refuses any artefact unless:

- its signature verifies against the expected **identity**: the exact
  signer workflow file and ref, such as
  `.github/workflows/release.yml@refs/heads/main` in this repository,
  not merely this repository or "some valid Sigstore signature";
- its provenance names the expected **source repository and builder**;
- its digest matches the one being deployed.

This is also where leaving the road becomes visible. A block built
somewhere else arrives without provenance from the road's builder, and
does not run until someone decides, explicitly, that it may.

## Stage 6: the SBOM comes from the build

The [SBOM article](/blog/security/cra-sbom-requirements) covers what the
CRA expects of a software bill of materials, which formats are accepted
and how far down it has to go. The pipeline question is narrower: where
does the component list come from?

The best source is the build, because the build is the only step that
knows exactly what went into the artefact. A scanner run against a
container image afterwards infers the components from files, and
misses what it cannot recognise. Go makes the build's knowledge
available to the binary itself, through the standard library:

```go
import "runtime/debug"

// components lists the modules linked into this binary, as recorded
// by the Go toolchain at build time.
func components() []string {
	bi, ok := debug.ReadBuildInfo()
	if !ok {
		return nil
	}
	out := []string{"go@" + bi.GoVersion, bi.Main.Path + "@" + bi.Main.Version}
	for _, d := range bi.Deps {
		if d.Replace != nil {
			d = d.Replace
		}
		out = append(out, d.Path+"@"+d.Version)
	}
	return out
}
```

SBOM generators for Go read the same build information, and the road
should use one of them rather than this function. The function shows
why the result can be trusted. The list is written by the toolchain at
link time, so it describes the binary that was built, not the source tree
it came from. It includes the Go toolchain itself, whose standard library
is a component with vulnerabilities of its own.

That list covers the Go binary and nothing else. A container also
carries a base image and system packages, which the Go toolchain never
saw. For those parts a scan of the image layers is the best source there
is, so the road merges the module list with an SBOM generated from the
layers. Firmware gets its SBOM from its own build system, which knows
the RTOS, the bootloader and the modem firmware that went into the
image.

Advisories keep arriving after a release ships. The road rescans every
released SBOM daily against current advisories, and opens each new
finding against the release it affects, not only against main.

The road then treats the SBOM like the provenance. It is attached to the
artefact's digest, signed by the same identity and stored with the
release. That is close to word for word what NIST's
[Secure Software Development Framework](https://csrc.nist.gov/pubs/sp/800/218/final)
asks in task PS.3.2: "Collect, safeguard, maintain, and share provenance
data for all components of each software release (e.g., in a software
bill of materials [SBOM])." Task PS.2.1 asks to "Make software integrity
verification information available to software acquirers", which the
signature and the provenance do.

Most components in the list will be open source. When one of them turns
out to be unmaintained, the CRA's rules for
[open-source components](/blog/security/open-source-cra#unmaintained-components)
decide what the manufacturer has to do about it. The SBOM is how you
find out it is in the product at all.

## The firmware lane

Everything above suits services that the platform deploys and verifies
itself. Firmware is different in one way that changes the design: the
verifier is the device. A sensor checks an update with a public key it
already holds, often for years, through the whole
[support period](/blog/compliance/cra-support-period), and often without
a reliable network connection at the moment of checking.

That rules out keyless signing for firmware. A device cannot be expected
to check a short-lived certificate and a transparency log at boot. It
needs stable keys whose public halves it already holds:

- **A root key** is the device's trust anchor. Its public half is fixed
  at manufacture in storage the firmware cannot rewrite: one-time
  programmable fuses (OTP), or a region the bootloader protects. Its
  private half stays offline and is used rarely.
- **The firmware signing key** is an operational key that the root
  authorises. It is the key from the
  [secrets article](/blog/engineering/secrets-configuration-keys): owned
  by the *devices* block, kept in an HSM (for example as a
  non-exportable, HSM-backed key in a cloud KMS), never on a
  developer's machine.

Both ship on the first device. A trust anchor cannot be added later: a
device can only learn a new key through an update, and that update would
be signed by the very key the root was meant to back up.

The road gives the firmware key a separate lane with three properties:

- **Only the approved workflow may sign.** The KMS key's sign permission
  is bound to the OIDC claims of one environment and one workflow file:
  `sub` must be `repo:ORG/REPO:environment:firmware-release`, and
  `job_workflow_ref` must name that workflow file on main. Developers,
  other workflows and the services themselves have no permission. Every
  use appears in the key service's audit log, and any IAM change to the
  key raises an alert.
- **A human approves the digest.** The image is built in one job. A
  second job signs it: it receives only the digest, runs no project
  code, and is the only job in the `firmware-release` environment. That
  environment has required reviewers, and self-review is prevented, so
  the person who started the run cannot approve it. That is not the same
  as excluding the change's author, so approvers are named and leave the
  author off where the team is large enough. The build job writes the
  digest to its run summary, where the approver reads it before
  approving. An unreviewed change to firmware that ships to thousands of
  devices is the one deployment that should never be automatic.
- **The same provenance and SBOM.** The firmware image gets an
  attestation and a component list like every other artefact, the list
  coming from the firmware build system. The device verifies the
  firmware key's signature, and the platform keeps the rest for audits
  and incident response.

What the update itself looks like on the wire, and how devices handle
rollback, belongs to the series' article on updates. The CRA's view is
in [secure updates](/blog/security/cra-secure-updates). The pipeline's
job ends at a signed image that only this approved workflow, or a KMS
administrator, could have produced.

## What the road gives back

The throttling change from the threat model has now travelled the whole
road. It needed no security review, because the surface did not change.
It ran the tests of *devices* and of nothing else, because nothing
imports the *devices* internals. It shipped as one artefact with a
signature, provenance and an SBOM, verified before it ran, and the
author wrote none of the pipeline.

The next block gets the same, on its first commit. That is the
compounding argument of the
[compounding-value article](/blog/engineering/compounding-value-of-contracts),
applied to delivery instead of to contracts. The cost of the road is
paid once, and every block built after it is cheaper and safer to ship.

## From day one

- **One pipeline for all blocks**, with three targets per block (`lint`,
  `test`, `build`), in the monorepo.
- **Contract checks**: `buf lint`, `buf breaking` against main, a
  generated-code drift check, and a committed surface file with a
  code-owners rule.
- **Affected-only testing** from the import graph, failing closed: shared
  code and any file that maps to no package select everything.
- **The race detector** on every test run.
- **A reachability-aware vulnerability scan** that blocks on reachable
  findings, and records the status of the rest.
- **Build once and promote by digest**, and only after the full suite has
  passed on that main-branch commit.
- **SLSA Build L2 provenance and keyless signatures** from the hosted CI
  platform, verified at deploy against the exact signer workflow and
  ref, with `id-token: write` only in a signing job that runs no project
  code.
- **Signature verification in the cluster's admission control** as well
  as the deploy job. A credential that can deploy around the deploy job,
  such as a person's cluster access, usually exists from the first day.
- **An SBOM for each release**: the Go module list merged with an
  image-layer SBOM for containers, and one from the firmware build
  system for firmware, signed and stored with the release.
- **A daily rescan of every released SBOM** against current advisories,
  with findings opened against the release. It is cheap, and it is how
  old releases learn about new advisories.
- **A root key on every device from the first one**, fixed at
  manufacture in OTP or a bootloader-protected region, authorising the
  firmware signing key.
- **A separate firmware lane**: an HSM-backed key whose sign permission
  is bound to one environment and one workflow file on main, a build job
  and a signing job that sees only the digest, required reviewers with
  self-review prevented, and an alert on any IAM change to the key.

## Can wait

- **SLSA Build L3.** Wait until the product's customers or regulators
  ask about build integrity, or until a hosted reusable-workflow setup
  makes it cheap. The signal is a procurement questionnaire that asks
  for it.
- **A heavy build system such as Bazel.** Wait until import-graph
  selection stops keeping CI under the time the team will tolerate.
- **Fully reproducible builds with independent rebuilds.** Wait until
  someone outside the team needs to verify the build, for example for
  firmware in regulated deployments.
- **An OpenSSF Scorecard check** on the repository, "an automated tool
  that assesses a number of important heuristics" of a project's security
  practices. Add it when the repository, or parts of it, are published
  as open source.
- **SLSA's Source track**, added in version 1.2. Wait until branch
  protection and review rules are no longer enough to answer "who could
  have changed this code?".
- **A dedicated platform team.** Wait until the road needs a full-time
  owner. The signal is pipeline changes waiting on someone's spare time.

The road now delivers every block with the same checks. What it runs in
Stage 2, the tests, is the subject of the
[next article](/blog/engineering/testing-the-blocks): which tests a
block needs, and in what proportion to its maturity.
