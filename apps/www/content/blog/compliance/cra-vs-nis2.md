---
title: 'CRA vs NIS2: products and organisations, two laws that meet in the supply chain'
seoTitle: 'CRA vs NIS2: differences, overlap and who reports what'
description: 'CRA vs NIS2 side by side: the CRA regulates products, NIS2 regulates organisations. Scope, duties, reporting clocks, fines, and where a manufacturer meets both.'
date: 2026-11-29
tags:
  - cyber resilience act
  - cra
  - nis2
  - supply chain security
  - incident reporting
  - comparison
about:
  - name: Cyber Resilience Act, Regulation (EU) 2024/2847
    url: https://eur-lex.europa.eu/eli/reg/2024/2847/oj
    type: Legislation
    identifier: 'Regulation (EU) 2024/2847'
  - name: NIS2 Directive, Directive (EU) 2022/2555
    url: https://eur-lex.europa.eu/eli/dir/2022/2555/oj
    type: Legislation
    identifier: 'Directive (EU) 2022/2555'
mentions:
  - name: Commission Implementing Regulation (EU) 2024/2690
    url: https://eur-lex.europa.eu/eli/reg_impl/2024/2690/oj
    type: Legislation
    identifier: 'Commission Implementing Regulation (EU) 2024/2690'
---

**Short answer:** the Cyber Resilience Act (CRA) regulates **products**: anyone who places hardware or software with a data connection on the EU market must make it secure and handle its vulnerabilities. NIS2 regulates **organisations**: essential and important entities in listed sectors must manage cybersecurity risk in their own operations and report significant incidents. They meet in the supply chain, where a NIS2 entity's supplier is often a CRA manufacturer, and in companies that are both.

**Key takeaways**

- **Different object.** CRA: the product, through its whole support period. NIS2: the entity, its networks and information systems.
- **Different legal form.** The CRA is a regulation, the same text everywhere. NIS2 is a directive, transposed by each Member State, so details and authorities vary by country.
- **Both can apply to the same company.** A medium-sized or larger manufacturer of electronics, electrical equipment, machinery or vehicles is a NIS2 entity for its own operations, and a CRA manufacturer for the products it sells.
- **Two reporting duties, two triggers.** CRA: actively exploited vulnerabilities and severe incidents affecting the security of your **product**. NIS2: significant incidents affecting the **services you provide**. One event can trigger both.
- **The CRA answers NIS2 questions.** What NIS2 customers ask suppliers (support period, disclosure policy, SBOM, update policy) is largely what the CRA requires manufacturers to have.

## Side by side

| | Cyber Resilience Act | NIS2 |
| --- | --- | --- |
| Legal act | Regulation (EU) 2024/2847, directly applicable | Directive (EU) 2022/2555, transposed nationally |
| Regulates | Products with digital elements and their remote data processing | Essential and important entities in the sectors of Annexes I and II |
| Who has duties | Manufacturers, importers, distributors; open-source stewards (lighter regime) | The entity's management bodies and the entity itself |
| Size threshold | None: applies to every manufacturer, micro included | Generally medium-sized and above, with exceptions by sector |
| Core duty | Essential cybersecurity requirements (Annex I, Part I) and vulnerability handling (Part II) for the support period | Cybersecurity risk-management measures for own networks and systems (Article 21) |
| Supply chain | Due diligence on integrated components (Article 13(5)) | Supply-chain security, including suppliers' products and secure development (Article 21(2)(d) and 21(3)) |
| What is reported | Actively exploited vulnerabilities and severe incidents affecting the product's security (Article 14) | Significant incidents affecting the entity's services (Article 23) |
| Reporting clock | Early warning 24 h; notification 72 h; final report 14 days after a fix (vulnerability) or one month (incident) | Early warning 24 h; notification 72 h; final report one month |
| Where to report | ENISA's Single Reporting Platform, to the coordinating CSIRT | The national CSIRT or competent authority (in Italy, CSIRT Italia at ACN) |
| Conformity | CE marking; self-assessment or notified body depending on the product class | No product conformity; supervision by national authorities, audits for essential entities |
| Maximum fines | Up to €15 million or 2.5% of worldwide turnover for the essential requirements | At least €10 million or 2% (essential entities); at least €7 million or 1.4% (important entities), as maximums Member States must provide |
| Applies from | Reporting since 11 September 2026; everything else from 11 December 2027 | National laws, transposition deadline was 17 October 2024; dates vary by country |

## Where they meet

### In the supply chain

NIS2 entities must address supply-chain security, including the cybersecurity practices of their direct suppliers, the quality of their products and their secure development procedures. That obligation travels down to suppliers as questionnaires and contract clauses. The [NIS2 supplier article](/blog/compliance/nis2-supplier-requirements) lists what typically arrives.

Most of those questions have a CRA answer:

