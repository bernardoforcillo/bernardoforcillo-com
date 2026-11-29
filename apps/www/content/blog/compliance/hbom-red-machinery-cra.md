---
title: 'The hardware bill of materials: how the RED, the Machinery Regulation and the CRA meet in one product record'
seoTitle: 'HBOM, RED and the Machinery Regulation: one bill of materials'
description: 'No EU law asks for an HBOM by name, yet the RED, the Machinery Regulation and the CRA all need you to know your hardware. One record for all three.'
date: 2026-11-29
tags:
  - hbom
  - hardware bill of materials
  - radio equipment directive
  - red
  - machinery regulation
  - cyber resilience act
  - cra
  - sbom
  - connected products
about:
  - name: Radio Equipment Directive, Directive 2014/53/EU
    url: https://eur-lex.europa.eu/eli/dir/2014/53/oj
    type: Legislation
    identifier: 'Directive 2014/53/EU'
  - name: Machinery Regulation, Regulation (EU) 2023/1230
    url: https://eur-lex.europa.eu/eli/reg/2023/1230/oj
    type: Legislation
    identifier: 'Regulation (EU) 2023/1230'
  - name: Cyber Resilience Act, Regulation (EU) 2024/2847
    url: https://eur-lex.europa.eu/eli/reg/2024/2847/oj
    type: Legislation
    identifier: 'Regulation (EU) 2024/2847'
  - name: CISA, A Hardware Bill of Materials (HBOM) Framework for Supply Chain Risk Management
    url: https://www.cisa.gov/resources-tools/resources/hardware-bill-materials-hbom-framework-supply-chain-risk-management
    type: CreativeWork
---

**Key takeaways**

- **No EU law requires a hardware bill of materials (HBOM) by that name.** The
  CRA's SBOM covers the software elements of a product only, and the HBOM
  framework most people cite, CISA's of September 2023, is voluntary.
- But three laws already make you **know your hardware precisely**. The Radio
  Equipment Directive (RED) asks for photographs of the internal layout and the
  firmware versions that affect compliance. The Machinery Regulation, from **20
  January 2027**, asks you to protect safety-relevant hardware against
  corruption and to collect evidence of interventions in it. The CRA, from **11
  December 2027**, asks for due diligence on integrated components, which the
  Commission's guidance says covers **hardware** as well as software.
- The three laws look at the same parts for different reasons: radio
  performance, safety and cybersecurity. Keeping three separate lists means
  three versions of the truth. One record per hardware revision, linked to the
  SBOM of each firmware version, serves all three.
- The HBOM earns its keep at **change time**. A second-source chip, a new radio
  module or a cheaper sensor can trigger a RED re-test, a Machinery risk review
  and a CRA spare-part or substantial-modification question at once. Without a
  record that says which part matters to which law, nobody asks all three.
- It also matters for **incidents**. Since 11 September 2026, actively
  exploited vulnerabilities must be reported within 24 hours, and some of them
  sit in chips and their firmware. You need to know which products and
  revisions contain the affected part.

_A companion to [CRA SBOM requirements](/blog/security/cra-sbom-requirements).
Part of a series on EU product compliance for connected-product makers; for the
full calendar, start with [the map](/blog/compliance/eu-product-compliance-map)._

## Why a hardware list, if the law asks for software

The [SBOM article](/blog/security/cra-sbom-requirements) ends where the CRA's
definition ends: the SBOM is a record of components in the **software
elements** of a product. A hardware bill of materials is not what Annex I asks
for.

That is a narrower statement than it sounds. A connected product is a stack of
physical parts, each carrying software from a different supplier: a
microcontroller with a ROM bootloader, a cellular module with its own firmware
and update cycle, a Wi-Fi chipset with a binary blob, a secure element with an
applet, a sensor with a configuration register that changes its behaviour. The
software side of that stack is in the SBOM. The question of **which physical
part it runs on, who made it, which revision you fitted and what happens when
you swap it** is not, and three laws care about that question.

The goal of this article is practical: show where each law touches the hardware,
where they overlap, and how one record can serve all of them without turning
into a fourth compliance project.

## What each law asks about your hardware

None of the three uses the word HBOM. Each asks for something that only a
hardware record can answer.

### The Radio Equipment Directive

