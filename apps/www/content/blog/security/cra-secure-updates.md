---
title: 'Secure updates under the CRA: what the law asks, and the update pipeline ENISA describes'
seoTitle: 'CRA secure updates: requirements and ENISA guidance'
description: 'What the CRA requires of updates, mapped to ENISA''s November 2026 advisory: signing, keys, anti-rollback, A/B slots, rollout, logs and recovery.'
date: 2026-11-29
tags:
  - cyber resilience act
  - cra
  - secure updates
  - firmware updates
  - ota
  - code signing
  - enisa
  - secure by design
about:
  - name: Cyber Resilience Act, Regulation (EU) 2024/2847
    url: https://eur-lex.europa.eu/eli/reg/2024/2847/oj
    type: Legislation
    identifier: 'Regulation (EU) 2024/2847'
  - name: ENISA Technical Advisory on Secure Update Mechanisms
    url: https://www.enisa.europa.eu/node/19615
    type: CreativeWork
mentions:
  - name: European Union Agency for Cybersecurity (ENISA)
    url: https://www.enisa.europa.eu
    type: Organization
---

**Short answer:** the Cyber Resilience Act (CRA) requires that vulnerabilities can be fixed through security updates, installed automatically by default where applicable with an opt-out, protected for integrity, distributed securely, provided free of charge and without delay, kept separate from feature updates where feasible, and kept available for at least ten years. It does not prescribe an architecture. ENISA's Technical Advisory on Secure Update Mechanisms, published on 4 November 2026, describes one in seven lifecycle steps, with controls for each.

**Key takeaways**

- **Six CRA points touch updates:** Annex I, Part I, points 2(c) and 2(f); Part II, points 2, 4, 7 and 8; plus Article 13(9) on keeping each update available.
- **Trust the signature, not the server.** In ENISA's model the device holds a root public key, and CDNs and mirrors are untrusted by default.
- **Protect against downgrades.** Version checks alone are not enough; keep a protected anti-rollback counter that advances only after a healthy boot.
- **Make installs atomic.** Write to an inactive A/B slot, switch atomically, fall back if health checks fail.
- **Record outcomes.** An update you cannot prove was installed is weak evidence, both for the CRA and in a liability case.

## What the CRA requires

| CRA point | Requirement on updates |
| --- | --- |
| Annex I, Part I, 2(c) | Vulnerabilities can be addressed through security updates, including, where applicable, automatic updates by default with a clear opt-out, notification of available updates, and the option to postpone them temporarily |
| Annex I, Part I, 2(f) | Integrity of programs and configuration protected against unauthorised modification; corruption reported |
| Annex I, Part II, 2 | Vulnerabilities fixed without delay; security updates separate from functionality updates where technically feasible |
| Annex I, Part II, 4 | Information on fixed vulnerabilities published, with guidance on remediation |
| Annex I, Part II, 7 | Mechanisms to distribute updates securely, so fixes arrive in a timely manner and, where applicable, automatically |
| Annex I, Part II, 8 | Security updates disseminated without delay, free of charge, with advisory messages |
| Article 13(9) | Each security update kept available for ten years after issue, or for the rest of the support period if longer |

Automatic updates are not universal: the CRA's recitals leave room for products integrated as components, used in professional networks, or in industrial settings where an automatic update could disrupt operations. Record which applies to your product and why.

## The update lifecycle, step by step

ENISA splits an update's life into seven steps and names what goes wrong at each. The examples are the advisory's own.

| Step | What can go wrong | Controls ENISA recommends |
| --- | --- | --- |
| 1. Build, package, establish trust | Compromised build system, dependency or signing key (example: SolarWinds) | Isolated build environment; dependency checks with an SBOM; provenance and attestation (SLSA, in-toto, Sigstore); keys in an HSM with separated roles; defined rotation and revocation |
| 2. Publish | Manipulated metadata or payload, compromised publication service | Signed metadata bound to the artefacts; consistent metadata for the whole set, so parts cannot be mixed and matched; controlled release with separation of duties |
| 3. Check for updates | Redirection, DNS hijacking, fake services, replay and freeze attacks | Trusted sources only, over TLS with no insecure fallback; redirects only to approved hosts; freshness checks (expiry, monotonic sequence number) |
| 4. Retrieve | Substituted or corrupted payload | CDNs and mirrors treated as untrusted; download staged as untrusted until verified |
| 5. Verify | Weak signature, certificate or version checks; downgrade attacks | Signature and hash checks before anything is unpacked or run; applicability checks for product, version and configuration; protected anti-rollback state |
| 6. Install | Malicious code with elevated privileges, faulty update, interrupted install (example: a faulty, non-malicious update that disabled systems at scale) | Install to the inactive A/B slot, switch atomically, fall back to the known-good slot on failed health checks; staged rollout with monitoring |
| 7. Record status | Failures unreported, logs suppressed | Log outcomes, protect logs against tampering, report integrity failures, show status to users or administrators |

