---
title: 'The SBOM under the Cyber Resilience Act: what the law requires, what it does not, and how to build one that holds up'
seoTitle: 'CRA SBOM requirements: what the law asks and how to meet it'
description: 'CRA SBOM requirements: what Annex I asks, who sees it, how BSI TR-03183-2, CISA 2026 and EN 40000-1-3 go further, and how to build an SBOM that holds up.'
date: 2026-11-29
updated: 2026-12-16
tags:
  - sbom
  - cyber resilience act
  - cra
  - bsi tr-03183
  - cyclonedx
  - spdx
  - vex
  - en 18031
  - software supply chain
  - connected products
about:
  - name: Cyber Resilience Act, Regulation (EU) 2024/2847
    url: https://eur-lex.europa.eu/eli/reg/2024/2847/oj
    type: Legislation
    identifier: 'Regulation (EU) 2024/2847'
  - name: BSI TR-03183, Cyber Resilience Requirements for Manufacturers and Products
    url: https://www.bsi.bund.de/dok/TR-03183-en
    type: CreativeWork
    identifier: 'BSI TR-03183'
  - name: ENISA Technical Advisory for Software Bill of Materials
    url: https://www.enisa.europa.eu/publications/enisa-technical-advisory-for-software-bill-of-materials
    type: CreativeWork
---

**Key takeaways**

- Yes, the Cyber Resilience Act (CRA) requires an SBOM. Annex I, Part II,
  point 1 asks every manufacturer to identify and document the components and
  vulnerabilities in its product, **including by drawing up a software bill of
  materials** in a commonly used, machine-readable format covering **at least
  the top-level dependencies**. It applies to products placed on the market
  from **11 December 2027**.
- The SBOM belongs in the **technical documentation** (Annex VII). It does
  **not** have to be made public (recital 77). A market surveillance authority
  can ask for it with a reasoned request, and ADCO can collect SBOMs for
  Union-wide dependency assessments (Article 13(25)).
- The law sets a floor, not a format. No implementing act under Article 13(24)
  had been adopted when I checked on 29 November 2026, and no CRA harmonised
  standard is cited yet. The working references go much further: **BSI
  TR-03183-2** (CycloneDX 1.6+ or SPDX 3.0.1+, SHA-512 hashes, recursive
  dependencies, licences), the **2026 CISA Minimum Elements**, co-signed by BSI,
  ANSSI and ACN, and **FprEN 40000-1-3**, which went to formal vote on 19
  November 2026.
- **EN 18031 does not require an SBOM.** RED evidence covers product
  properties, not vulnerability handling, so radio makers have to build this
  part from scratch.
- Even before December 2027, the SBOM is what makes the **24-hour reporting**
  duty workable. That duty has applied since 11 September 2026, to products
  already on the market too. You cannot tell whether an actively exploited
  vulnerability affects your fleet without knowing what each version contains.
- Treat the SBOM as an evidence artefact, not a file. Generate one per version
  from the build, check it against the shipped image, declare what you do not
  know, keep vulnerability status in VEX outside it, sign it, and keep it for at
  least ten years.

_Part of a series on EU product compliance for connected-product makers. For
the full calendar and who owns what, start with
[the map](/blog/compliance/eu-product-compliance-map)._

## One line in the regulation, most of the work

The CRA mentions the software bill of materials in only a handful of places,
and the core obligation is a single clause in Annex I. It is easy to read that
as a small item: export a dependency list, attach it to the technical file,
move on.

That reading misses what the SBOM is for. Almost every other
vulnerability-handling duty in Part II of Annex I depends on it: fixing
vulnerabilities without delay, testing regularly, sharing information about
fixed vulnerabilities, and above all knowing, within hours, whether a newly
published or actively exploited vulnerability is in a product you sell. Recital
77 says as much: the SBOM is there so that manufacturers, buyers and operators
can understand the supply chain and track known and newly emerging
vulnerabilities.

Search data tells the same story. The questions people ask are not "what is an
SBOM" but "does the CRA require an SBOM", "what are the CRA SBOM requirements",
"is the BSI TR-03183 the format", and "does my EN 18031 work cover it". This
article answers those, from the legal text outward, and then describes the
SBOM I would want to hand an authority.

If you want the wider engineering picture, with Annex I as a requirements
table, the update architecture and the technical file as a build output, the
[CRA engineering guide](/blog/security/cra-engineering) is the companion piece.
This article goes deeper on the SBOM alone.

## What the CRA actually says

Six provisions matter. Read together, they say what the SBOM is, what it must
cover, where it lives and who sees it.

