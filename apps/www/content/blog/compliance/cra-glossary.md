---
title: 'Cyber Resilience Act glossary: the terms that decide your obligations'
seoTitle: 'CRA glossary: Cyber Resilience Act terms and definitions'
description: 'Plain definitions of the Cyber Resilience Act terms that decide your obligations: product with digital elements, support period, steward and more.'
date: 2026-11-29
kind: glossary
tags:
  - cyber resilience act
  - cra
  - glossary
  - definitions
  - product with digital elements
  - support period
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

This glossary gives a plain definition of each Cyber Resilience Act (CRA) term that changes what a manufacturer must do. Each definition paraphrases the regulation, Regulation (EU) 2024/2847, or the Commission's guidance C/2026/6013, and names where it comes from. Every term has its own link, so you can cite it directly.

_I am not a lawyer. For the binding wording, read the article cited under each term._

## Products and scope

### Product with digital elements

A software or hardware product, and its remote data processing solutions, including software or hardware components placed on the market separately. It is in scope of the CRA when its intended purpose or reasonably foreseeable use includes a direct or indirect, logical or physical data connection to a device or network.

Source: Article 3 and Article 2(1). See [Does the CRA apply to my product?](/blog/compliance/does-the-cra-apply)

### Remote data processing

Data processing at a distance, for which the software is designed and developed by the manufacturer or under its responsibility, and without which the product could not perform one of its functions. In practice, the cloud back end a connected product needs, even when it runs on a third-party cloud.

Source: Article 3; guidance points 178–208.

### Data connection

The capacity to exchange digital information: binary states deliberately encoded by a sender and decodable by a receiver. Electronics that only switch a signal on and off do not have one.

Source: Article 2(1); guidance points 26–28.

### Core functionality

What a product is fundamentally designed to do. It decides whether a product is important or critical; a product has one core functionality, and it may not be described in a misleading way to avoid a category.

Source: Article 7(1); guidance points 143–144.

### Spare part

A component supplied to replace one in an existing product. An identical spare part, manufactured to the same specifications as the component it replaces, is outside the CRA; one with different cybersecurity-relevant characteristics is a product in its own right.

Source: Article 2(6); guidance points 96–101.

### Substantial modification

A change to a product after it is placed on the market that affects its compliance with the essential cybersecurity requirements or changes its intended purpose. A security update is generally not one; new functionality that alters the risk the assessment considered can be.

Source: Article 3; guidance points 104–109.

### Intended purpose

The use the manufacturer intends, including the context and conditions of use it specifies in the instructions, promotional material and technical documentation.

Source: Article 3.

### Reasonably foreseeable use

Use that is not the intended purpose but that may result from reasonably foreseeable human behaviour or technical operations and interactions. The CRA's scope and risk assessment consider it alongside the intended purpose.

Source: Article 3.

## Market and roles

### Placing on the market

The first making available of a product on the EU market. The CRA's product requirements apply to each unit placed on the market from 11 December 2027.

Source: Article 3; Article 71.

### Making available on the market

Any supply of a product for distribution or use on the EU market in the course of a commercial activity, whether for payment or free of charge.

Source: Article 3.

### Manufacturer

A person who develops or manufactures a product with digital elements, or has it designed, developed or manufactured, and markets it under its own name or trademark, whether for payment, monetisation or free of charge. The manufacturer carries most CRA obligations.

Source: Article 3; Article 13.

### Importer

A person established in the EU who places on the market a product bearing the name or trademark of a person established outside the EU. Importers must check that the manufacturer has met its obligations before placing the product on the market.

Source: Article 3; Article 19.

### Distributor

A person in the supply chain, other than the manufacturer or importer, who makes a product available on the market without changing its properties. Distributors must act with due care and check the CE marking and documentation.

Source: Article 3; Article 20.

### Open-source software steward

A legal person, other than a manufacturer, that systematically supports on a sustained basis the development of specific free and open-source software intended for commercial activities, and ensures its viability. Stewards have a lighter regime: a cybersecurity policy, cooperation with authorities and some reporting, and they cannot be fined.

Source: Article 3; Article 24; Article 64(10). See [Open source under the CRA](/blog/security/open-source-cra)

### Commercial activity

The condition that brings free and open-source software into scope: charging for it, making access or updates conditional on payment, requiring personal data beyond what is needed, or using the software to monetise other products or services. Donations and paid support alone do not count.

Source: recitals of the CRA on free and open-source software; guidance section 3.

## Vulnerabilities and incidents

### Vulnerability

A weakness, susceptibility or flaw of a product that can be exploited by a cyber threat.

Source: Article 3.

### Exploitable vulnerability

A vulnerability that has the potential to be effectively used by an adversary under practical operational conditions. Annex I requires products to be placed on the market without known exploitable vulnerabilities.

Source: Article 3; Annex I, Part I, point 2(a).

### Actively exploited vulnerability

A vulnerability for which there is reliable evidence that a malicious actor has exploited it in a system without the owner's permission. Manufacturers must report it within 24 hours of becoming aware.

Source: Article 3; Article 14. See [the CRA field guide](/blog/security/cra-field-guide)

### Severe incident

An incident that negatively affects, or could affect, a product's ability to protect the availability, authenticity, integrity or confidentiality of sensitive or important data or functions, or that has led or could lead to malicious code being introduced or executed in the product or in the user's systems.

