---
title: 'CRA technical documentation: Annex VII as a checklist you can build from'
seoTitle: 'CRA technical documentation: the Annex VII checklist'
description: 'What CRA technical documentation must contain, point by point from Annex VII: who writes each part, the evidence behind it, gaps, and retention.'
date: 2026-11-29
tags:
  - cyber resilience act
  - cra
  - technical documentation
  - annex vii
  - conformity assessment
  - sbom
  - risk assessment
about:
  - name: Cyber Resilience Act, Regulation (EU) 2024/2847
    url: https://eur-lex.europa.eu/eli/reg/2024/2847/oj
    type: Legislation
    identifier: 'Regulation (EU) 2024/2847'
  - name: Commission guidance on the application of the Cyber Resilience Act, C/2026/6013
    url: https://eur-lex.europa.eu/eli/C/2026/6013
    type: CreativeWork
    identifier: 'C/2026/6013'
---

**Short answer:** the CRA technical documentation is the file that proves a product meets the essential cybersecurity requirements of Annex I. Annex VII lists its minimum content in eight points: product description, design and vulnerability-handling processes, risk assessment, support period, standards applied, test reports, the EU declaration of conformity and, on request, the SBOM. It is drawn up before the product is placed on the market, kept up to date at least during the support period, and kept for at least ten years.

**Key takeaways**

- **Article 31** sets the rule: the documentation contains all relevant data on how the manufacturer meets Annex I, and at least the elements of **Annex VII**.
- It must exist **before placing on the market** and be **kept up to date, at least during the support period** (Article 31(2)). A document written once for the declaration and never touched again does not meet that.
- Keep it for **at least ten years** after the product is placed on the market, or for the support period if longer (Article 13(13)).
- Every route needs it: self-assessment (Module A) and notified-body assessment (Modules B+C and H) start from the same file.
- Micro and small enterprises will get a **simplified form**, but only once the Commission adopts it by implementing act (Article 33(5)). None had been adopted when I checked on 29 November 2026.

## Annex VII, point by point

The table follows Annex VII in order. "Owner" is who usually produces the content in a product company; "evidence" is the artefact that should sit behind the text.

| Point | What it asks for | Owner | Evidence behind it | Common gap |
| --- | --- | --- | --- | --- |
| 1(a) | Intended purpose of the product | Product management | Product brief; the core-functionality statement used for classification | Purpose written for marketing, not for the risk assessment |
| 1(b) | Software versions affecting compliance with the essential requirements | Engineering | Release list per version on sale | Versions in the file do not match what ships |
| 1(c) | For hardware: photographs or illustrations of external features, marking and internal layout | Hardware | Photos per hardware revision | Old revision photographed |
| 1(d) | User information and instructions (Annex II) | Product and documentation | The shipped user information, including support end date and security contact | Annex II items missing, such as the support period |
| 2(a) | Design and development information: drawings, schemes, and where applicable a system architecture showing how software components build on or feed into each other | Engineering | Architecture diagram per release, including the cloud back end and third-party services | Back end and companion app left out |
| 2(b) | Vulnerability-handling processes: the SBOM, the coordinated vulnerability disclosure policy, evidence of a contact address for reporting vulnerabilities, and the technical solutions for secure distribution of updates | Product security | SBOM per version, published disclosure policy, security contact, update signing and delivery design | Process described but no record that it runs |
| 2(c) | Production and monitoring processes, and their validation | Operations and quality | Manufacturing and provisioning procedures (keys, firmware loading) and their validation | Validation missing; only a description |
| 3 | Cybersecurity risk assessment (Article 13), including how each requirement of Annex I, Part I applies | Product security | Risk assessment with one entry per Annex I requirement: applies or not, why, control | Requirements skipped without a reason |
| 4 | Information used to determine the support period (Article 13(8)) | Product management | Expected use time, comparable products, component support, and the reasoning | End date given without the reasoning |
| 5 | Harmonised standards, common specifications or certification schemes applied, in whole or in part; otherwise the solutions adopted for Annex I, Parts I and II | Engineering and compliance | Standards list with the parts applied; or the solution per requirement | "Based on IEC 62443" without saying which parts |
| 6 | Test reports showing conformity of the product **and of the vulnerability-handling processes** with Annex I, Parts I and II | Engineering and product security | Test results per release; evidence that vulnerability handling was exercised | Only product tests; processes untested |
| 7 | Copy of the EU declaration of conformity | Compliance | Signed declaration (Article 28) | Declaration drafted before the assessment ended |
| 8 | Where applicable, the SBOM, further to a reasoned request from a market surveillance authority | Product security | The SBOM of the version concerned | No SBOM for older versions still in support |

Three points in this table do most of the work, and they are the ones teams underestimate: **2(b)**, because it asks for processes and evidence that they run; **3**, because Annex I has thirteen product requirements and every one needs an answer; and **6**, because tests must cover vulnerability handling, not only the product.

## Five rules that make it hold up

**1. One file per product, versioned per release.** The documentation describes a specific product as placed on the market. When the software changes, the parts that changed (versions, SBOM, tests, risk assessment if the risk changed) change with it. The [engineering guide](/blog/security/cra-engineering) shows a repository layout that does this with every build.