| Provision                     | What it says                                                                                                                                                                                       |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Article 3(39)                 | Defines the SBOM as a formal record containing details and supply-chain relationships of components included in the **software elements** of a product                                            |
| Annex I, Part II, point 1     | Identify and document vulnerabilities and components, including by drawing up an SBOM in a **commonly used and machine-readable format** covering **at the very least the top-level dependencies** |
| Annex VII, points 2(b) and 8  | The technical documentation describes the vulnerability-handling processes, **including the SBOM**; point 8 adds the SBOM, where applicable, **further to a reasoned request** from a market surveillance authority |
| Annex II, point 9             | **If** the manufacturer decides to make the SBOM available to users, the user information must say where to find it                                                                                |
| Recital 77                    | Manufacturers **should not be obliged to make the SBOM public**                                                                                                                                     |
| Article 13(24)                | The Commission **may** specify the format and elements of the SBOM by implementing act, taking into account European or international standards                                                   |
| Article 13(25), recital 22    | ADCO may run a **Union-wide dependency assessment** for specific product categories; authorities may then request those manufacturers' SBOMs and pass aggregated data on                           |
| Article 13(13)                | Technical documentation is kept for **at least ten years** after placing on the market, or for the support period if longer                                                                        |

A few things follow directly from the text.

**It is a vulnerability-handling obligation, not a design one.** The SBOM sits
in Part II of Annex I, next to coordinated disclosure, regular testing and free
security updates. That is why product-property standards such as EN 18031 do
not cover it (more on that below).

**It covers software, not hardware.** The definition speaks of components in
the software elements of a product. A hardware bill of materials is not what
the CRA asks for. Software that comes with hardware is in, though: the firmware
of a cellular module, a Wi-Fi chipset's binary blob, a secure element's applet.
The hardware side, and how the RED and the Machinery Regulation look at it, is
covered in the [companion article on the HBOM](/blog/compliance/hbom-red-machinery-cra).

**It is per product, and in practice per version.** The text says "products",
not product lines. Since the purpose is to know what is in what you shipped,
and the technical documentation must list the software versions relevant to
compliance (Annex VII, point 1), one SBOM per released version is the only
reading that works. BSI TR-03183-2 says so explicitly.

**The two mentions in Annex VII are not a contradiction.** Point 2(b) puts the
SBOM in the description of your vulnerability-handling process, and point 8
mentions it again as something supplied on a reasoned request. My reading:
keep it in the technical file always, and expect to hand it over when an
authority asks and can say why. Do not read point 8 as "you only need one if
someone asks".

## Five phrases worth reading slowly

**"Identify and document vulnerabilities and components."** The SBOM is named
as one way of doing this ("including by"), not the whole of it. An authority
will want to see the components and what you did about their vulnerabilities.
An SBOM without a triage record answers half the question.

**"Commonly used."** No format is named. In practice that means CycloneDX or
SPDX, the two formats that ENISA's 2026 survey found in use at 44% and 29% of
organisations. A spreadsheet export or a proprietary tool's internal format is
a hard case to argue.

**"Machine-readable."** A PDF listing components does not qualify. The point
is that tools can match the SBOM against vulnerability data automatically, for
every version still in support, every day.

**"At the very least the top-level dependencies."** This is the floor, and it is
lower than any of the technical references. "Top-level" is not defined. For an
application it usually means the direct dependencies in your manifests. For
firmware it is less clear: is the Linux kernel a top-level dependency of your
image, and are the kernel's own components? Every reference discussed below
asks you to go further, and so does common sense. In my experience,
exploitability is usually decided in transitive dependencies: the TLS library
three levels down, or the compression library inside the bootloader.

**"Of the products."** The obligation is the manufacturer's, for the whole
product. If your product includes a cloud back end that counts as remote data
processing (the Commission's guidance treats a back end you designed, without
which the product cannot perform a function, as part of the product), my
reading is that its components fall within the same duty. The guidance does
not say this about the SBOM in so many words, so treat it as a conservative
assumption rather than settled law.

## Who sees your SBOM

This is the question I hear most from companies that worry about exposing
their architecture.

| Who                              | Do they get it?                                       | Basis                              |
| -------------------------------- | ----------------------------------------------------- | ---------------------------------- |
| The public                       | No obligation                                         | Recital 77                         |
| Users and customers              | Your choice; if you offer it, say where it is         | Annex II, point 9                  |
| Market surveillance authorities  | Yes, on a reasoned request                            | Annex VII, point 8                 |
| ADCO dependency assessments      | Yes, if your product category is selected             | Article 13(25), recital 22         |
| Notified bodies                  | When they assess your technical documentation         | Annex VII, conformity modules      |
| Business customers under NIS2    | Not under the CRA, but increasingly by contract       | Their own supply-chain duties      |