The RED's technical documentation, Annex V, starts with a general description
of the radio equipment that includes **photographs or illustrations showing
external features, marking and internal layout**, and the **versions of
software or firmware affecting compliance** with the essential requirements.
Article 21 adds that the technical documentation is drawn up before placing on
the market and **continuously updated**.

In practice, a notified body or an authority looking at a RED file wants to see
which radio module, which antenna and which firmware the tested sample had, and
to be able to tell whether the units on sale still match. That is a hardware
record with firmware versions attached.

Since 1 August 2025, the RED's cybersecurity delegated act, Regulation (EU)
2022/30, has applied to internet-connected radio equipment, usually through the
EN 18031 standards. EN 18031 works on assets and mechanisms, so its evaluations
also depend on knowing which hardware provides secure storage, which interfaces
exist and how updates reach each part. Delegated Regulation (EU) 2026/339
repeals that act from 11 December 2027, when the CRA takes over; the
[RED to CRA article](/blog/security/red-en-18031-to-cra) covers that hand-over.

### The Machinery Regulation

The Machinery Regulation, (EU) 2023/1230, applies from 20 January 2027 and is
the most explicit of the three about hardware. Annex III, section 1.1.9, on
protection against corruption, has five parts. The application guide endorsed
by the Machinery Expert Group on 5 November 2026 reads them as follows:

| Part of 1.1.9 | What it asks, per the guide |
| --- | --- |
| Connections | Connecting another device, directly or remotely, must not lead to a hazardous situation |
| **Hardware components** | Safety-relevant hardware that transmits signals or data, or gives access to safety software, must be protected against accidental or intentional corruption, and **evidence of intervention in that hardware** must be collectable |
| Software and data | Safety-relevant software and data must be identified as such and protected |
| Installed software | The machine must **identify the software it needs to operate safely** and provide that information at all times in an easily accessible form |
| Software evidence | Interventions in software or its configuration must leave evidence |

Section 1.2.1(f) then requires a **tracing log** of interventions and of the
versions of safety software uploaded after placing on the market, kept for
**five years** after each upload and used to demonstrate conformity on a
reasoned request from an authority.

The guide's examples of hardware in scope are remote controllers, safety
controllers, remote-maintenance devices for safety controllers and wireless
sensors, and it covers hardware without software too, such as remote controls
built from discrete electronics. Which components are in scope follows from the
security risk assessment. Evidence of intervention can be physical (seals,
security paint), data-based (intrusion detection) or monitoring (cameras).

Read as a requirement on records, 1.1.9 means: you must know which hardware
components are safety-relevant, which software runs on them, at which version,
and how interventions on each are detected. That is an HBOM with a
safety-relevance flag, linked to an SBOM. The
[Machinery Regulation article](/blog/compliance/machinery-regulation-cybersecurity)
covers the requirements themselves in more depth.

### The Cyber Resilience Act

The CRA asks for less on hardware than on software, but more than its SBOM
clause suggests.

- **Technical documentation.** Annex VII, point 1, includes, where the product
  is a hardware product, **photographs or illustrations showing external
  features, marking and internal layout**, the same wording as the RED.
- **Due diligence on components.** Article 13(5) requires due diligence when
  integrating third-party components. The Commission's guidance says this
  covers **third-party software or hardware components** (point 170): you
  determine what the product needs from each component, such as cryptographic
  functions, update mechanisms or secure communications, and verify it on a
  risk basis, using the component maker's specifications, security
  documentation or conformity documents, and testing where appropriate (point
  171). Integrated components are part of your risk assessment (point 172).
- **Hardware components are products too.** The CRA covers hardware components
  placed on the market separately. A microcontroller with security
  functionality, for example, is an important class I product in its own
  right. Integrating one does not change your product's class, as the
  [classification article](/blog/compliance/cra-product-classification)
  explains, but its maker will have CRA documentation you can ask for.
- **Spare parts and repairs.** The guidance treats a spare part as outside the
  CRA only if it is identical to the component it replaces, manufactured to the
  same specifications. Identity is judged by functional role and
  cybersecurity-relevant characteristics; different algorithms, protocols,
  cryptography or access control mean the part is not identical (points 96 to
  101). Replacing a worn part with a better-performing one is not by itself a
  substantial modification (points 93 to 95).

The spare-part test only works if you can say what the original part's
cybersecurity-relevant characteristics were. That, again, is a hardware record.

