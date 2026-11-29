---
title: 'CRA Annex I explained: the 13 product requirements and 8 vulnerability-handling duties, one by one'
seoTitle: 'CRA Annex I explained: every requirement, Part I and Part II'
description: 'Every CRA Annex I requirement in plain words: what Part I asks of the product, what Part II asks of the manufacturer, and the evidence for each.'
date: 2026-11-29
tags:
  - cyber resilience act
  - cra
  - annex i
  - essential cybersecurity requirements
  - secure by design
  - vulnerability handling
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

**Short answer:** Annex I of the Cyber Resilience Act (CRA) holds the essential cybersecurity requirements. **Part I** says what the product must be: designed for a level of cybersecurity appropriate to its risks, with thirteen specific properties, from no known exploitable vulnerabilities to secure data deletion. **Part II** says what the manufacturer must do for the whole support period: eight vulnerability-handling duties, from an SBOM to free security updates. Part I applies "on the basis of the cybersecurity risk assessment"; Part II applies in full.

**Key takeaways**

- **Part I is risk-based.** Point 1 sets the general duty; the thirteen properties in point 2 apply where the risk assessment shows they are relevant. A requirement you consider not applicable needs a written reason.
- **Part II is not optional.** The eight vulnerability-handling duties apply to every in-scope product, for the whole support period.
- **Every requirement needs evidence,** not only a design decision: a test, a record or an artefact you can show an authority. The [technical documentation article](/blog/security/cra-technical-documentation) explains where it goes.
- **No harmonised standard is cited yet.** Until one is, you meet Annex I directly and describe the solutions you adopted.

## Part I: what the product must be

Point 1 is the general rule: products are designed, developed and produced to ensure a level of cybersecurity appropriate to the risks. Point 2 lists thirteen properties that products must have, on the basis of the risk assessment and where applicable. The letters are the CRA's.

### 2(a) No known exploitable vulnerabilities

The product is placed on the market without known exploitable vulnerabilities. In practice this is a release gate: every known vulnerability in the shipped artefact is fixed, or analysed and documented as not exploitable. Evidence: the SBOM of the release, the vulnerability scan and the triage decisions.

### 2(b) Secure by default configuration

The product ships with a secure configuration, including the possibility to reset it to its original state, unless agreed otherwise with a business user for a tailor-made product. Typical controls: no default shared passwords, unused services disabled, remote access off until enabled. Evidence: the default configuration file and a test that verifies it.

### 2(c) Security updates

Vulnerabilities can be addressed through security updates, including, where applicable, automatic updates enabled by default with a clear and easy opt-out, user notification of available updates, and the option to postpone them temporarily. Evidence: the update mechanism design and tests of install, failure and rollback.

### 2(d) Protection from unauthorised access

Appropriate control mechanisms, including authentication and identity or access management, protect against unauthorised access, and possible unauthorised access is reported. Evidence: the access-control model and authentication tests.

### 2(e) Confidentiality

Stored, transmitted or otherwise processed data, personal or not, is protected, for example by encrypting relevant data at rest or in transit with state-of-the-art mechanisms. Evidence: the cryptography inventory and the configuration of TLS and storage encryption.

### 2(f) Integrity

Data, commands, programs and configuration are protected against manipulation or modification not authorised by the user, and corruptions are reported. Typical controls: signed firmware, secure boot, authenticated commands. Evidence: the signing and verification design and tamper tests.

### 2(g) Data minimisation

The product processes only data that is adequate, relevant and limited to what is necessary for its intended purpose. Evidence: a data inventory per function, with the reason each item is collected.

### 2(h) Availability of essential functions

Essential and basic functions stay available, also after an incident, including through resilience and mitigation measures against denial-of-service attacks. Evidence: a list of essential functions and load or fault tests.

### 2(i) Minimal impact on other devices and networks

The product minimises its own negative impact on the availability of services provided by other devices or networks. Typical controls: rate limits, back-off on reconnection, no uncontrolled broadcast. Evidence: network behaviour tests.

### 2(j) Limited attack surface

The product is designed, developed and produced to limit attack surfaces, including external interfaces. Typical controls: closed debug ports, minimal open network ports, removed test code. Evidence: an interface inventory and a port scan of the production image.

### 2(k) Reduced impact of incidents

The product reduces the impact of an incident through appropriate exploitation-mitigation mechanisms and techniques. Typical controls: memory protection, privilege separation, sandboxing. Evidence: the build flags and the architecture showing isolation.

### 2(l) Security logging and monitoring

The product provides security-related information by recording and monitoring relevant internal activity, including access to or modification of data, services or functions, with an opt-out for the user. Evidence: the list of logged security events and where they go.

### 2(m) Secure data removal and transfer

Users can securely and easily remove all data and settings permanently and, where data can be transferred to other products or systems, transfer it securely. Evidence: a factory-reset test that verifies data is gone.

## Part II: what the manufacturer must do