**2. The cloud is in it.** If your product relies on a back end you designed and cannot perform a function without it, that remote data processing is part of the product and belongs in the architecture, the risk assessment and the tests. The Commission's guidance also asks for remote data processing and third-party remote solutions to be stated in the documentation.

**3. Variants can share, but must say so.** Products in a family can share a risk assessment where they share the relevant properties, according to the guidance. The file should say which variants it covers and where they differ.

**4. Constraints are documented, not hidden.** Where a requirement can only be met in part because of the product's intended purpose, for example interoperating with systems that support only an older protocol, the guidance asks the manufacturer to document the constraint, assess the risk, apply compensating measures, enable the secure option by default where possible, and reassess periodically.

**5. One file for several laws, if it shows each.** The same evidence often serves the Radio Equipment Directive, the Machinery Regulation and the CRA. A single risk assessment is acceptable if it shows compliance with each act separately. The [one evidence base article](/blog/compliance/one-evidence-base) explains what can be merged and what cannot.

## Language, retention and who sees it

- **Language:** for a notified-body procedure, an official language of the Member State where the body is established, or a language the body accepts (Article 31(4)).
- **Retention:** at least ten years after placing on the market, or the support period if longer, at the disposal of market surveillance authorities (Article 13(13)).
- **Who sees it:** market surveillance authorities on request, and the notified body when one is involved. It is not published. Under the new Product Liability Directive a court can order evidence to be disclosed, so it can also end up in a liability case; the [PLD article](/blog/compliance/product-liability-directive-software) explains how.

## What I would do this quarter

1. **Create the skeleton:** one folder per product with the eight Annex VII points as files, even if most are empty.
2. **Fill point 3 first:** the Annex I risk assessment drives everything else.
3. **Make 1(b), 2(b) and 6 build outputs:** versions, SBOM and test results generated by the release pipeline.
4. **Write the support-period reasoning** (point 4) and put the end date in the user information.
5. **Run a dry review:** someone who did not write the file reads it as an authority would and lists what they cannot verify.

## Why I am writing this

I write these articles as research: to understand the sector and how companies
actually run compliance day to day. They are also groundwork for a product I
will probably build, to streamline how companies handle their compliance
processes. If that interests you, **[write to me](mailto:me@bernardoforcillo.com?subject=CRA%20technical%20documentation)** at
[me@bernardoforcillo.com](mailto:me@bernardoforcillo.com?subject=CRA%20technical%20documentation).

_Disclosure: I work on connected products at Ganiga. Nothing is for sale yet. I am not a lawyer._

## Frequently asked questions

### What must the CRA technical documentation contain?

At least the eight points of Annex VII: a general description of the product, design and vulnerability-handling information including the SBOM, the cybersecurity risk assessment, the information used to set the support period, the standards or solutions applied, test reports, a copy of the EU declaration of conformity, and the SBOM on a reasoned request from a market surveillance authority.

### When must the CRA technical documentation be ready?

Before the product is placed on the market. It must then be kept up to date where appropriate, at least during the support period (Article 31(2)). The product requirements apply to units placed on the market from 11 December 2027.

### How long must CRA technical documentation be kept?

For at least ten years after the product is placed on the market, or for the support period if that is longer, at the disposal of market surveillance authorities (Article 13(13)).

### Is there a simplified technical documentation for SMEs?

The CRA provides for a simplified form for microenterprises and small enterprises, which notified bodies must accept, once the Commission establishes it by implementing act (Article 33(5)). No such act had been adopted as of 29 November 2026.

### Does the technical documentation have to be published?

No. It is made available to market surveillance authorities on request and to the notified body when one is involved. Users receive the separate information and instructions of Annex II, not the technical file.

### Can one technical file cover the CRA and other EU laws?

The evidence can be shared, and a single risk assessment covering several laws is acceptable if it shows compliance with each one. For products also covered by the AI Act's high-risk rules (Article 12 of the CRA), Article 31(3) provides for a single set of technical documentation.

## Read next

- [Engineering for the CRA](/blog/security/cra-engineering), for the
  documentation as a build output.
- [CRA SBOM requirements](/blog/security/cra-sbom-requirements), for points
  2(b) and 8.
- [One product, many laws: one evidence base](/blog/compliance/one-evidence-base),
  for sharing evidence across laws.

## References

Checked on 29 November 2026. The regulation and the Commission's guidance are primary sources.

- [_Regulation (EU) 2024/2847, Cyber Resilience Act_](https://eur-lex.europa.eu/eli/reg/2024/2847/oj),
  EUR-Lex. Articles 13(8), 13(13), 28, 31 and 33(5); Annexes I, II and VII.
- European Commission,
  [_Commission guidance on the application of Regulation (EU) 2024/2847, C/2026/6013_](https://eur-lex.europa.eu/eli/C/2026/6013),
  published in the Official Journal on 17 November 2026. Points 32, 175–177 and 204.
- Springlex,
  [_CRA Annex VII: content of the technical documentation_](https://www.springlex.eu/en/packages/cra/cra-regulation/annex-7/),
  consolidated reading aid.
- Merois Security,
  [_Cyber Resilience Act technical documentation_](https://meroisecurity.com/en/cyber-resilience-act/guides/cra-technical-documentation/).