### The thread that ties them

Add the new Product Liability Directive, which applies to products placed on
the market after 8 December 2026: a court can order evidence to be disclosed,
and the technical files of all three laws become potential evidence of what you
shipped. The
[PLD article](/blog/compliance/product-liability-directive-software) explains
the mechanism. A product record that cannot say which hardware revision a unit
had is a weak position in that conversation.

## The same parts, three reasons

The useful way to see the overlap is per component. The same physical part
matters to different laws for different reasons.

| Component | RED | Machinery Regulation | CRA |
| --- | --- | --- | --- |
| Cellular or Wi-Fi module | Radio performance, tested sample, firmware affecting compliance; EN 18031 assets until Dec 2027 | If it carries safety-relevant signals or remote access to safety software | Third-party component: due diligence, its firmware in your SBOM, its vulnerabilities in your handling |
| Antenna | Radio performance | Rarely | Rarely |
| Main microcontroller or SoC | Hosts the radio stack or its control | Often runs safety functions | Security functions, boot chain, possible important-class component |
| Secure element or TPM | Secure storage under EN 18031 | Protecting safety software integrity | Key storage, update authenticity |
| Safety controller | No | **Core**: protected hardware, identified software, evidence of intervention | Product with digital elements, or a component of one |
| Wireless safety sensor | Radio equipment in its own right | **Core**: hardware transmitting safety signals | Component with digital elements |
| Debug and service ports (JTAG, UART, USB) | Interfaces to assess for network, privacy and fraud risks | Access to safety software; restrict and record | Limit attack surface (Annex I, Part I) |
| Tamper seals and enclosure switches | No | Evidence of intervention | Physical protection where the risk assessment needs it |

Three observations come out of a table like this.

**The overlap is in a handful of parts.** Most of a bill of materials (passives,
connectors, mechanical parts) matters to none of these laws for cybersecurity.
An HBOM for compliance does not need every resistor. It needs the parts that
process, store or transmit data, the parts that carry software, and the parts
that protect either.

**Each law cares about a different attribute.** The RED cares whether the part
changes radio behaviour; the Machinery Regulation whether it is
safety-relevant; the CRA whether it changes the cybersecurity risk. One record
with three flags is easier than three records.

**Software is the link.** Almost every interesting hardware component carries
firmware. The HBOM says which part and which revision; the SBOM says which
firmware and which components inside it. Each needs a pointer to the other.

## What an HBOM is, and what it is not

The reference most people use is CISA's **Hardware Bill of Materials Framework
for Supply Chain Risk Management**, published in September 2023 by the ICT
Supply Chain Risk Management Task Force. It is explicitly voluntary and
flexible. It has three parts: use-case categories, a taxonomy of data fields
and a hierarchical format with mapping guidance for CycloneDX and SPDX.

Its use cases fall into three groups, which map neatly onto the EU laws:

- **Compliance**: meeting government, industry, customer and internal
  requirements.
- **Security**: exposure to known vulnerabilities or to untrusted entities and
  geographies.
- **Availability**: the effect of world events and supply concentration.

Its component fields include supplier and manufacturer, their part numbers, a
description, component and part type, an intrinsic identifier (hash), version
and datasheet, production details such as lead times and date codes, and the
manufacturing location with ISO country codes. For semiconductors it adds the
assembly-and-test supplier and location and the technology node. Firmware is
covered only at the level of the version shipped and the firmware provider;
the framework says SBOM information is out of scope.

**CycloneDX** supports HBOMs directly: `device` is a component type, a device
taxonomy describes hardware attributes, and the schema recommends modelling a
device with firmware as two components, one for the hardware and one of type
`firmware` for the software on it. That is exactly the link this article
argues for.

What an HBOM is **not**: it is not your ERP's engineering bill of materials
(eBOM) with every capacitor, and it is not a manufacturing bill of materials
with quantities and routing. It is a filtered, structured view of the parts
that matter for security and compliance, exported per hardware revision.

## One product record, two linked lists

The model I would use has three layers.

1. **The product and its hardware revision**: model, hardware revision, the
   variants on sale, and the dates each was placed on the market.
2. **The HBOM of that revision**: every component that processes, stores or
   transmits data, carries software or protects either, with manufacturer,
   part number, revision, approved alternates, and three flags (RED-relevant,
   safety-relevant, CRA-relevant).
