---
title: 'The CRA support period: how long, how to set it, and what it costs to promise'
seoTitle: 'CRA support period: minimum five years and how to set it'
description: 'The CRA support period: at least five years unless expected use is shorter, the factors to weigh, what to tell buyers and what happens to old versions.'
date: 2026-11-29
tags:
  - cyber resilience act
  - cra
  - support period
  - security updates
  - vulnerability handling
  - product lifecycle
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

**Short answer:** under the Cyber Resilience Act (CRA), the support period is the time during which a manufacturer must handle a product's vulnerabilities and provide free security updates. It must reflect how long the product is expected to be in use and be **at least five years**, unless the expected use time is shorter. Its end date, at least month and year, must be stated clearly at the time of purchase. Each security update must then stay available for ten years or the rest of the support period, whichever is longer.

**Key takeaways**

- **Five years is a floor, not a target.** The period must match the expected use time. A machine used for fifteen years needs a longer support period than a phone case.
- **Shorter is allowed only when expected use is shorter,** and you must be able to show why.
- **The end date is a sales promise.** Month and year, clearly at purchase, on the product, packaging or digitally (Article 13(19)).
- **The reasoning goes in the technical documentation** (Annex VII, point 4), not only the date.
- **Every year of support is a cost you carry after the sale.** The [costs article](/blog/compliance/cra-costs) treats it as a liability to price, not a feature.

## The rule

Article 13(8) asks manufacturers to set a support period that reflects the time the product is expected to be in use. Five factors **must** be taken into account, and several more **may** be:

| Must weigh | May also consider |
| --- | --- |
| Reasonable user expectations | Support periods of products with similar functionality from other manufacturers |
| The nature of the product | Availability of the operating environment (for example the OS or platform it runs on) |
| Its intended purpose | Support periods of integrated components that provide core functions, when sourced from third parties |
| Relevant EU law on product lifetime | Guidance from ADCO and the Commission |

All factors are applied proportionately. The period is **at least five years**; where the product is expected to be in use for less, the support period corresponds to that shorter time. If market surveillance shows support periods are inadequate for a category, the Commission may set a minimum for that category by delegated act.

## What you must tell users

- **At purchase:** the end of the support period, at least month and year, clearly and in an easily accessible way, on the product, its packaging or digitally where applicable (Article 13(19)). A shop listing that hides it on page four does not meet this.
- **In the user information:** the support period is part of the Annex II information that ships with the product, kept available for at least ten years or the support period if longer (Article 13(18)).
- **At the end:** where technically feasible, users are notified when the support period has ended (Article 13(19)).

## What happens during and after

**During the support period** the Annex I, Part II duties apply in full: SBOM, fixing without delay, regular testing, disclosure, free security updates. The Commission's guidance confirms that these vulnerability-handling obligations last only for the support period.

**Each security update stays available** for at least ten years after it is issued, or for the rest of the support period if longer (Article 13(9)). Users who update late must still be able to get it.

**Reporting outlives support.** The duty to report actively exploited vulnerabilities and severe incidents continues after the support period ends, according to the guidance.

**Software with major versions** can limit the duty to fix vulnerabilities to the latest version, if users of earlier versions can move to it free of charge and without extra costs to adapt their hardware or software (Article 13(10)). An upgrade that needs new hardware does not qualify.

## How to set it in practice

| Product | Questions that decide it | What a defensible answer looks like |
| --- | --- | --- |
| Consumer IoT device | How long do people keep it? How long does the chipset vendor support its SDK? | Expected use from return and failure data; vendor support dates in writing |
| Industrial machine or controller | Typical service life? Customer contracts? Operating environment? | Service life from maintenance records; a plan for OS and components that will reach end of life first |
| Mobile or desktop app | How long do users stay on a version? Platform support? | Platform deprecation dates; Article 13(10) if you ship major versions |
| Component sold to other makers | What will your customers promise their users? | A period at least as long as your customers need, stated in the datasheet |

The component row is the one that catches people out. Your support period cannot realistically be longer than that of the components that provide your core functions, unless you are prepared to maintain them yourself. Ask suppliers for their support end dates now, and put them in the contract.

## What to record

Annex VII, point 4 asks for the information that was taken into account to determine the support period. Record:

1. The expected use time and where the number comes from.
2. Each factor of Article 13(8) and how it pointed.
3. The support end dates of the operating environment and core components.
4. The chosen period and end date per product version.
5. Who decided, and when.

## Why I am writing this

I write these articles as research: to understand the sector and how companies
actually run compliance day to day. They are also groundwork for a product I
will probably build, to streamline how companies handle their compliance
processes. If that interests you, **[write to me](mailto:me@bernardoforcillo.com?subject=CRA%20support%20period)** at
[me@bernardoforcillo.com](mailto:me@bernardoforcillo.com?subject=CRA%20support%20period).

_Disclosure: I work on connected products at Ganiga. Nothing is for sale yet. I am not a lawyer._

## Frequently asked questions

### How long is the support period under the CRA?

At least five years, and in any case long enough to reflect the time the product is expected to be in use. It can be shorter than five years only if the product is expected to be in use for less time. The Commission may set minimums for specific categories by delegated act.

### What must manufacturers do during the support period?

Handle vulnerabilities effectively under Annex I, Part II: keep an SBOM, fix vulnerabilities without delay, test regularly, disclose fixed vulnerabilities, run a coordinated disclosure policy, and provide security updates securely and free of charge.

### Must the support period be shown to buyers?

Yes. The end date, at least month and year, must be clearly specified at the time of purchase in an easily accessible way, on the product, its packaging or digitally where applicable. Where technically feasible, users must also be told when support has ended.

### How long must security updates remain available?

Each security update issued during the support period must remain available for at least ten years after it is issued, or for the remainder of the support period if that is longer.

### Do I have to support every old software version?

Not always. A manufacturer that places substantially modified versions of a software product on the market can provide security updates only for the latest version, if users of earlier versions can upgrade to it free of charge and without extra costs to adapt their hardware or software environment.

### Does reporting stop when the support period ends?

No. According to the Commission's guidance, the vulnerability-handling duties end with the support period, but the duty to report actively exploited vulnerabilities and severe incidents continues.

## Read next

- [What the CRA costs](/blog/compliance/cra-costs), for the cost of each year of support.
- [CRA Annex I explained](/blog/security/cra-annex-i-requirements), for the Part II duties that run during the period.
- [CRA glossary](/blog/compliance/cra-glossary), for the terms.

## References

Checked on 29 November 2026. The regulation and the Commission's guidance are primary sources.

- [_Regulation (EU) 2024/2847, Cyber Resilience Act_](https://eur-lex.europa.eu/eli/reg/2024/2847/oj),
  EUR-Lex. Article 13(8), (9), (10), (18) and (19); Annex I, Part II; Annex II; Annex VII, point 4.
- European Commission,
  [_Commission guidance on the application of Regulation (EU) 2024/2847, C/2026/6013_](https://eur-lex.europa.eu/eli/C/2026/6013),
  published in the Official Journal on 17 November 2026. Points 129–130 and 210.
- Springlex,
  [_CRA Article 13_](https://www.springlex.eu/en/packages/cra/cra-regulation/article-13/),
  consolidated reading aid.