The last row is where the pressure will come from first. Customers that fall
under NIS2 have to manage supply-chain risk, and an SBOM per delivered version
is the obvious thing to ask suppliers for. ENISA's survey found that only 10%
of organisations already have mandatory SBOM clauses in supplier contracts, but
55% are working towards them. If you sell to utilities, hospitals, transport or
manufacturing, expect the request in tenders before an authority ever asks.
The [NIS2 supplier article](/blog/compliance/nis2-supplier-requirements)
covers that side.

The practical consequence: produce one complete SBOM per version for yourself
and the authorities, and decide separately what you share with whom. Sharing
can be a filtered view, under NDA, through a portal with access control.
ENISA's October 2026 advisory recommends exactly this: controlled sharing,
checking the recipient's identity before granting access, and logging
distribution.

## When it applies, and why that is the wrong question

The SBOM obligation applies from **11 December 2027**, to every unit placed on
the market from that day. According to the Commission's guidance (point 210),
the Part II vulnerability-handling duties do not apply to products placed on
the market before that date. Units of the same model placed on the market
after it are covered.

That makes it tempting to plan SBOM work for 2027. Two things argue against
it.

**Reporting already applies.** Since 11 September 2026, manufacturers must
notify actively exploited vulnerabilities in their products within 24 hours
(Article 14). This covers products already on the market. When the next
widely exploited library vulnerability is published, the first question is
which of your products and versions contain it. Without an SBOM per fielded
version, answering that takes days of archaeology, not hours. The
[CRA field guide](/blog/security/cra-field-guide) explains the reporting
clock.

**Products launching in 2026 and 2027 will be on sale after December 2027.**
A device designed now and still sold in 2028 needs an SBOM for every version
placed on the market from December 2027. If the build pipeline does not
produce it, someone will be reconstructing it from old images later.

## The references beyond the floor

Because the CRA text is thin, four documents shape what "good" looks like. None
of them is binding today, but each carries weight for a different reason.

| | CRA text | CISA et al. 2026 Minimum Elements | BSI TR-03183-2 v2.1.0 | FprEN 40000-1-3 | ENISA advisory (Oct 2026) |
| --- | --- | --- | --- | --- | --- |
| Status | Binding from Dec 2027 | International guidance, co-signed by BSI, ANSSI, ACN and others | German technical guideline | Draft harmonised standard, at formal vote | Non-binding good practice |
| Format | Commonly used, machine-readable | Machine-processable; formats not mandated | CycloneDX 1.6+ or SPDX 3.0.1+, JSON or XML | Machine-readable | No preference between SPDX and CycloneDX |
| Depth | At least top-level | No minimum; transitive should be included | Recursive, up to the first component outside the delivery | At least top-level; completeness as a risk-dependent enhancement | Direct and transitive |
| Hashes | Not mentioned | Required | SHA-512 of each deployable component | Risk-dependent enhancement | Bind SBOM to artefact by digest |
| Licences | Not mentioned | Required | Required (distribution licences) | Not visible in public excerpt | Feeds licence compliance |
| Vulnerability data | Separate duty | VEX and CSAF discussed, not required | Must not be in the SBOM; use CSAF/VEX | Separate process | Combine with VEX |
| Signing | Not mentioned | Author signature is a minimum element | Not required | Not visible in public excerpt | Sign after validation |

**Why each matters.** BSI TR-03183-2 is the most detailed public profile and was
written explicitly for the CRA; German authorities will know it. The CISA
document is the international baseline, and it carries the signatures of EU
agencies, including Germany's BSI, France's ANSSI and Italy's ACN. FprEN 40000-1-3 is the
document that will give a **presumption of conformity** for Annex I Part II once
it is cited in the Official Journal. The ENISA advisory is the EU agency's view
of good practice, written for SMEs.

If you build to BSI TR-03183-2 and add a signature, you satisfy every column.
That is the profile I would choose.

## BSI TR-03183-2 in practice

Germany's BSI published version 2.1.0 of TR-03183-2 on 20 August 2025. It is
the closest thing to a CRA SBOM profile available today. What it requires:

**Format.** JSON or XML, valid against CycloneDX 1.6 or later or SPDX 3.0.1 or
later. Only officially released versions of the specifications count. When a
new version of the guideline appears, the previous one may be used for six
more months.