3. **The SBOM of each firmware version** that can run on that revision, with a
   pointer from each `firmware` component back to the `device` it runs on.

The relationship that matters is many-to-many: one hardware revision runs many
firmware versions over its life, and one firmware image often runs on several
hardware revisions. Store the pairs you actually shipped, because that is what
an incident or an authority will ask about.

Here is a shortened CycloneDX 1.6 fragment for one hardware revision of a
gateway. The `example:` properties are your own namespace for the compliance
flags; CycloneDX allows custom properties, and its device taxonomy can carry
standard hardware attributes alongside them.

```json
{
  "bomFormat": "CycloneDX",
  "specVersion": "1.6",
  "serialNumber": "urn:uuid:9d3c1f62-7a41-4b8e-9f0e-2c6b5d7e8a10",
  "version": 1,
  "metadata": {
    "timestamp": "2026-11-28T09:30:00Z",
    "component": {
      "bom-ref": "gw-revC",
      "type": "device",
      "name": "sensor-gateway",
      "version": "rev-C"
    }
  },
  "components": [
    {
      "bom-ref": "lte-module",
      "type": "device",
      "manufacturer": { "name": "Example Modules" },
      "name": "LTE-M module EM200",
      "version": "hw 1.3",
      "properties": [
        { "name": "example:compliance:red-relevant", "value": "true" },
        { "name": "example:compliance:safety-relevant", "value": "false" },
        { "name": "example:compliance:cra-relevant", "value": "true" },
        { "name": "example:alternates", "value": "EM210 hw 1.0 (approved 2026-09)" }
      ]
    },
    {
      "bom-ref": "lte-module-fw",
      "type": "firmware",
      "supplier": { "name": "Example Modules" },
      "name": "EM200 modem firmware",
      "version": "02.14.003",
      "hashes": [{ "alg": "SHA-512", "content": "5c0e…77ab" }]
    },
    {
      "bom-ref": "safety-mcu",
      "type": "device",
      "manufacturer": { "name": "Example Silicon" },
      "name": "Safety MCU SX40",
      "version": "stepping B1",
      "properties": [
        { "name": "example:compliance:red-relevant", "value": "false" },
        { "name": "example:compliance:safety-relevant", "value": "true" },
        { "name": "example:compliance:cra-relevant", "value": "true" },
        { "name": "example:evidence-of-intervention", "value": "signed firmware, debug port fused, enclosure switch logged" }
      ]
    }
  ],
  "dependencies": [
    { "ref": "gw-revC", "dependsOn": ["lte-module", "safety-mcu"] },
    { "ref": "lte-module", "dependsOn": ["lte-module-fw"] },
    { "ref": "lte-module-fw", "dependsOn": [] },
    { "ref": "safety-mcu", "dependsOn": [] }
  ]
}
```

The safety MCU's own firmware would appear in the product's SBOM, with a
dependency back to `safety-mcu`. The module's firmware sits in the HBOM because
the module vendor controls it; it should also appear in your SBOM, with its
contents marked unknown if the vendor gives you nothing more.

## Where the HBOM pays for itself: changes

Supply problems change hardware more often than engineers would like. A
second-source chip, a new revision of a radio module or a cheaper sensor is an
ordinary procurement decision that can touch all three laws at once. This is
the review I would attach to every hardware change request:

| Question | Law | If yes |
| --- | --- | --- |
| Does the change affect a radio part, the antenna, or the firmware that affects radio compliance? | RED | Assess whether the RED test evidence still covers the product, and update the technical documentation |
| Is the part flagged safety-relevant, or does it carry safety signals or give access to safety software? | Machinery Regulation | Update the risk assessment for 1.1.9 and 1.2.1, check that protection and evidence of intervention still work, and record the safety software it runs |
| Does the new part differ in algorithms, protocols, cryptography, access control or update mechanism? | CRA | It is not an identical spare part; reassess the risk and whether the change is a substantial modification |
| Does it bring new firmware or a new supplier? | CRA | Due diligence on the component, new entries in the SBOM, supplier contact for vulnerabilities |
| Is it a different revision of the same part? | All | Record it in the HBOM, so incidents can be traced to the units that contain it |