| What a NIS2 customer asks | The CRA artefact that answers it |
| --- | --- |
| How long will you provide security updates? | Support period, stated in the user information (Article 13(8), Annex II) |
| How do we report a vulnerability to you? | Coordinated vulnerability disclosure policy and contact (Annex I, Part II) |
| What third-party components are inside? | SBOM, shared under your terms ([SBOM article](/blog/security/cra-sbom-requirements)) |
| How are updates delivered and protected? | Secure update mechanism (Annex I, Parts I and II) |
| Is the product compliant with EU cybersecurity law? | EU declaration of conformity and CE marking |
| Will you tell us about exploited vulnerabilities? | Duty to inform affected users (Article 14(8)) |

### In the same company

A manufacturer that is at least medium-sized in the manufacturing sectors NIS2 lists (computer, electronic and optical products, electrical equipment, machinery, motor vehicles, other transport equipment) is an important entity under NIS2. It then has two hats: NIS2 for its own IT and OT, including the factory and the update infrastructure; CRA for each product it sells.

The overlap is largest in two places. The **infrastructure that builds and signs firmware and distributes updates** is part of the entity's systems under NIS2 and part of the product's security under the CRA. And the **incident and vulnerability process**: one team, two reporting duties, different triggers.

### In one incident

An actively exploited vulnerability in your product, running at a NIS2 customer, can produce two reports within 24 hours:

1. **You**, as manufacturer, report under CRA Article 14 through ENISA's Single Reporting Platform, and inform affected users.
2. **Your customer**, if the incident is significant for its services, reports under NIS2 Article 23 to its national CSIRT.

If your own update server is compromised, you may also report under NIS2 as an entity, and under the CRA if it affects the security of your products. Contract clauses should align your notification time to customers with their 24-hour clock.

## What to do if both apply

1. **Map your hats:** for each legal entity, are you a NIS2 entity, a CRA manufacturer, or both?
2. **Run one incident process with two decision points:** is this a significant incident for our services (NIS2)? Is this an actively exploited vulnerability or severe incident affecting a product (CRA)?
3. **Treat build and update infrastructure as critical** under both laws: access control, signing keys, logging.
4. **Build the supplier trust pack once** from CRA artefacts, and reuse it for every NIS2 questionnaire.
5. **Check national details:** NIS2 obligations, registration and authorities differ by Member State.

## Why I am writing this

I write these articles as research: to understand the sector and how companies
actually run compliance day to day. They are also groundwork for a product I
will probably build, to streamline how companies handle their compliance
processes. If that interests you, **[write to me](mailto:me@bernardoforcillo.com?subject=CRA%20and%20NIS2)** at
[me@bernardoforcillo.com](mailto:me@bernardoforcillo.com?subject=CRA%20and%20NIS2).

_Disclosure: I work on connected products at Ganiga. Nothing is for sale yet. I am not a lawyer._

## Frequently asked questions

### What is the difference between the CRA and NIS2?

The CRA regulates products with digital elements placed on the EU market and sets security and vulnerability-handling requirements for their manufacturers. NIS2 regulates essential and important entities in listed sectors and requires them to manage cybersecurity risk in their own networks and systems and to report significant incidents.

### Can a company be subject to both the CRA and NIS2?

Yes. A medium-sized or larger manufacturer of electronics, electrical equipment, machinery or vehicles is an important entity under NIS2 for its own operations, and a manufacturer under the CRA for the products it places on the market. Each law then applies to a different object.

### Do CRA and NIS2 reporting overlap?

They can be triggered by the same event but are separate duties. Under the CRA, a manufacturer reports actively exploited vulnerabilities and severe incidents affecting its product through ENISA's platform. Under NIS2, an entity reports significant incidents affecting its services to its national CSIRT. Both start with a 24-hour early warning.

### Does CRA compliance satisfy NIS2 supply-chain requirements?

Not by itself, because NIS2 duties belong to the customer. But CRA artefacts such as the support period, disclosure policy, SBOM, update policy and declaration of conformity answer most of what NIS2 entities ask their product suppliers.

### Is NIS2 a regulation like the CRA?

No. NIS2 is a directive that each Member State transposes into national law, so authorities, registration rules and some deadlines differ by country. The CRA is a regulation and applies directly with the same text across the EU.

## Read next

- [NIS2 for suppliers](/blog/compliance/nis2-supplier-requirements), for the
  questionnaires and contract clauses in detail.
- [Does the CRA apply to my product?](/blog/compliance/does-the-cra-apply),
  to check the product side first.
- [The CRA field guide](/blog/security/cra-field-guide), for the 24-hour
  reporting clock.
- [The map: EU product compliance 2026–2028](/blog/compliance/eu-product-compliance-map),
  every law on one page.

## References

Checked on 29 November 2026. The legal texts are primary sources.

- [_Regulation (EU) 2024/2847, Cyber Resilience Act_](https://eur-lex.europa.eu/eli/reg/2024/2847/oj),
  EUR-Lex. Articles 13, 14, 64 and 71; Annexes I and II.
- [_Directive (EU) 2022/2555, NIS2_](https://eur-lex.europa.eu/eli/dir/2022/2555/oj),
  EUR-Lex. Articles 2, 3, 21, 23 and 34; Annexes I and II.
- [_Commission Implementing Regulation (EU) 2024/2690_](https://eur-lex.europa.eu/eli/reg_impl/2024/2690/oj),
  EUR-Lex. NIS2 technical and methodological requirements for digital-infrastructure entities.
