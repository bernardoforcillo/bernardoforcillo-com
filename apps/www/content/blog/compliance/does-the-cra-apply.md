---
title: 'Does the Cyber Resilience Act apply to my product? A decision path, with the edge cases'
seoTitle: 'Does the CRA apply to my product? Scope explained'
description: 'Does the Cyber Resilience Act apply to your product? Five questions decide it: apps, SaaS, firmware, components, open source, spare parts and old designs.'
date: 2026-11-29
tags:
  - cyber resilience act
  - cra
  - cra scope
  - product with digital elements
  - remote data processing
  - saas
  - connected products
about:
  - name: Cyber Resilience Act, Regulation (EU) 2024/2847
    url: https://eur-lex.europa.eu/eli/reg/2024/2847/oj
    type: Legislation
    identifier: 'Regulation (EU) 2024/2847'
  - name: Commission guidance on the application of the Cyber Resilience Act, C/2026/6013
    url: https://eur-lex.europa.eu/eli/C/2026/6013
    type: CreativeWork
    identifier: 'C/2026/6013'
mentions:
  - name: Medical Devices Regulation, Regulation (EU) 2017/745
    url: https://eur-lex.europa.eu/eli/reg/2017/745/oj
    type: Legislation
    identifier: 'Regulation (EU) 2017/745'
  - name: Vehicle General Safety Regulation, Regulation (EU) 2019/2144
    url: https://eur-lex.europa.eu/eli/reg/2019/2144/oj
    type: Legislation
    identifier: 'Regulation (EU) 2019/2144'
---

**Short answer:** the Cyber Resilience Act (CRA) applies to almost every hardware or software product sold in the EU that can exchange data with a device or a network, from 11 December 2027 for its product rules and since 11 September 2026 for reporting actively exploited vulnerabilities. The exceptions are narrow: a few sectors with their own rules, identical spare parts, national-security products, software only run remotely as a service, and non-commercial open source.

**Key takeaways**

- The test is **data connection**, not electronics. A product is in scope if its intended or reasonably foreseeable use includes a direct or indirect, logical or physical data connection to a device or network (Article 2(1)).
- **Software that runs on the user's side is a product**: apps, desktop software, firmware, browser extensions. A website or web application that runs only on your servers is not, on that basis alone.
- A **cloud back end is part of your product** when you designed it (or had it designed) and the product cannot perform one of its functions without it.
- **Sector exclusions are narrow**: medical devices, in vitro diagnostics, type-approved vehicles, certified civil aviation products, marine equipment, and products made exclusively for national security or defence.
- **Old designs are not exempt.** Each unit placed on the market from 11 December 2027 must comply, even if the product was designed years earlier.

## Five questions that decide it

Answer them in order. The first "no" that ends the path tells you why the CRA does not apply; otherwise it does.

| # | Question | If yes | If no | Basis |
| --- | --- | --- | --- | --- |
| 1 | Is it a software or hardware product, or a component of one, that you **make available on the EU market** in the course of a commercial activity? | Go to 2 | Not in scope (for example a purely internal tool, or non-commercial open source) | Article 2(1), Article 3; guidance on open source |
| 2 | Can it **exchange data** with a device or network, directly or indirectly, in its intended or foreseeable use? | Go to 3 | Not in scope (for example electronics that only switch a signal on and off) | Article 2(1); guidance points 26–28 |
| 3 | Does it **execute on the user's side** (hardware, firmware, installed software), rather than only on your servers? | Go to 4 | A pure SaaS or website is not a product with digital elements on that basis alone; it may still be remote data processing of a product (see below) | Guidance points 20–21 |
| 4 | Is it covered by a **sector exclusion**: medical devices, in vitro diagnostics, type-approved vehicles, certified aviation products, marine equipment, exclusive national security or defence use? | Not in scope (the sector rules apply instead) | Go to 5 | Article 2(2)–(4), (7) |
| 5 | Is it an **identical spare part**, made to the same specifications as the component it replaces? | Not in scope | **In scope** | Article 2(6); guidance points 96–101 |

If the product is in scope, the next question is its tier (default, important or critical), which decides who checks conformity. The [classification article](/blog/compliance/cra-product-classification) covers that.

## Common products, one by one

| Product | In scope? | Why |
| --- | --- | --- |
| Connected device with firmware (IoT sensor, gateway, smart appliance) | Yes | Hardware with embedded software and a data connection |
| Companion mobile app for a device | Yes | Software executing on the user's side; part of the same product when the device needs it to work |
| Desktop or mobile app sold on its own | Yes | Standalone software supplied to and run by the user |
| Browser extension | Yes | Runs on the user's side (guidance point 20) |
| Website or web application | Not on that basis | Runs remotely and is only accessed by the user (guidance point 21) |
| Cloud back end of a connected product | Yes, as part of the product | When you designed it and the product cannot perform a function without it |
| Third-party SaaS your product uses | Not as your product | Treated like a component: due diligence, not your conformity |
| Microcontroller, radio module or SDK sold separately | Yes | Components placed on the market separately are products in their own right |
| Firmware update for a product already sold | Depends | A security update is generally not a substantial modification; a change that alters the risk or the intended purpose can be |
| Identical spare part | No | Article 2(6), if made to the same specifications |
| Replacement part with different security features | Yes | Not identical (guidance point 100) |
| Open-source library published without monetisation | No | Not made available in the course of a commercial activity |
| Open-source software you monetise | Yes | Commercial activity, whatever the licence |
| Medical device under the MDR | No | Article 2(2) |
| Telematics unit in a type-approved vehicle | No, for the vehicle | Article 2(2); aftermarket devices outside type approval need their own analysis |
| Industrial machine with a controller and network port | Yes | And the Machinery Regulation applies too |
| Product designed in 2023, still sold in 2028 | Yes, per unit | Units placed on the market from 11 December 2027 must comply (guidance points 33–39) |