The table is deliberately conservative. Whether a given change actually
requires new tests or a new conformity assessment depends on the change and on
each law's own rules; what the HBOM guarantees is that the question gets asked
by someone who can see all three answers. In my experience, the expensive
failures are not wrong answers but questions nobody asked because the change
looked like a purchasing matter.

## Where it pays for itself again: incidents

Vulnerabilities are not only in software. Side-channel flaws in processors,
bugs in a chip's ROM bootloader, weaknesses in a modem's firmware: when one of
these is actively exploited, the CRA's 24-hour reporting clock runs from the
moment you become aware, and it has applied since 11 September 2026 to products
already on the market. The [CRA field guide](/blog/security/cra-field-guide)
covers the clock.

The first question in such an incident is which of your products, revisions
and fielded units contain the affected part, at which stepping or firmware
version. An SBOM answers it for software libraries. For silicon and module
firmware, only a hardware record per revision, with dates of placing on the
market, can.

## What to share, and with whom

An HBOM exposes more commercially sensitive information than an SBOM: your
suppliers, your costs indirectly, your second sources and, with CISA's location
fields, where your parts come from. None of the three laws requires you to
publish it.

- **Authorities and notified bodies** see what each technical file needs: the
  RED and CRA internal-layout photographs and firmware versions, the Machinery
  Regulation's identification of safety hardware and software and its tracing
  log.
- **Business customers** may ask for parts of it under their own supply-chain
  duties, especially under NIS2. Share a filtered view: the security-relevant
  components and their firmware, not your purchasing data.
- **Your suppliers** owe you the inverse: their part's security documentation,
  firmware versions and SBOM, and notice of vulnerabilities. Under the CRA,
  that is what your due diligence will rely on.

## The dates that matter

| Date | What applies |
| --- | --- |
| 1 August 2025 | RED cybersecurity delegated act (EN 18031) for internet-connected radio equipment |
| 11 September 2026 | CRA reporting of actively exploited vulnerabilities, including in hardware and firmware |
| 9 December 2026 | New Product Liability Directive, for products placed on the market after 8 December 2026 |
| 20 January 2027 | Machinery Regulation, including 1.1.9 and the five-year tracing log |
| 11 December 2027 | CRA in full; RED cybersecurity delegated act repealed |
| 11 June 2028 | RED and Machinery cybersecurity certificates stop counting under the CRA |

A connected machine with a radio module placed on the market in 2028 will have
been through all of these. The record that describes its hardware should not
have to be rebuilt for each.

## What I would do this quarter

1. **Pick the products and revisions** you will place on the market after 20
   January 2027 and 11 December 2027.
2. **Export a filtered HBOM** from your PLM or ERP for each: parts that
   process, store or transmit data, carry software, or protect either.
3. **Add three flags** to each part: RED-relevant, safety-relevant,
   CRA-relevant, with a one-line reason.
4. **Link each firmware-carrying part to its SBOM entry**, and record which
   firmware versions shipped on which hardware revision.
5. **Record approved alternates** and run every hardware change through the
   three-law review above.
6. **Ask your module and chip suppliers** for firmware versions, SBOMs, CRA
   documentation and a vulnerability contact.
7. **Store it with the technical files**, per revision, for as long as the
   longest retention duty: ten years under the RED and CRA files, and the
   Machinery Regulation's five-year log on top.

## Why I am writing this

I write these articles as research: to understand the sector and how companies
actually run compliance day to day. They are also groundwork for a product I
will probably build, to streamline how companies handle their compliance
processes. If that interests you, **[write to me](mailto:me@bernardoforcillo.com?subject=HBOM%20and%20compliance)** at
[me@bernardoforcillo.com](mailto:me@bernardoforcillo.com?subject=HBOM%20and%20compliance).

_Disclosure: I work on connected products at Ganiga. Nothing is for sale yet._

## Frequently asked questions

### Does EU law require a hardware bill of materials?

Not by that name. The CRA requires a software bill of materials only, and the
RED and the Machinery Regulation do not mention bills of materials. But all
three require information that only a hardware record provides: the RED and
CRA ask for photographs of the internal layout, the RED for firmware versions
affecting compliance, the Machinery Regulation for protection of and evidence
of intervention in safety-relevant hardware, and the CRA for due diligence on
hardware components.

### Does the CRA SBOM have to include hardware?