These duties apply for the whole support period. The numbering is the CRA's.

### 1. Identify and document components and vulnerabilities

Identify and document the vulnerabilities and components in the product, including by drawing up a software bill of materials in a commonly used, machine-readable format covering at least the top-level dependencies. See [CRA SBOM requirements](/blog/security/cra-sbom-requirements).

### 2. Address and remediate vulnerabilities without delay

Fix vulnerabilities without delay, including by providing security updates, and, where technically feasible, provide new security updates separately from functionality updates. Evidence: the vulnerability tracker with dates from discovery to fix.

### 3. Test and review regularly

Apply effective and regular tests and reviews of the product's security. According to the Commission's guidance, "regular" means checking whether new threats or vulnerabilities call for new tests, not repeating the same set unchanged.

### 4. Disclose fixed vulnerabilities

Once a security update is available, share and publicly disclose information about fixed vulnerabilities: a description, the affected products, the impact, the severity, and how users can remediate. Publication can be delayed where the risks of disclosing outweigh the security benefits, until users have had the chance to apply the patch.

### 5. Have a coordinated vulnerability disclosure policy

Put in place and enforce a policy for coordinated vulnerability disclosure: how you receive reports, how you work with reporters, and when you publish.

### 6. Make reporting easy

Take measures to facilitate the sharing of information about potential vulnerabilities in the product and its third-party components, including by providing a contact address for reporting vulnerabilities. A `security.txt` file on your website is the common way to publish it.

### 7. Distribute updates securely

Provide mechanisms to distribute updates securely, so that vulnerabilities are fixed or mitigated in a timely manner and, where applicable for security updates, automatically.

### 8. Make security updates free and timely

Disseminate security updates without delay and, unless otherwise agreed with a business user for a tailor-made product, free of charge, with advisory messages that tell users what to do.

## How Part I and Part II fit together

Part I is checked at the moment each unit is placed on the market. Part II is a process that runs for years afterwards. In engineering terms, Part I is a release gate and Part II is an operating model. The [engineering guide](/blog/security/cra-engineering) turns both into requirements with owners, controls and tests; the [operating model article](/blog/compliance/cra-operations) covers the clocks that Part II starts.

## Why I am writing this

I write these articles as research: to understand the sector and how companies
actually run compliance day to day. They are also groundwork for a product I
will probably build, to streamline how companies handle their compliance
processes. If that interests you, **[write to me](mailto:me@bernardoforcillo.com?subject=CRA%20Annex%20I)** at
[me@bernardoforcillo.com](mailto:me@bernardoforcillo.com?subject=CRA%20Annex%20I).

_Disclosure: I work on connected products at Ganiga. Nothing is for sale yet. I am not a lawyer._

## Frequently asked questions

### What does Annex I of the Cyber Resilience Act require?

Part I requires products to be designed for a level of cybersecurity appropriate to their risks, with thirteen properties such as no known exploitable vulnerabilities, secure default configuration, security updates, access control, confidentiality and integrity. Part II requires manufacturers to handle vulnerabilities for the support period through eight duties, including an SBOM and free security updates.

### Do all Annex I requirements apply to every product?

Part I applies on the basis of the cybersecurity risk assessment and where applicable, so a property can be judged not relevant if the risk assessment justifies it in writing. The Part II vulnerability-handling duties apply to every product in scope for the whole support period.

### What is Annex I Part I of the CRA?

The product-security part of the essential requirements: a general duty to ensure cybersecurity appropriate to the risks, and thirteen properties in point 2, labelled (a) to (m), from no known exploitable vulnerabilities at release to secure removal of user data.

### Does the CRA require automatic updates?

Where applicable, security updates should be installed automatically by default, with a clear and easy way for users to opt out and to postpone them temporarily. Security updates must also be free of charge and, where technically feasible, separate from feature updates.

### Are there harmonised standards for Annex I?

Not with a presumption of conformity yet. No CRA harmonised standard was cited in the Official Journal as of 17 November 2026. The vulnerability-handling standard FprEN 40000-1-3, covering Part II, went to formal vote on 19 November 2026.

## Read next

- [Engineering for the CRA](/blog/security/cra-engineering), Annex I as a requirements table with evidence.
- [CRA technical documentation](/blog/security/cra-technical-documentation), where the evidence goes.
- [CRA glossary](/blog/compliance/cra-glossary), for the terms used here.

## References

Checked on 29 November 2026. The regulation and the Commission's guidance are primary sources.

- [_Regulation (EU) 2024/2847, Cyber Resilience Act_](https://eur-lex.europa.eu/eli/reg/2024/2847/oj),
  EUR-Lex. Article 6; Article 13; Annex I, Parts I and II.
- European Commission,
  [_Commission guidance on the application of Regulation (EU) 2024/2847, C/2026/6013_](https://eur-lex.europa.eu/eli/C/2026/6013),
  published in the Official Journal on 17 November 2026. Points 237–240.
