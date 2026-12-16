---
title: 'How to generate an SBOM for the Cyber Resilience Act, step by step'
seoTitle: 'How to generate a CRA SBOM: CycloneDX, SPDX and VEX'
description: 'Generate a Cyber Resilience Act SBOM from the command line: CycloneDX or SPDX, profile checks for CRA and BSI TR-03183-2, VEX for triage and a signature.'
date: 2026-12-16
tags:
  - sbom
  - cyber resilience act
  - cra
  - cyclonedx
  - spdx
  - vex
  - bsi tr-03183
about:
  - name: Cyber Resilience Act, Regulation (EU) 2024/2847
    url: https://eur-lex.europa.eu/eli/reg/2024/2847/oj
    type: Legislation
    identifier: 'Regulation (EU) 2024/2847'
mentions:
  - name: BSI TR-03183, Cyber Resilience Requirements for Manufacturers and Products
    url: https://www.bsi.bund.de/dok/TR-03183-en
    type: CreativeWork
    identifier: 'BSI TR-03183'
---

**Key takeaways**

- The Cyber Resilience Act (CRA) asks for an SBOM in a commonly used, machine-readable format covering at least the top-level dependencies (Annex I, Part II, point 1).
- One command can write the SBOM and the VEX document from the same scan, so the two refer to each other.
- Check the file against a profile before you file it. A generated SBOM is not automatically a complete one.
- Generate one per release, sign it, and keep it with the technical documentation.

_I use [Ward](/projects/ward) here, an open-source tool that I wrote. The steps apply to any SBOM generator. I am not a lawyer._

## Before you start

You need a project with a lockfile, such as `Cargo.lock`, `package-lock.json`, `poetry.lock` or `go.mod` with `go.sum`, or a container image saved with `docker save`. On macOS or Linux:

```sh
brew tap bernardoforcillo/ward https://github.com/bernardoforcillo/ward
brew install bernardoforcillo/ward/ward
```

## Step 1: generate the SBOM and the VEX

```sh
ward scan . \
  -o sbom.cdx.json \
  -o findings.vex.json \
  --author "Your Name" \
  --supplier "Your Company"
```

The file extension selects the format. `sbom.cdx.json` is CycloneDX 1.6; add `--spec-version 1.7` for 1.7. For SPDX, write `-o sbom.spdx.json` (2.3) or `-o sbom.spdx3.json` (3.0.1).

A lockfile describes what you intend to build. To describe what you ship, scan the artefact too, for example `ward scan image.tar -o image.cdx.json` for a container image.

## Step 2: check the SBOM against a profile

```sh
ward sbom lint sbom.cdx.json --profile cra --profile bsi
```

The output scores each profile and names what is missing. On Ward's own repository it reports:

```text
cra      100%  2/2 checks  (EU CRA)
bsi       90%  9/10 checks  (BSI TR-03183-2)
           - 218 of 218 component(s) have no SHA-512 hash
```

That gap is typical: most lockfiles carry SHA-256 or nothing. `--enrich hashes` downloads the archives of crates.io and Go modules and computes SHA-512, and `--enrich licenses` fills missing licences from deps.dev. A score counts checks, not legal conformity.

## Step 3: triage the findings

The VEX document records a status for each finding: under investigation, affected, not affected or fixed. Once you have established that a finding does not affect your product, record it in a VEX file and pass it to the next scan:

```sh
ward scan . --vex triage.openvex.json
```

Only `not_affected` statements (or `false_positive` in CycloneDX) for the exact component version remove a finding, and each removal is listed in the scan warnings.

## Step 4: sign and keep it

```sh
openssl genpkey -algorithm ed25519 -out key.pem
ward scan . -o sbom.cdx.json --sign-key key.pem
openssl pkey -in key.pem -pubout -out pub.pem
ward sbom verify sbom.cdx.json --public-key pub.pem
```

Keep the private key out of the repository. Technical documentation is kept for at least ten years after the product is placed on the market, or for the support period if that is longer (Article 13(13)).

## Where this stops

A tool cannot tell you which products are in scope, whether your dependency list matches the firmware on the device, or what you do about a finding. Those stay with you. The [CRA SBOM requirements](/blog/security/cra-sbom-requirements) article goes through the legal text.

## Frequently asked questions

### Which SBOM format does the CRA require?

None by name. Annex I asks for a commonly used and machine-readable format. CycloneDX and SPDX are the two formats in common use.

### Is a lockfile scan enough for the CRA?

It can cover the top-level dependencies, which is the legal minimum. It describes the sources and not the shipped artefact, so also check the binary or image you deliver.

### Do I have to publish the SBOM?

No. Recital 77 says manufacturers should not be obliged to make it public. Market surveillance authorities can request it.

### How often should I regenerate the SBOM?

For every release you place on the market, and keep each version. A vulnerability published later has to be matched against the versions still supported.

## Read next

- [SBOM and dependency scanning in GitHub Actions](/blog/security/sbom-github-actions), to run these steps on every release.
- [CRA SBOM requirements](/blog/security/cra-sbom-requirements), for what the law asks.
- [Engineering for the CRA](/blog/security/cra-engineering), for the technical file as a build output.