No. The CRA defines the SBOM as a record of components in the software
elements of a product. Firmware that runs on hardware components, such as a
radio module's firmware, does belong in it. Hardware components themselves are
covered by the CRA's due-diligence duty, which the Commission's guidance says
applies to third-party software and hardware components.

### What does the Machinery Regulation require about hardware components?

Annex III, section 1.1.9 requires safety-relevant hardware that transmits
signals or data, or gives access to safety software, to be protected against
accidental or intentional corruption, and evidence of intervention in that
hardware to be collected where relevant. The machine must also identify the
software it needs to operate safely. It applies from 20 January 2027.

### What does the RED require about hardware in the technical documentation?

Annex V asks for a general description including photographs or illustrations
of external features, marking and internal layout, and the versions of software
or firmware affecting compliance. Article 21 requires the technical
documentation to be continuously updated, so hardware changes have to be
reflected in it.

### Is replacing a chip with a different one a substantial modification under the CRA?

Not automatically. According to the Commission's guidance, a repair or
replacement is assessed case by case for its effect on the essential
requirements and the risk assessment. A replacement part counts as an
identical spare part only if it has the same functional role and
cybersecurity-relevant characteristics; different cryptography, protocols or
access control mean it is not identical.

### Which format should an HBOM use?

CycloneDX supports hardware directly, with a `device` component type and a
device taxonomy, and recommends modelling firmware as a separate component
linked to its hardware. CISA's 2023 HBOM framework defines data fields and maps
them to CycloneDX and SPDX. If your SBOMs are CycloneDX, using it for the HBOM
keeps the hardware and software records linkable.

## Read next

- [CRA SBOM requirements](/blog/security/cra-sbom-requirements), the software
  side of the same record.
- [Cybersecurity in the Machinery Regulation](/blog/compliance/machinery-regulation-cybersecurity),
  for 1.1.9, 1.2.1 and the CRA overlap.
- [From RED and EN 18031 to the CRA](/blog/security/red-en-18031-to-cra), for
  what radio products carry over.
- [One product, many laws: one evidence base](/blog/compliance/one-evidence-base),
  for running several technical files as one.

## References

Checked on 29 November 2026. EUR-Lex texts and the Commission's guidance are
primary sources; CISA and CycloneDX documents are technical references; the
Machinery application guide is endorsed guidance.

- [_Directive 2014/53/EU, Radio Equipment Directive_](https://eur-lex.europa.eu/eli/dir/2014/53/oj),
  EUR-Lex. Article 21; Annex V.
- [_Regulation (EU) 2023/1230, Machinery Regulation_](https://eur-lex.europa.eu/eli/reg/2023/1230/oj),
  EUR-Lex. Annex III, sections 1.1.9 and 1.2.1.
- [_Guide to application of the Machinery Regulation, Annex III 1.1.9 and 1.2.1(a) and (f): protection against corruption_](https://dguv.de/medien/ifa/en/fac/industrial-security/protection_against_corruption_119_121.pdf),
  final version of 18 October 2026, endorsed on 5 November 2026; via DGUV.
- [_Regulation (EU) 2024/2847, Cyber Resilience Act_](https://eur-lex.europa.eu/eli/reg/2024/2847/oj),
  EUR-Lex. Article 3(39); Article 13(5); Article 14; Annex I; Annex VII.
- European Commission,
  [_Commission guidance on the application of Regulation (EU) 2024/2847, C/2026/6013_](https://eur-lex.europa.eu/eli/C/2026/6013),
  published in the Official Journal on 17 November 2026. Points 25, 93–101
  and 170–173.
- [_Commission Delegated Regulation (EU) 2026/339_](https://eur-lex.europa.eu/eli/reg_del/2026/339/oj/eng),
  EUR-Lex. Repeal of the RED cybersecurity delegated act.
- CISA,
  [_A Hardware Bill of Materials (HBOM) Framework for Supply Chain Risk Management_](https://www.cisa.gov/resources-tools/resources/hardware-bill-materials-hbom-framework-supply-chain-risk-management),
  September 2023.
- OWASP CycloneDX,
  [_Hardware components_](https://cyclonedx.org/use-cases/hardware-components)
  and the [HBOM examples](https://github.com/CycloneDX/bom-examples/blob/master/HBOM).