Source: Article 14(5).

### Aware

The moment the manufacturer's 24-hour reporting clock starts. According to the Commission's guidance, it follows an initial assessment that gives reasonable certainty that a reportable event has occurred.

Source: Article 14; guidance points 213–214.

### Single Reporting Platform

ENISA's platform through which manufacturers send CRA notifications of actively exploited vulnerabilities and severe incidents to the CSIRT designated as coordinator and to ENISA. It opened on 11 September 2026.

Source: Article 16.

### Coordinated vulnerability disclosure

A policy and process for receiving vulnerability reports from third parties and handling them with the reporter before public disclosure. The CRA requires manufacturers to have and enforce one, and to provide a contact address for reports.

Source: Annex I, Part II, points 5 and 6.

### Security update

A software update that fixes a vulnerability. Under the CRA, security updates must be free of charge, distributed securely and without delay, provided separately from feature updates where technically feasible, and each kept available for ten years or the rest of the support period if longer.

Source: Annex I, Parts I and II; Article 13(9).

### Software bill of materials (SBOM)

A formal record of the components, and their supply-chain relationships, in the software elements of a product. The CRA requires one in a commonly used, machine-readable format covering at least the top-level dependencies; it need not be made public.

Source: Article 3(39); Annex I, Part II, point 1. See [CRA SBOM requirements](/blog/security/cra-sbom-requirements)

## Obligations and conformity

### Support period

The period during which the manufacturer must handle the product's vulnerabilities effectively. It must be at least five years, unless the product is expected to be in use for less, and its end date must be stated to users at purchase.

Source: Article 13(8); Annex II.

### Essential cybersecurity requirements

The requirements in Annex I: thirteen security properties the product must have (Part I) and eight vulnerability-handling duties the manufacturer must perform (Part II).

Source: Article 6; Annex I.

### Important product

A product whose core functionality matches a category in Annex III. Class I (19 categories) can be self-assessed only by applying a harmonised standard, common specification or certification scheme in full; class II (4 categories) needs a notified body or a European certificate.

Source: Article 7; Annex III. See [Classifying products under the CRA](/blog/compliance/cra-product-classification)

### Critical product

A product whose core functionality matches one of the three categories in Annex IV, such as smartcards and secure elements. It will need European cybersecurity certification once the Commission requires it.

Source: Article 8; Annex IV.

### Conformity assessment

The procedure that shows a product meets the essential requirements: internal control (Module A, self-assessment), EU-type examination with conformity to type (Modules B and C), or full quality assurance (Module H).

Source: Article 32; Annex VIII.

### Notified body

A conformity assessment body designated by a Member State and notified to the Commission to carry out third-party CRA assessments. None was listed for the CRA in the NANDO database as of 25 November 2026.

Source: Articles 35–51.

### Harmonised standard

A European standard whose reference is published in the Official Journal; applying it in full gives a presumption of conformity with the requirements it covers. No CRA harmonised standard had been cited as of 17 November 2026.

Source: Article 27.

### Technical documentation

The file that shows how the product meets Annex I, with at least the content of Annex VII. It is drawn up before placing on the market, kept up to date during the support period, and kept for at least ten years.

Source: Article 31; Article 13(13); Annex VII. See [CRA technical documentation](/blog/security/cra-technical-documentation)

### EU declaration of conformity

The manufacturer's signed statement that the product meets the essential requirements, drawn up once conformity has been demonstrated. A copy is part of the technical documentation, and the product bears the CE marking.

Source: Article 28; Annex V.

## Frequently asked questions

### What is a product with digital elements under the CRA?

A software or hardware product, with its remote data processing solutions, including components placed on the market separately, whose intended or reasonably foreseeable use includes a data connection to a device or network. Connected devices, apps, firmware and installed software are typical examples.

### What is the difference between an exploitable and an actively exploited vulnerability?

An exploitable vulnerability could be used by an attacker in practice; products must ship without known ones. An actively exploited vulnerability is one with reliable evidence of actual malicious exploitation, and the manufacturer must report it within 24 hours of becoming aware.

### What is the support period under the CRA?

The time during which the manufacturer must handle vulnerabilities in the product, at least five years unless the product's expected use time is shorter. Its end date must be given to users when they buy the product.

## Read next

- [Does the CRA apply to my product?](/blog/compliance/does-the-cra-apply), the scope in five questions.
- [The map: EU product compliance 2026–2028](/blog/compliance/eu-product-compliance-map), every date on one page.
- [Engineering for the CRA](/blog/security/cra-engineering), Annex I as requirements.

## References

Checked on 29 November 2026. The regulation and the Commission's guidance are primary sources.

- [_Regulation (EU) 2024/2847, Cyber Resilience Act_](https://eur-lex.europa.eu/eli/reg/2024/2847/oj),
  EUR-Lex. Articles 2, 3, 6–8, 13, 14, 16, 19, 20, 24, 27, 28, 31, 32, 35–51, 64, 71; Annexes I–VIII.
- European Commission,
  [_Commission guidance on the application of Regulation (EU) 2024/2847, C/2026/6013_](https://eur-lex.europa.eu/eli/C/2026/6013),
  published in the Official Journal on 17 November 2026.