**Fields for the SBOM itself.** The creator of the SBOM (an email address, or a
URL if there is none) and a timestamp. If the SBOM has a URI, that is required
too.

**Fields for every component.**

| Field                                | Notes                                                                           |
| ------------------------------------ | ------------------------------------------------------------------------------- |
| Component creator                    | Email address, or URL if none                                                   |
| Component name                       | The creator's name, or the actual filename if none is assigned                  |
| Component version                    | Semantic or calendar versioning preferred; otherwise the file's modification date |
| Filename                             | The actual filename, not the path                                               |
| Dependencies                         | Direct dependencies or contained components, with completeness stated          |
| Distribution licences                | Licences under which a recipient may use the component, as SPDX identifiers     |
| Hash of the deployable component     | SHA-512                                                                         |
| Executable, archive, structured      | Three properties describing what kind of file it is                             |

If they exist, the source code URI, the URI of the deployable form, other
identifiers such as CPE or package URL (purl), and the original licences are
required as well. The effective licence, a hash of the source code and the URL
of the security.txt file are optional.

**Depth.** Dependencies are resolved recursively on every path, up to and
including the first component that is outside your scope of delivery. That
first outside component must at least be identified, so vulnerabilities can be
correlated. Completeness must be stated: CycloneDX says `complete`,
`incomplete` or `unknown`; SPDX says `complete`, `incomplete` or `noAssertion`.

**Versions.** A separate SBOM for each software version. The SBOM of a version
is updated only to add component information or to correct errors. If a
component changes, it gets a new version, and so does the product.

**No vulnerabilities inside.** Vulnerability information must not be put in the
SBOM. It is distributed separately, preferably as CSAF, including VEX. This is
the right design: the SBOM of version 2.4.0 never changes, while its
vulnerability status changes every week.

