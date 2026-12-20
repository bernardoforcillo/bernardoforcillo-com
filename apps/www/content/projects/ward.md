---
title: 'Ward: open-source SBOM generator and vulnerability scanner'
description: 'Ward is a single-binary, open-source SBOM generator (CycloneDX, SPDX) and vulnerability scanner with VEX output, for Cyber Resilience Act workflows.'
date: 2026-12-16
stack:
  - Rust
  - SBOM
  - CycloneDX
  - SPDX
  - VEX
  - Cyber Resilience Act
repoUrl: https://github.com/bernardoforcillo/ward
software:
  category: SecurityApplication
  operatingSystem:
    - macOS
    - Linux
    - Windows
  license: https://www.gnu.org/licenses/agpl-3.0.html
---

Ward is an open-source command-line tool that writes a software bill of materials (SBOM) from your lockfiles, checks the components against vulnerability data, and records the result as VEX. It is one binary written in Rust, licensed under AGPL-3.0-or-later. I wrote it, for teams that have to show this evidence under the EU Cyber Resilience Act (CRA).

## What Ward does

- **SBOM generation** in CycloneDX 1.6 or 1.7 and SPDX 2.3 or 3.0.1, from lockfiles, manifests, compiled binaries and container images.
- **Vulnerability scanning** against OSV and the CISA Known Exploited Vulnerabilities (KEV) catalogue, with optional NVD, EPSS and ENISA EUVD data.
- **VEX documents** in CycloneDX, OpenVEX and CSAF 2.0.
- **Profile checks** for the CRA, BSI TR-03183-2, the NTIA and CISA minimum elements, CERT-In and ACN.
- **Ed25519 signatures**, and SARIF output for GitHub code scanning.
- **Monorepos**: a directory with several projects is scanned as one workspace.

## Engineering decisions

A single Rust binary keeps the distribution and CI integration simple. The scan starts from evidence in a project or artefact, normalizes dependency identities, and uses those identities to correlate vulnerability findings with the SBOM and VEX output.

<div class="not-prose grid gap-2 rounded-xl border border-deep-blue-200 p-4 text-sm" role="img" aria-label="Ward pipeline from project inputs to normalized components, vulnerability matching and evidence export">
  <div class="rounded-lg bg-deep-blue-100 p-3">Lockfiles, manifests and artefacts</div>
  <div aria-hidden="true">↓</div>
  <div class="rounded-lg bg-deep-blue-100 p-3">Normalized component inventory</div>
  <div aria-hidden="true">↓</div>
  <div class="rounded-lg bg-deep-blue-100 p-3">Vulnerability matching</div>
  <div aria-hidden="true">↓</div>
  <div class="rounded-lg bg-deep-blue-100 p-3">SBOM, VEX and signed evidence</div>
</div>

Explore a component inventory in the [browser Lab](/lab), or follow the [SBOM generation walkthrough](/blog/security/generate-cra-sbom). The [release history](https://github.com/bernardoforcillo/ward/releases) records available versions and changes.

## Install Ward

macOS and Linux, with Homebrew:

```sh
brew tap bernardoforcillo/ward https://github.com/bernardoforcillo/ward
brew install bernardoforcillo/ward/ward
```

Debian and Ubuntu users can install the `.deb` package from the [latest release](https://github.com/bernardoforcillo/ward/releases/latest), and Windows users the `.zip` from the same page.

## Scan a project

```sh
ward scan . -o sbom.cdx.json -o findings.vex.json
```

One command writes the SBOM and the VEX from the same scan. In CI, the [GitHub Action](https://github.com/marketplace/actions/ward-sbom-vulnerability-scan) does the same.

## What Ward does not do

Ward produces files. It does not store, monitor or submit them, it does not manage signing keys, and passing a profile check is not proof of conformity. Lockfiles rarely carry SHA-512 hashes, so a lockfile scan usually fails that one BSI TR-03183-2 check.

## Guides

- [How to generate an SBOM for the Cyber Resilience Act](/blog/security/generate-cra-sbom)
- [Generate an SBOM and scan dependencies in GitHub Actions](/blog/security/sbom-github-actions)
- [CRA SBOM requirements](/blog/security/cra-sbom-requirements)