The advisory works through one example end to end: a smart thermostat moving from version 1.0.0 to a security-only 1.1.0. Its manifest carries a hash, size, applicability, timestamp, expiry, rollback counter and advisory details, signed and published with the package. The rollback counter moves only after the new firmware boots healthily.

## A minimal design that meets both

For a small manufacturer of connected devices, this is the smallest design I would defend:

1. **Two keys:** an offline root key whose public half is the device's trust anchor, and an operational signing key it authorises. Root in an HSM or offline; operational key in a cloud HSM or KMS. ENISA's example uses exactly this two-level model; TUF or Uptane are the step up.
2. **Signed manifest per release:** version, hash, size, target hardware, expiry, rollback counter, and whether it is a security-only release.
3. **Verify before unpack,** on the device, against the trust anchor, including freshness and anti-rollback.
4. **A/B slots with health check** and automatic fallback.
5. **Security channel separate from features,** so a fix can ship without the next feature release.
6. **Staged rollout:** a small percentage first, with a stop rule based on install failures.
7. **Outcome records:** which device version installed which update, and when, without collecting behavioural data.
8. **Archive:** every security update kept downloadable for at least ten years.

Each item produces an artefact that belongs in the technical documentation: key ceremony records, manifests, verification tests, rollout logs. The [technical documentation article](/blog/security/cra-technical-documentation) shows where they go.

## Where updates meet other laws

- **Machinery Regulation:** from 20 January 2027, safety software uploaded after placing on the market must be recorded in a tracing log kept for five years. See [Machinery Regulation cybersecurity](/blog/compliance/machinery-regulation-cybersecurity).
- **Product Liability Directive:** a missing security update that was within the manufacturer's control can make a product defective. Update records are your evidence. See [the PLD article](/blog/compliance/product-liability-directive-software).
- **Substantial modification:** a security update is generally not a substantial modification under the CRA; a feature update that changes the risk or the intended purpose can be.

## Why I am writing this

I write these articles as research: to understand the sector and how companies
actually run compliance day to day. They are also groundwork for a product I
will probably build, to streamline how companies handle their compliance
processes. If that interests you, **[write to me](mailto:me@bernardoforcillo.com?subject=CRA%20secure%20updates)** at
[me@bernardoforcillo.com](mailto:me@bernardoforcillo.com?subject=CRA%20secure%20updates).

_Disclosure: I work on connected products at Ganiga. Nothing is for sale yet. I am not a lawyer._

## Frequently asked questions

### What does the CRA require for software updates?

That vulnerabilities can be fixed through security updates, delivered securely, free of charge and without delay, with integrity protection, separate from feature updates where feasible, installed automatically by default where applicable with an opt-out, and each kept available for at least ten years or the rest of the support period.

### Does the CRA require automatic updates?

Where applicable, security updates should install automatically by default, with a clear and easy opt-out and the option to postpone them temporarily. The CRA's recitals recognise cases where automatic updates are not appropriate, such as products used as components or in industrial environments.

### What is ENISA's Technical Advisory on Secure Update Mechanisms?

Non-binding technical guidance published by ENISA on 4 November 2026 for manufacturers of products with digital elements, especially small and medium-sized ones. It describes a seven-step update lifecycle, the threats at each step and the controls to address them, mapped to the CRA's Annex I.

### How do I prevent firmware downgrade attacks?

Check versions during verification and keep a protected anti-rollback state on the device, such as a rollback counter or monotonic sequence number, that advances only after the new firmware has booted successfully. Signed metadata with expiry also protects against replay and freeze attacks.

### Is a security update a substantial modification under the CRA?

Generally not. According to the Commission's guidance, a change is a substantial modification when it affects compliance with the essential requirements or changes the intended purpose in a way the risk assessment did not consider. Security updates usually reduce risk rather than change it.

## Read next

- [CRA Annex I explained](/blog/security/cra-annex-i-requirements), for every requirement that touches updates.
- [The CRA support period](/blog/compliance/cra-support-period), for how long updates must keep coming.
- [Engineering for the CRA](/blog/security/cra-engineering), for the evidence pipeline.

## References

Checked on 29 November 2026. The regulation is a primary source; the ENISA advisory is official, non-binding guidance.

- [_Regulation (EU) 2024/2847, Cyber Resilience Act_](https://eur-lex.europa.eu/eli/reg/2024/2847/oj),
  EUR-Lex. Article 13(9); Annex I, Part I point 2(c) and (f), Part II points 2, 4, 7 and 8.
- ENISA,
  [_Technical Advisory on Secure Update Mechanisms_](https://www.enisa.europa.eu/node/19615),
  version 1.0, 4 November 2026 ([PDF](https://www.enisa.europa.eu/sites/default/files/2026-11/ENISA%20Technical%20Advisory%20-%20Update%20Mechanisms%20-%20v1.pdf)).
- European Commission,
  [_Commission guidance on the application of Regulation (EU) 2024/2847, C/2026/6013_](https://eur-lex.europa.eu/eli/C/2026/6013),
  published in the Official Journal on 17 November 2026. Points 104–109.
