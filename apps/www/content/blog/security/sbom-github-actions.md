---
title: 'Generate an SBOM and scan dependencies in GitHub Actions'
seoTitle: 'SBOM in GitHub Actions: generate and scan dependencies'
description: 'Add SBOM generation and vulnerability scanning to GitHub Actions: CycloneDX output, SARIF in code scanning, failing on known exploited flaws, signing.'
date: 2026-12-16
updated: 2026-12-16
tags:
  - sbom
  - github actions
  - cyclonedx
  - sarif
  - vulnerability scanning
  - cyber resilience act
  - software supply chain
---

**Key takeaways**

- A workflow step can write an SBOM and fail the build when a dependency has a known exploited vulnerability.
- SARIF output shows the findings in GitHub code scanning.
- Attach the SBOM to each release, so every version has its own.

_The examples use the [Ward](/projects/ward) Action, which I wrote. It runs on Linux x86_64 runners._

## Fail the build on known exploited vulnerabilities

```yaml
name: SBOM
on: [push, pull_request]

jobs:
  sbom:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: bernardoforcillo/ward@v0
        with:
          format: cyclonedx
          output: sbom.cdx.json
          fail-on: kev
      - uses: actions/upload-artifact@v7
        if: always()
        with:
          name: sbom
          path: sbom.cdx.json
```

`fail-on: kev` fails the job only for vulnerabilities in the CISA Known Exploited Vulnerabilities catalogue. Use `high` or `critical` for a stricter gate, or `none` to only produce the file.

`@v0` follows the latest 0.x release. Pin `@v0.3.3`, or the commit SHA, if you want the workflow to change only when you change it.

## Show the findings in code scanning

```yaml
    permissions:
      contents: read
      security-events: write
    steps:
      - uses: actions/checkout@v7
      - uses: bernardoforcillo/ward@v0
        with:
          format: sarif
          output: ward.sarif
      - uses: github/codeql-action/upload-sarif@v4
        if: always()
        with:
          sarif_file: ward.sarif
```

## Sign the SBOM

Store an Ed25519 private key (PKCS#8 PEM) as a repository secret and pass it to the step:

```yaml
      - uses: bernardoforcillo/ward@v0
        with:
          format: cyclonedx
          output: sbom.cdx.json
          sbom-sign-key: ${{ secrets.SBOM_SIGNING_KEY }}
```

## Narrow the scan in a monorepo

A repository with several projects is scanned as one workspace. Use `exclude` for test data and fixtures, and `project` to scan only some of them. A `.wardignore` file at the root does the same for every run.

## Frequently asked questions

### Does generating an SBOM in CI make a product CRA compliant?

No. It produces one piece of evidence. The CRA also asks for vulnerability handling, security updates, technical documentation and more.

### Should the build fail on every vulnerability?

Usually not. Failing on known exploited vulnerabilities keeps the gate meaningful; review the rest and record the decisions in VEX.

### Can I use the SBOM from a pull request as the release SBOM?

No. Generate the release SBOM from the tagged commit, ideally from the built artefact, and store it with that version.

## Read next

- [How to generate an SBOM for the CRA](/blog/security/generate-cra-sbom), for the same steps on the command line.
- [CRA SBOM requirements](/blog/security/cra-sbom-requirements), for what the law asks.