**Licences, three ways.** The guideline separates original licences (set by the
component's creator), distribution licences (under which the recipient may use
it) and the effective licence (under which the SBOM's creator uses it). If you
also run licence compliance, this is the field set to build on; the
[open source article](/blog/security/open-source-cra) explains why the CRA itself
is not a licensing law.

For CycloneDX, BSI publishes a property taxonomy on GitHub for the fields the
format does not cover natively, such as the executable, archive and structured
properties.

## EN 18031 and the SBOM

A common search is "EN 18031 SBOM", usually from radio-product teams who want
to know whether their Radio Equipment Directive work already covers it. It does
not.

EN 18031-1, -2 and -3 support the RED's delegated act on network protection,
privacy and fraud. They are product-property standards, close in spirit to
Annex I Part I of the CRA. They contain no requirement to identify software
components or produce an SBOM, and nothing about vulnerability handling over a
support period. An EN 18031 test report or a RED type-examination certificate
gives you no SBOM evidence.

What does carry over is the material you assembled for EN 18031: asset lists,
the update mechanism analysis, the description of the software running on the
device. Those make a good starting inventory. The SBOM, the triage process and
the disclosure policy have to be built new. The
[RED to CRA article](/blog/security/red-en-18031-to-cra) covers the rest of
the transition, including how long RED certificates count.

## The harmonised standard: FprEN 40000-1-3

EN 40000-1-3 is the horizontal standard on vulnerability handling, mapped to
Annex I Part II. It is the only part of the EN 40000 series for which CEN expects
a citation, and once it is cited, applying it in full gives a presumption of
conformity for the SBOM duty along with the rest of Part II.

Where it stands: the final draft (FprEN 40000-1-3:2026) was submitted to formal
vote on 19 November 2026. The Commission's Implementing Decision C(2026) 7861
of 10 November 2026 moved the delivery deadline for this standard to 30
November 2026. Delivery is not citation: the Commission still has to assess it
and publish the reference in the Official Journal, and as of 17 November 2026
no CRA harmonised standard was cited.

What the public parts show is consistent with the other references. The
standard repeats the legal floor (commonly used, machine-readable, at least
top-level dependencies) and adds **SBOM completeness** and **component hashes**
as requirement enhancements that apply depending on the product's risk. It also
uses the SBOM as an input to completeness checks in vulnerability handling. In
short, if you build to BSI TR-03183-2 you are unlikely to be caught out by the
standard, but check the final text when it is published.

## CycloneDX or SPDX

Neither is mandated, and both are acceptable to every reference above.

- **CycloneDX** (1.7 is ratified as ECMA-424) grew out of application security.
  It has native VEX, strong tooling for vulnerability workflows and a BSI
  property taxonomy. ENISA's survey found it the most used, at 44%.
- **SPDX** (3.0.1) grew out of licence compliance and is an ISO standard in
  its 2.2.1 form. It is strong on licences and relationships, and is what the
  Yocto Project's build tooling has long produced. ENISA found it at 29%.

My rule of thumb: pick the format your build tools produce natively and
correctly, not the one with the better reputation. A Yocto-based Linux device
will produce SPDX with little effort; a Node or Java back end will produce
CycloneDX with little effort. Converting at the boundary is fine, and tools
such as OpenSSF's Protobom exist for it, but check what is lost in conversion,
especially dependency relationships and licence expressions. Avoid running two
formats internally as equals; one of them will rot.

## What a connected product's SBOM has to cover

Most SBOM guidance is written for web applications. A connected device is
harder, because its software comes from more places and less of it arrives with
a manifest.

| Layer                                  | Where the information comes from                             | Typical gap                                               |
| -------------------------------------- | ------------------------------------------------------------ | --------------------------------------------------------- |
| Bootloader and secure boot chain       | Vendor SDK, your build                                       | Delivered as binaries without versions                    |
| Kernel or RTOS                         | Yocto, Zephyr or vendor BSP build output                     | Vendor patches on top of an upstream version              |
| Board support package and drivers      | Silicon vendor                                               | Closed-source blobs, no supplier SBOM                     |
| Radio, cellular and secure element firmware | Module or chip vendor                                   | Separate update cycle, vendor controls the version        |
| Application and services on the device | Your build, package manifests                                | Vendored or statically linked libraries                   |
| Companion mobile app                   | App build, package manifests                                 | Usually fine; separate product or part of yours?          |
| Cloud back end (if part of the product) | Container builds, manifests                                 | Different team, different pipeline                        |

Four practices make the difference.

**Generate from the build, then check against the image.** Build-time
generation is ENISA's recommended starting point, and embedded build systems
such as Yocto and Zephyr can already produce SBOMs. But a build manifest
describes what you intended to ship. A binary scan of the image you flash
catches what actually shipped: statically linked libraries, vendor archives,
files copied in by a post-build script. Use the second to check the first.

**Treat each vendor binary as a component with a supplier.** Even when you
cannot see inside a blob, you can record its supplier, version, filename and
hash, and mark its dependencies as unknown. That is enough to correlate an
advisory from the vendor later.

**Declare what you do not know.** Both formats can say that a component's
dependencies are incomplete or unknown, and every reference prefers a declared
gap to a silent one. ENISA's survey shows why this matters to customers: 36%
need SBOMs with direct dependencies and declared known unknowns, but only 29%
receive them.

**Keep one SBOM scope across teams.** If the firmware team produces SPDX from
Yocto and the cloud team produces nothing, the product's SBOM is incomplete.
One owner, one release discipline, one storage location.

## What a minimal component entry looks like

To make the field list concrete, here is a fragment of a CycloneDX 1.6 SBOM for
one firmware release. It is shortened: hashes are truncated, and the BSI
taxonomy properties for executable, archive and structured are left out.

```json
{
  "bomFormat": "CycloneDX",
  "specVersion": "1.6",
  "serialNumber": "urn:uuid:3e671687-395b-41f5-a30f-a58921a69b79",
  "version": 1,
  "metadata": {
    "timestamp": "2026-11-28T14:02:11Z",
    "authors": [{ "name": "Product security", "email": "psirt@example.com" }],
    "tools": {
      "components": [{ "type": "application", "name": "syft", "version": "1.18.0" }]
    },
    "component": {
      "bom-ref": "fw",
      "type": "firmware",
      "name": "sensor-gateway-firmware",
      "version": "2.4.0"
    }
  },
  "components": [
    {
      "bom-ref": "pkg:generic/openssl@3.0.15",
      "type": "library",
      "supplier": { "name": "OpenSSL Foundation", "url": ["https://openssl-library.org"] },
      "name": "openssl",
      "version": "3.0.15",
      "hashes": [{ "alg": "SHA-512", "content": "9f2c…e41a" }],
      "licenses": [{ "license": { "id": "Apache-2.0" } }],
      "purl": "pkg:generic/openssl@3.0.15"
    },
    {
      "bom-ref": "wifi-fw",
      "type": "firmware",
      "supplier": { "name": "Example Silicon", "url": ["https://example-silicon.com"] },
      "name": "wlan-firmware.bin",
      "version": "7.35.2",
      "hashes": [{ "alg": "SHA-512", "content": "1b7d…09cc" }]
    }
  ],
  "dependencies": [
    { "ref": "fw", "dependsOn": ["pkg:generic/openssl@3.0.15", "wifi-fw"] },
    { "ref": "pkg:generic/openssl@3.0.15", "dependsOn": [] },
    { "ref": "wifi-fw", "dependsOn": [] }
  ],
  "compositions": [
    { "aggregate": "complete", "dependencies": ["pkg:generic/openssl@3.0.15"] },
    { "aggregate": "unknown", "dependencies": ["wifi-fw"] }
  ]
}
```

Three things to notice. The vendor's Wi-Fi firmware has a supplier, version and
hash even though nothing is known about its contents. The `compositions` block
says so explicitly instead of leaving the reader to guess. And there is no
vulnerability information anywhere in the file.

## VEX: where the vulnerability status lives

An SBOM lists components. Matched against vulnerability databases, it produces
a list of possible problems, most of which do not affect you: the vulnerable
function is not compiled in, the feature is disabled, the interface is not
reachable. The CRA requires you to handle vulnerabilities (Part II, point 2),
not to panic about every match. The evidence is the decision you took on each
one, with a reason.

That decision belongs in a separate, machine-readable statement: VEX
(Vulnerability Exploitability eXchange), in CSAF, CycloneDX or OpenVEX form.
BSI requires this separation, ENISA recommends combining SBOM and VEX to
assess exploitability, and the CISA document discusses both. The SBOM of a
release is frozen; its VEX statements change as new vulnerabilities appear and
as you analyse them. The [engineering guide](/blog/security/cra-engineering)
covers the status vocabularies and how to map between formats.

## Supplier SBOMs

Your SBOM is only as good as what your suppliers tell you. ENISA's survey is
blunt about the state of things: for commercial off-the-shelf software, 39% of
organisations never receive SBOMs from vendors, 39% rarely do, and only 2%
always do. Supplier SBOM quality was the most often cited severe obstacle.

From December 2027 your suppliers of software components that are themselves
products on the EU market will need SBOMs of their own, but they are not
obliged to give them to you. That has to come from the contract. The clauses I
would put in every new purchase of modules, SDKs and embedded software:

1. An SBOM for every delivered version, at delivery, in CycloneDX 1.6+ or SPDX
   3.0.1+, following BSI TR-03183-2.
2. Dependencies resolved as far as the supplier's scope of delivery, with
   incomplete or unknown parts declared.
3. VEX or CSAF advisories for vulnerabilities in delivered versions, within an
   agreed time.
4. A support period for security fixes, aligned with or longer than yours.
5. A security contact and notice of actively exploited vulnerabilities fast
   enough for your own 24-hour clock.

For existing suppliers who will not sign new terms, fall back to binary
analysis of what they ship and record the result as your due diligence under
Article 13(5).

## Protecting the SBOM itself

An SBOM is a map of your product's attack surface, and it is evidence you may
need years later. ENISA's advisory runs a STRIDE threat model over the whole
SBOM pipeline. Its conclusions translate into five controls:

- **Validate before you store**: syntax, schema, required fields and component
  identifiers, with the pipeline failing if validation fails.
- **Sign after validation**, with keys kept in a vault, so nobody can later
  claim the SBOM was altered. The 2026 CISA elements add the author's signature
  as a minimum element.
- **Bind it to the artefact by digest**, so the SBOM provably describes the
  image you shipped and not a neighbouring build.
- **Store it immutably**, in a versioned repository with integrity protection
  and access logging.
- **Keep it long enough.** Article 13(13) sets at least ten years after placing
  on the market, or the support period if longer. ENISA lists insufficient
  retention as a risk in its own right. Keep the generation logs and validation
  results with it.

```tikz The SBOM lifecycle for each release.
% Alt: A vertical flow. The build produces the shipped artefact; the SBOM is generated from it; it is validated against the format and required fields; it is signed and bound to the artefact by digest; it is stored immutably per version; it is matched daily against vulnerability data, with decisions recorded as VEX; it is shared with authorities and customers through controlled access.
\begin{tikzpicture}[node distance=0.42cm, st/.style={box, text width=3.3cm, font=\footnotesize}, side/.style={note, anchor=west, text width=3.4cm}]
  \node[st] (a) {Build the shipped artefact};
  \node[st, below=of a] (b) {Generate the SBOM};
  \node[st, below=of b] (c) {Validate};
  \node[st, below=of c] (d) {Sign and bind by digest};
  \node[st, below=of d] (e) {Store, per version};
  \node[hot, text width=3.3cm, font=\footnotesize, below=of e] (f) {\textbf{Match daily, record VEX}};
  \node[st, below=of f] (g) {Share under control};
  \foreach \u/\v in {a/b, b/c, c/d, d/e, e/f, f/g}{\draw[flow] (\u) -- (\v);}
  \node[side] at ([xshift=0.3cm]b.east) {from the build, checked against the image};
  \node[side] at ([xshift=0.3cm]c.east) {schema, fields, identifiers; fail the build};
  \node[side] at ([xshift=0.3cm]e.east) {at least ten years or the support period};
  \node[side] at ([xshift=0.3cm]f.east) {not affected, affected, fixed: with a reason};
\end{tikzpicture}
```

## Six misreadings I keep hearing

**"Top-level is enough."** It is the legal floor, and the authority deciding
whether you identified your components will know the technical references ask
for more. Top-level only also defeats the purpose: you will miss most of the
vulnerabilities that matter.

**"We have EN 18031, so we are covered."** EN 18031 has no SBOM requirement.

**"We will have to publish it."** No. Recital 77 says you are not obliged to.
Authorities and, increasingly, business customers will see it; the public need
not.

**"We will wait for the implementing act or the standard."** The obligation is
in the regulation and applies with or without them. Neither is likely to ask
for less than BSI TR-03183-2 does today.

**"The SBOM is our vulnerability report."** Vulnerability status goes in VEX
or advisories, outside the SBOM. Mixing them makes the SBOM change every week
and destroys its value as a record of what shipped.

**"One SBOM per product line."** An SBOM that does not correspond to a specific
version and image cannot answer the only question that matters during an
incident: is the version in the field affected?

## What I would do this quarter

1. **Inventory your fielded versions** across all products still sold or
   supported, because the 24-hour reporting duty applies to them now.
2. **Choose a profile**: BSI TR-03183-2 fields, plus a signature, in the format
   your build tools produce well.
3. **Generate from the build for every release**, starting with the product
   with the most network exposure, and add a binary scan of the shipped image
   as a check.
4. **Declare unknowns** for vendor blobs and binary-only components rather than
   leaving them out.
5. **Set up daily matching and a VEX record** for every version in support,
   with a named person deciding.
6. **Store, sign and retain**: one immutable location, digests linking SBOM and
   artefact, a ten-year retention policy.
7. **Change your supplier terms** for new contracts, using the five clauses
   above.
8. **Decide your sharing policy**: what customers get, under what terms, and
   who approves a request from an authority.

## Why I am writing this

I write these articles as research: to understand the sector and how companies
actually run compliance day to day. They are also groundwork for a product I
will probably build, to streamline how companies handle their compliance
processes. If that interests you, **[write to me](mailto:me@bernardoforcillo.com?subject=CRA%20SBOM)** at
[me@bernardoforcillo.com](mailto:me@bernardoforcillo.com?subject=CRA%20SBOM).

_Disclosure: I work on connected products at Ganiga. Nothing is for sale yet._

## Frequently asked questions

### Does the CRA require an SBOM?

Yes. Annex I, Part II, point 1 requires manufacturers to identify and document
the components in their products, including by drawing up a software bill of
materials in a commonly used, machine-readable format covering at least the
top-level dependencies. It applies to products placed on the market from 11
December 2027 and is kept in the technical documentation.

### What format does the CRA require for the SBOM?

None is named. The text asks for a commonly used, machine-readable format, which
in practice means CycloneDX or SPDX. The Commission may set the format by
implementing act under Article 13(24), but none had been adopted when I checked
on 29 November 2026. Germany's BSI TR-03183-2 accepts CycloneDX 1.6 or later
and SPDX 3.0.1 or later, in JSON or XML.

### Does the SBOM have to be made public under the CRA?

No. Recital 77 says manufacturers should not be obliged to make it public. It
must be available to market surveillance authorities on a reasoned request, and
authorities can collect SBOMs for a Union-wide dependency assessment. If you
choose to give it to users, the user information must say where to find it.

### Is a top-level SBOM enough for the CRA?

It is the legal minimum. BSI TR-03183-2 asks for dependencies resolved
recursively up to the first component outside your delivery, the 2026 CISA
minimum elements say transitive dependencies should be included, and ENISA
recommends capturing both direct and transitive dependencies. Most exploitable
vulnerabilities sit in transitive dependencies, so a top-level SBOM rarely
supports real vulnerability handling.

### Does EN 18031 require an SBOM?

No. EN 18031 supports the Radio Equipment Directive's cybersecurity
requirements, which concern product properties such as network protection,
privacy and fraud. It has no requirement to identify software components or
produce an SBOM. Under the CRA, the SBOM belongs to vulnerability handling
(Annex I, Part II), which RED work does not cover.

### What is BSI TR-03183-2?

A technical guideline from Germany's Federal Office for Information Security
that specifies the content and format of an SBOM for CRA purposes. Version
2.1.0, from August 2025, requires CycloneDX 1.6+ or SPDX 3.0.1+, a SHA-512 hash
and licence information for each component, recursive dependencies, one SBOM
per software version, and no vulnerability data inside the SBOM.

### Does the SBOM have to include vulnerabilities?

The CRA asks you to identify and document both components and vulnerabilities,
but the technical references keep them apart. BSI TR-03183-2 forbids
vulnerability information in the SBOM and recommends CSAF or VEX instead. Keep
the SBOM of each version fixed and record vulnerability status separately.

### Does the CRA SBOM requirement apply to products already on the market?

The SBOM duty applies to products placed on the market from 11 December 2027;
according to the Commission's guidance, the Part II vulnerability-handling
duties do not apply to products placed on the market before then. But the
24-hour reporting duty has applied since 11 September 2026 to all products, and
you need to know what each fielded version contains to meet it.

### Does the CRA SBOM have to include licences?

The CRA does not mention licences. BSI TR-03183-2 and the 2026 CISA minimum
elements both require licence information for each component, so an SBOM built
to those references will carry it, and the same SBOM can feed licence
compliance.

## Read next

- [How to generate a CRA SBOM](/blog/security/generate-cra-sbom), for the
  commands, step by step.
- [Engineering for the CRA](/blog/security/cra-engineering), for Annex I as a
  requirements table, VEX formats and the technical file as a build output.
- [Open source under the CRA](/blog/security/open-source-cra), for due
  diligence on components and where licences fit.
- [From RED and EN 18031 to the CRA](/blog/security/red-en-18031-to-cra), for
  what radio products carry over and what they do not.
- [The CRA field guide](/blog/security/cra-field-guide), for the 24-hour
  reporting duty.
- [NIS2 for suppliers](/blog/compliance/nis2-supplier-requirements), for why
  your customers will ask for an SBOM first.
- [The hardware bill of materials](/blog/compliance/hbom-red-machinery-cra),
  for the hardware side under the RED, the Machinery Regulation and the CRA.

## References

Checked on 29 November 2026. The regulation and the Commission's guidance are
primary sources; BSI, CISA and ENISA documents are official guidance; the rest
are secondary.

- [_Regulation (EU) 2024/2847, Cyber Resilience Act_](https://eur-lex.europa.eu/eli/reg/2024/2847/oj),
  EUR-Lex. Article 3(39); Article 13(5), (6), (13), (24) and (25); Article 14;
  Annex I, Part II; Annex II, point 9; Annex VII, points 1, 2(b) and 8;
  recitals 22 and 77.
- European Commission,
  [_Commission guidance on the application of Regulation (EU) 2024/2847, C/2026/6013_](https://eur-lex.europa.eu/eli/C/2026/6013),
  published in the Official Journal on 17 November 2026. Points 167–173 and
  210.
- BSI,
  [_TR-03183: Cyber Resilience Requirements for Manufacturers and Products_](https://www.bsi.bund.de/dok/TR-03183-en).
  Part 2, Software Bill of Materials, version 2.1.0 of 20 August 2025.
- CISA and partners,
  [_2026 Minimum Elements for a Software Bill of Materials_](https://www.cyber.gov.au/business-government/supplier-cyber-risk-management/managing-cyber-supply-chains/2026-minimum-elements-for-a-software-bill-of-materials),
  July 2026, via the Australian Cyber Security Centre.
- ENISA,
  [_Technical Advisory for Software Bill of Materials_](https://www.enisa.europa.eu/publications/enisa-technical-advisory-for-software-bill-of-materials),
  v1.10, 22 October 2026.
- ENISA,
  [_SBOM Adoption State of Play 2026_](https://www.enisa.europa.eu/sites/default/files/2026-06/SBOM%20Adoption%20State%20of%20Play%202026.pdf),
  June 2026.
- iTeh Standards,
  [_FprEN 40000-1-3:2026, Vulnerability handling_](https://standards.iteh.ai/catalog/standards/cen/487254bf-baa1-48e9-be33-658b37f6fb90/fpren-40000-1-3-2026).
  Stage and public excerpt.
- CRA Evidence,
  [_CRA harmonised standards status_](https://craevidence.com/cra-compliance/harmonised-standards-status),
  as of 17 November 2026. Implementing Decision C(2026) 7861.