## The edge cases that cause most arguments

**Software as a service.** The CRA regulates products, not services. Software that only runs remotely and is accessed through a browser is not a product with digital elements on that basis alone. But if that software is the back end of a product you sell, and you designed it, it counts as the product's **remote data processing** and must meet the CRA with it. The Commission's guidance holds this even when the back end runs on a third-party cloud. The [engineering guide](/blog/security/cra-engineering) covers where the product ends.

**Data connection.** Scope depends on the capacity to exchange digital information, not on the presence of electronics. A data connection means binary states deliberately encoded by a sender and decodable by a receiver; simply switching a signal on and off is not enough (guidance points 26–28). A USB port used only for charging is not a data connection; a USB port that carries data is. A product that connects indirectly, for example through a hub, is still in scope.

**Software delivered separately.** Software the product needs to perform its intended functions is part of the product even when the user gets it through another channel, such as an app store (guidance point 25). A wearable and its companion app form one product.

**Products designed before the CRA.** There is no grandfathering by design date. What changes is the evidence: a product designed earlier may not need a redesign if its risk assessment and technical documentation show appropriate cybersecurity (guidance points 33–38). Vulnerability handling and user information still apply (point 39).

**Units already on the market.** The product requirements apply to units placed on the market from 11 December 2027. Units placed before that date are not retrofitted, but the **reporting duty applies to them already**: since 11 September 2026 manufacturers must report actively exploited vulnerabilities in all their in-scope products, old units included.

**Open source.** The licence does not decide scope; commercial activity does. The [open-source article](/blog/security/open-source-cra) explains when open source counts as placed on the market and the lighter regime for stewards.

**Unfinished software and trade fairs.** Software made available for a limited period in an unfinished form for testing, and products shown at trade fairs, can be made available without meeting the requirements, provided it is clearly indicated that they do not comply (Article 4). Demo code that is not placed on the market is not in scope (guidance point 23).

## What to record

Whatever the answer, write it down per product: the five questions, your answer to each, and the article or guidance point you relied on. If a product is out of scope, the record is what you show a market surveillance authority that disagrees. If it is in scope, the same record starts your technical documentation.

## Why I am writing this

I write these articles as research: to understand the sector and how companies
actually run compliance day to day. They are also groundwork for a product I
will probably build, to streamline how companies handle their compliance
processes. If that interests you, **[write to me](mailto:me@bernardoforcillo.com?subject=CRA%20scope)** at
[me@bernardoforcillo.com](mailto:me@bernardoforcillo.com?subject=CRA%20scope).

_Disclosure: I work on connected products at Ganiga. Nothing is for sale yet. I am not a lawyer._

## Frequently asked questions

### Does the Cyber Resilience Act apply to my product?

It does if the product is hardware or software made available on the EU market in a commercial activity, can exchange data with a device or network, runs at least partly on the user's side, and is not in an excluded sector or an identical spare part. Most connected devices, apps and embedded software are in scope.

### Does the CRA apply to SaaS?

Not to software that only runs remotely and is accessed through a browser, on that basis alone. It does apply to a cloud back end that a manufacturer designed for its product and without which the product cannot perform one of its functions: that back end is the product's remote data processing.

### Does the CRA apply to mobile apps?

Yes. Software supplied to and executed on the user's device is a product with digital elements, whether sold on its own or as the companion app of a device. A companion app the device needs to work is part of the same product.

### Does the CRA apply to products already on the market?

The product requirements apply to units placed on the market from 11 December 2027, not to units placed before. The reporting of actively exploited vulnerabilities and severe incidents has applied since 11 September 2026 to all in-scope products, including those already on the market.

### Which products are excluded from the CRA?

Medical devices and in vitro diagnostic devices, vehicles under type-approval rules, certified civil aviation products, marine equipment, products developed exclusively for national security or defence or to process classified information, and spare parts identical to the components they replace.

### Does the CRA apply to components such as chips and modules?

Yes, when they are placed on the market separately: hardware and software components sold on their own are products with digital elements. A microcontroller with security functionality is an important class I product. Integrating it does not change the class of the product it goes into.

## Read next

- [Important or critical? Classifying products under the CRA](/blog/compliance/cra-product-classification),
  the next step once you are in scope.
- [Engineering for the CRA](/blog/security/cra-engineering), for the cloud back
  end and what the product must do.
- [The CRA field guide](/blog/security/cra-field-guide), for the reporting
  duty that already applies.

## References

Checked on 29 November 2026. The regulation and the Commission's guidance are primary sources.

- [_Regulation (EU) 2024/2847, Cyber Resilience Act_](https://eur-lex.europa.eu/eli/reg/2024/2847/oj),
  EUR-Lex. Articles 2, 3, 4, 14 and 71.
- European Commission,
  [_Commission guidance on the application of Regulation (EU) 2024/2847, C/2026/6013_](https://eur-lex.europa.eu/eli/C/2026/6013),
  published in the Official Journal on 17 November 2026. Points 17–39, 96–101 and 178–208.
- Springlex,
  [_CRA Article 2: scope_](https://www.springlex.eu/en/packages/cra/cra-regulation/article-2/),
  consolidated reading aid.
