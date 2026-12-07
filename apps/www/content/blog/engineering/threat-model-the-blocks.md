---
title: 'Threat-model the blocks, not the app'
seoTitle: 'Threat-model the blocks, not the app: STRIDE per RPC'
description: 'Model each block once, with its .proto as the attack-surface inventory, so a new procedure needs only a delta review. STRIDE applied to one real RPC, the threats the interceptors cannot close, and the edges between blocks.'
date: 2026-12-06
tags:
  - threat modeling
  - stride
  - attack surface
  - attack trees
  - connectrpc
  - secure by design
  - minimum scalable product
about:
  - name: Threat Modeling Manifesto
    url: https://www.threatmodelingmanifesto.org/
    type: CreativeWork
mentions:
  - name: OWASP Threat Modeling Cheat Sheet
    url: https://cheatsheetseries.owasp.org/cheatsheets/Threat_Modeling_Cheat_Sheet.html
    type: CreativeWork
  - name: 'Uncover Security Design Flaws Using The STRIDE Approach (MSDN Magazine, 2006)'
    url: https://learn.microsoft.com/en-us/archive/msdn-magazine/2006/november/uncover-security-design-flaws-using-the-stride-approach
    type: CreativeWork
  - name: OWASP API Security Top 10 2023
    url: https://api-security.owasp.org/editions/2023/en/0x11-t10
    type: CreativeWork
  - name: NIST SP 800-218, Secure Software Development Framework
    url: https://csrc.nist.gov/pubs/sp/800/218/final
    type: CreativeWork
    identifier: 'NIST SP 800-218'
  - name: Cyber Resilience Act, Regulation (EU) 2024/2847
    url: https://eur-lex.europa.eu/eli/reg/2024/2847/oj
    type: Legislation
    identifier: 'Regulation (EU) 2024/2847'
---

**Key takeaways**

- The unit of a threat model is the **block**, not the app. Apps are
  rebuilt every few weeks, but a block's contract changes slowly and is
  reused everywhere, so a model of the block stays true for longer and
  travels with every feature built on it.
- The block's `.proto` is its **attack-surface inventory**: every RPC is
  an entry point, every field is attacker-controlled input, and every
  generated client another block imports is a trust boundary.
- Run **STRIDE once per entry point**. Most of the six categories are
  already closed by the interceptors of the previous three articles. The
  model's value is in what remains: threats that come from the business
  flow itself, which no interceptor can see.
- Per-block models miss threats that appear only when blocks are joined.
  Model the **edges** as well: the calls and events between blocks, which
  a monorepo can list mechanically.
- Keep the model as a text file **next to the `.proto`**. Have a short
  list of diff patterns (a new RPC, a new public rule, a new cross-block
  import) request a security review. A new procedure then needs a
  review of the delta, not a new model.

_Part of a series on building digital products as small platforms of
secure blocks. Start with
[the manifesto](/blog/engineering/minimum-scalable-product); the previous
article is
[Audit log and observability](/blog/engineering/audit-log-observability)._

## From one request to the whole block

The last three articles followed one request, `ClaimDevice`, through the
platform:

- [Identity and authorization](/blog/engineering/identity-and-authorization-block):
  who made it and what they were allowed to do.
- [Secrets, configuration and keys](/blog/engineering/secrets-configuration-keys):
  which keys and secrets it depended on.
- [Audit log and observability](/blog/engineering/audit-log-observability):
  what it left behind.

Each control was argued on its own merits. None of them answered the
question that comes before all of them: **what can go wrong?** Without an
answer, there is no way to tell whether the controls are the right ones,
or whether something important is missing.

That question is the second of the four in the
[Threat Modeling Manifesto](https://www.threatmodelingmanifesto.org/):
"What are we working on?", "What can go wrong?", "What are we going to do
about it?" and "Did we do a good enough job?" The manifesto also says
when to ask them: "The best use of threat modeling is to improve the
security and privacy of a system through early and frequent analysis."
OWASP's
[Threat Modeling Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Threat_Modeling_Cheat_Sheet.html)
agrees on both counts. Modelling is "ideally performed early in the SDLC,
such as during the design phase", and the result "should be maintained,
updated and refined alongside the system."

Early and frequent is where most teams fail. A threat model of the
whole application is a large document, written once before a launch or
an audit, and out of date by the next release. This article argues for a
different unit, the block. It then applies that unit to the *devices*
block, where `ClaimDevice` lives.

## Why the app is the wrong unit

A minimum scalable product is a small platform of blocks, as the
[manifesto](/blog/engineering/minimum-scalable-product) put it. The
applications on top (the mobile app, the web dashboard, the device
firmware) are the parts that change most often. Features come and go,
screens are redesigned, and flows are reordered. A threat model written
against "the app" describes a moving target, which is why it goes stale.

The blocks change more slowly, for reasons the earlier articles built in
on purpose:

- **Their surface is explicit and versioned.** A block exposes nothing
  that is not in its contract, and
  [`buf breaking`](/blog/engineering/compounding-value-of-contracts)
  prevents silent changes to what is there.
- **Their controls are shared.** Authentication, authorization, tenancy,
  validation and audit are the same interceptors in every block. A threat
  the interceptors close is closed everywhere, and you model that once,
  not per feature.
- **Features are compositions of procedures.** A new screen that calls
  `ClaimDevice` and `ListDevices` brings no new attack surface, because
  both procedures are already in the model. Only a new procedure, a new
  field or a new call between blocks changes the surface.

STRIDE is designed to be applied this way. A 2006 MSDN article by four
Microsoft security engineers (Hernan, Lambert, Ostwald and Shostack)
sets out the method: "you decompose your system into relevant
components, analyze each component for susceptibility to the threats,
and mitigate the threats." Blocks are those components, with their
boundaries already drawn by the contract. The same article also gave the
strongest objection to this approach, and the section on edges below
answers it.

## The `.proto` is the attack-surface inventory

The first question, "What are we working on?", is usually answered with a
data flow diagram. OWASP calls DFDs "arguably the most common approach".
Drawing one by hand is the step teams skip, because it is slow and goes
out of date.

A block platform already has most of the diagram, in machine-readable
form. The *devices* block's surface is its service definition:

```protobuf
service DeviceService {
  rpc ClaimDevice(ClaimDeviceRequest) returns (ClaimDeviceResponse);
  rpc GetDevice(GetDeviceRequest) returns (GetDeviceResponse) {
    option idempotency_level = NO_SIDE_EFFECTS;
  }
  rpc ListDevices(ListDevicesRequest) returns (ListDevicesResponse) {
    option idempotency_level = NO_SIDE_EFFECTS;
  }
  rpc RenewCertificate(RenewCertificateRequest) returns (RenewCertificateResponse);
}
```

Read as a threat modeller, this short file answers several questions at
once:

- **The entry points.** There are exactly four. Anything not listed
  cannot be called. That is a stronger statement than most hand-written
  routers allow, where a debug route or a forgotten handler can sit
  outside the documentation.
- **The input.** Every field of every request message is
  attacker-controlled, and the
  [validation rules](/blog/engineering/compounding-value-of-contracts)
  in the same file say what shapes are accepted.
- **The side effects.** `NO_SIDE_EFFECTS` marks the read-only
  procedures, which the
  [audit article](/blog/engineering/audit-log-observability) uses to
  decide what to audit. For the threat model, the other two are where
  tampering and elevation of privilege live.
- **The callers.** The [policy table](/blog/engineering/identity-and-authorization-block)
  maps each procedure to the kinds of principal allowed to call it:
  people for `ClaimDevice`, devices for `RenewCertificate`. Two entry
  points face two different populations of attacker.

What the `.proto` does not show is where the block's data goes: the
database, the outbox and the calls it makes to other blocks. Those are
the edges, and they need their own pass.

The CRA asks for the same artefact in its own terms. Annex I point 2(j)
requires products, where the risk assessment makes it applicable, to "limit attack surfaces, including external
interfaces", and the evidence is an interface inventory. I cover the
point in the [Annex I reference](/blog/security/cra-annex-i-requirements).
In a block platform, the inventory is generated from the contracts
rather than written by hand.

## STRIDE on one procedure

STRIDE names six kinds of threat, each the violation of one property.
The 2006 article maps them as:

| Threat | Property it violates |
|--------|----------------------|
| **S**poofing | Authentication |
| **T**ampering | Integrity |
| **R**epudiation | Non-repudiation |
| **I**nformation disclosure | Confidentiality |
| **D**enial of service | Availability |
| **E**levation of privilege | Authorization |

Applied to `ClaimDevice`, the first pass looks like this. The third
column says where each threat is handled. Most of them point back to
the earlier articles, which is the point: those threats were closed once,
for every block.

| | Threat to `ClaimDevice` | Closed by |
|-|-------------------------|-----------|
| S | A token stolen from another API is replayed here | `aud` check in the [authentication interceptor](/blog/engineering/identity-and-authorization-block) |
| S | A device's credential is used to call `ClaimDevice` | Policy table: the procedure admits people only |
| T | The caller swaps `siteId` for another customer's site | Tenant pinned in context; `GetSite` under the caller's tenant answers `not_found` |
| T | Two buyers claim the same device at once | The conditional `UPDATE`: exactly one row changes |
| R | A buyer denies having claimed a device | `AuditEvent` written in the same transaction as the claim |
| I | The error reveals which serials exist or are unclaimed | One `failed_precondition` for every invalid claim |
| I | A leaked database reveals the claim codes | Codes stored as HMACs, with the key in the [KMS](/blog/engineering/secrets-configuration-keys) |
| E | Claim codes are guessed online to take over devices | Code length (≥ 60 bits) closes it; throttling limits the rate and raises the alert |
| D | The throttle itself locks the buyer out (**see below**) | Not closed yet |
| E | The *alerts* consumer of `DeviceClaimed` acts with more authority than the claimant | Events carry the actor and the service (`via`), and are checked as such |

Ten rows, and all but one have a control. A team stopping here would
fix that one and conclude that the procedure is safe. It isn't yet, and
the reasons are the useful output of the exercise.

### The control that creates a threat

The open row comes from the control for guessing. A claim code like `7KQ2-M9XD`,
the example used across the series, is eight base-32 characters: 40
bits. That is short, so guessing must be throttled. OWASP's
[Authentication Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html)
gives the pattern for passwords. "The counter of failed logins should be
associated with the account itself, rather than the source IP address",
because attackers rotate addresses. The closest equivalent here is a
counter per serial number.

The same cheat sheet warns about the obvious next step, locking after
too many failures: "care must be taken to prevent it from being used to
cause a denial of service by locking out other users' accounts." For
claim codes, this warning applies with more force than for passwords:

- The serial number is printed on the box, on the device and on the
  delivery note. Anyone who sees the box can learn it.
- Serials like `SN-104233` are often sequential, so an attacker can work
  through a range without seeing anything.
- A hard lockout per serial lets anyone with an account lock every buyer
  out of a device they have not yet unpacked.

The throttle has to be designed against both threats at once. This is
where the model changes the design:

- **Back off steeply per account and serial.** The attacker's own
  attempts on one serial slow down quickly.
- **Cap the delay per serial alone.** Failures from all accounts on one
  serial raise a delay that has a low ceiling, so an attacker who keeps
  failing can slow the buyer down but never lock them out. Past a
  threshold they also raise an alert, because a campaign can be spread
  across many accounts.
- **Count per tenant as well.** Every caller is an authenticated site
  manager of a known account, so a guessing campaign is attributable.
  Throttle it per account, and make it an alert, not just a delay.
- **Throttle unknown serials the same way.** If only real serials had
  counters, the throttled answer would reveal which serials exist, and
  reopen the oracle that the single error code closed.
- **Keep the state bounded.** Counters exist only for well-formed
  serials, in a bounded LRU, so a flood of invented serials evicts old
  entries instead of exhausting memory. Evicting a counter resets one
  serial's delay, but not the per-account limit.
- **Fail open, and say so.** When the throttle's store is down, claims
  go through without it and an alert fires. Failing closed would let
  anyone who can disturb the store stop every buyer from claiming.
- **Make the code longer than the throttle needs.** The HMAC protects
  codes at rest. Only length protects them against online guessing,
  including while the throttle is failing open. At 60 bits, twelve
  base-32 characters such as `7KQ2-M9XD-4HTP`, a million guesses a
  second would take about eighteen thousand years on average to find
  one device's code. Four more characters on a sticker cost nothing.

None of this is a new interceptor. It is a design decision inside the
*devices* block, and the threat model is where it got made.

### The threat no interceptor can see

The second gap is not in the table at all. Every row above assumes an
attacker who does not have the claim code. But the claim code is a
physical object. It is printed on a sticker, and the sticker travels
through a warehouse, a carrier and a shop before it reaches the buyer.

Anyone along that route can read the sticker and claim the device first.
To the platform, that request is perfect:

- a valid token from a real account;
- a policy that allows site managers to claim;
- a site in the caller's own tenant;
- the correct code;
- an unclaimed device.

Every interceptor says yes, and every audit record is accurate. The
legitimate buyer then gets `failed_precondition`, and the attacker owns a
sensor inside someone else's building.

This is a business-flow threat. OWASP's API Security Top 10 lists it as
API6:2023, "Unrestricted Access to Sensitive Business Flows", describing
APIs that "expose a business flow - such as buying a ticket, or posting
a comment". Claiming a device is exactly such a flow. Generic controls
cannot close it, because nothing about the request is wrong. The
controls belong to the flow:

- **Put the code where only the buyer sees it**: inside the packaging,
  not on the outside.
- **Tell the right people about a claim.** Use the outbox event the
  [identity article](/blog/engineering/identity-and-authorization-block)
  introduced to notify the claiming account, and the distributor where
  the sales channel is known.
- **Provide a way to dispute and transfer a device.** A device claimed by
  the wrong party must be recoverable.

The last of these is a new procedure, which raises the question the rest
of this article is about: how much modelling does a new procedure need?

## A new procedure is a delta, not a new model

Say the *devices* block gains `TransferDevice`, so that one account can
hand a device to another, after a dispute or a resale. With a model per
block, the review starts from what the procedure inherits, rather than
from a blank page:

- **Authentication, the policy table, tenancy, validation and audit**:
  inherited. The procedure needs one new row in the policy table, and the
  [descriptor-walk test](/blog/engineering/identity-and-authorization-block)
  fails until it has one.
- **STRIDE rows that already apply to the block**: inherited. Token
  replay, device spoofing, oracle errors and HMAC-protected codes behave
  the same way.
- **The delta**: what is new about this procedure.

The delta is where the review pays off, and here it finds a real
problem. A transfer writes to a device in one tenant on behalf of
another. The tenancy design from the identity article makes that
impossible by construction: the data layer pins every query to the
caller's tenant, so a caller in account B cannot touch a row in account
A. That is the right default, and the transfer must not weaken it.

The design that falls out never writes from one tenant into another.
It reuses the unowned pool that `ClaimDevice` already claims from:

1. Account A calls `ReleaseDevice`, which requires recent authentication
   (a step-up, checked through the token's `auth_time` and `acr`) and
   notifies A's account admins. The device goes back to the pool:
   `unclaimed`, with no tenant and no site, and a fresh claim code that
   is shown once to A.
2. A hands the code to B, outside the platform.
3. Account B calls the existing `ClaimDevice` with that code, through
   the same conditional `UPDATE`.

Both steps go through the two narrow database functions that the
[identity article](/blog/engineering/identity-and-authorization-block)
reserves for moving a device across the tenant boundary. There is no new
privileged path. The new procedure is smaller than `TransferDevice` would
have been, and B's side is a procedure that has already been modelled.

That is the economics of modelling the block. The first model costs the
same as an application model. Every later change costs a short review of
the delta, done while the change is still a pull request, which is the
"early and frequent" the manifesto asks for.

## Edges: where blocks are joined

The strongest objection to per-block models comes from the same 2006
article that set out the STRIDE method: "frequently threats materialize only when
systems are joined to create larger systems." Two blocks can each be
safe on their own, and unsafe together.

The answer is to model the joins too. In a block platform, these are the
**edges**: the calls and events between blocks. `ClaimDevice` has three:

- *devices* calls `accounts.v1.SiteService/GetSite`, a synchronous call;
- *devices* writes `DeviceClaimed` to its outbox;
- *alerts* consumes that event and creates default rules.

Each edge gets the same short set of questions:

- **Whose authority does the call carry?** The end user's, the calling
  service's, or both? The identity article's actor and `via` fields
  exist because getting this wrong is the
  [confused deputy](/blog/engineering/identity-and-authorization-block).
- **Whose tenant?** It must be the caller's, propagated, never a tenant
  taken from the message body.
- **What happens when the callee is down?** For `GetSite`, the claim
  must fail closed: if *devices* cannot confirm that the site belongs to
  the caller, it must not claim.
- **Who else can write to this edge?** For the event, the threat is not
  in *alerts*' code but in the topic. Anything that can publish a
  `DeviceClaimed` can make *alerts* create rules. Only the *devices*
  relay may publish it, and the consumer must accept only events from
  that identity.

In a monorepo, the edges do not have to be found by interviewing teams.
A block that calls another imports that block's generated client, so
the call graph is the import graph:

```sh
go list -f '{{.ImportPath}}: {{join .Imports " "}}' ./blocks/...
```

Filter the output for the packages that hold generated clients; the
exact filter depends on the repository's layout. The point is that
the list of edges is computed, not remembered, and a new edge shows up
in a pull request as a new import. Event edges are found the same way,
through the generated message types each consumer imports.

## Attack trees for the few goals that matter

STRIDE works from entry points outward. It is good at completeness and
bad at priorities: ten rows look equally important. For a small number
of high-value goals, it helps to work the other way round, from the
attacker's goal down.

Bruce Schneier described this in 1999 as an
[attack tree](https://www.schneier.com/academic/archives/1999/12/attack_trees.html),
"with the goal as the root node and different ways of achieving that
goal as leaf nodes". For the connected-sensor product, the goal worth a
tree is control of a sensor in another customer's building:

```tikz An attack tree for the goal of controlling another customer's sensor.
% Alt: An attack tree. The root goal is to control a sensor in another customer's building. It has four branches. First, claim it before the buyer by reading the sticker in the supply chain; this is open and is handled by moving the code inside the packaging and adding claim notifications and release. Second, guess the claim code online; this is mitigated by capped back-off, throttling per account and a longer code. Third, steal a site manager's session and claim or release devices as them; this is mitigated by short-lived tokens with audience checks, and releases require a step-up and notify the account's admins. Fourth, ship malicious firmware to the device; this depends on the firmware signing key and the release pipeline, covered in the next article.
\begin{tikzpicture}[leaf/.style={box, text width=2.6cm, font=\scriptsize}, st/.style={note, text width=2.6cm, font=\scriptsize}]
  \node[hot, text width=5.2cm, font=\footnotesize] (root) at (0,0) {\textbf{Goal}: control a sensor in another customer's building};
  \node[leaf] (a) at (-4.8,-2.1) {Claim it first: read the sticker in the supply chain};
  \node[leaf] (b) at (-1.6,-2.1) {Guess the claim code online};
  \node[leaf] (c) at (1.6,-2.1) {Steal a site manager's session, claim or release as them};
  \node[leaf] (d) at (4.8,-2.1) {Ship it malicious firmware};
  \foreach \x in {a,b,c,d}{\draw[flow] (root.south) -- (\x.north);}
  \node[st, below=0.3cm of a] {\textbf{open}: code inside the box, claim notices, release flow};
  \node[st, below=0.3cm of b] {capped back-off, throttle per account, longer code};
  \node[st, below=0.3cm of c] {short-lived tokens, \texttt{aud}; step-up and admin notice for release};
  \node[st, text=accent, below=0.3cm of d] {signing key and pipeline: next article};
\end{tikzpicture}
```

The tree gives a ranking the tables did not. The supply-chain leaf is
cheap, needs no skill, and was open until the model found it. The
firmware leaf leads out of the *devices* block, into the key that signs
firmware and the pipeline that builds it. Securing that pipeline is the
subject of the next article in the series.

One tree per goal is enough. A product usually has two or three goals
worth one: here, controlling a device, reading another tenant's
telemetry, and silencing another tenant's alerts.

## Privacy is a second lens, not a second model

STRIDE is about security properties. It says little about what happens
to the people whose data flows through the blocks. The
[LINDDUN](https://linddun.org/) framework covers that ground. Its
categories are "Linking, Identifying, Non-repudiation, Detecting, Data
Disclosure, Unawareness, and Non-compliance".

The same block-level unit works for privacy. Two blocks need the
privacy lens on day one, the ones that carry data about people.
*accounts* holds names, email addresses and phone numbers.
*telemetry* is less obvious: a sensor's readings over time can
reveal when a building is occupied. Linking and detecting are the
categories to ask about first. *devices* and *alerts* carry account and
device identifiers that the
[audit article](/blog/engineering/audit-log-observability) already
treats as personal data.

## Where the model lives, and what triggers a review

A model that lives in a wiki is out of date by the second sprint. A
block platform has a better place for it: next to the contract, in the
same repository and the same pull requests. A model needs no tool, only
a small structured file:

```yaml
# proto/devices/v1/THREATS.yaml (illustrative)
block: devices
entry_points:
  - procedure: /devices.v1.DeviceService/ClaimDevice
    callers: [site_manager, account_admin]
    threats:
      - id: DEV-07
        stride: denial_of_service
        what: per-serial lockout lets anyone lock a buyer out of a device
        control: capped back-off per serial, throttle and alert per account
        test: TestClaimDevice_ThrottleNeverLocks
      - id: DEV-11
        stride: elevation_of_privilege
        what: claim before the buyer, from the sticker in the supply chain
        control: code inside packaging, claim notice, ReleaseDevice
        status: open
edges:
  - to: accounts.v1.SiteService/GetSite
    authority: caller, tenant propagated
    on_failure: fail closed
```

Two fields do most of the work. The `test` field links a threat to the
test that proves its control works. That answers the manifesto's
fourth question, "Did we do a good enough job?", with something a
machine can run; the article on testing the blocks covers it. The
`status: open` entries are the block's security backlog, kept in the
same place as the contract.

Reviews are triggered by the diff. A change that touches the attack
surface has a recognisable shape, and a CI check or a code-owners rule
can recognise it. On day one, the first three come from a single file,
as the next article shows. The last two matter once more than one team
works in the repository:

- **A new RPC or service** in a `.proto` file. `buf breaking` doesn't
  flag additions, because adding is compatible, so this needs its own
  check against the descriptors.
- **A new `Public` rule** in the policy table.
- **A new `NO_SIDE_EFFECTS` marking**, which removes a procedure from
  audit, as the audit article warned.
- **A new import of another block's generated client**, which is a new
  edge.
- **A new entry in the secrets inventory** from the
  [secrets article](/blog/engineering/secrets-configuration-keys).

Anything else, such as a new screen, a refactoring or a query change
inside a block, goes through ordinary review. That keeps threat
modelling small and frequent, instead of large and rare.

## What this gives you under the CRA and the SSDF

NIST's Secure Software Development Framework names the practice
directly. Task PW.1.1 reads: "Use forms of risk modeling – such as
threat modeling, attack modeling, or attack surface mapping – to help
assess the security risk for the software." The block model covers all
three: STRIDE per entry point, a tree per goal, and the `.proto` as the
surface map.

For products sold in the EU, the Cyber Resilience Act goes further. The
technical documentation must contain a cybersecurity risk assessment,
including how each requirement of Annex I, Part I applies. I go through
its contents point by point in the
[technical documentation](/blog/security/cra-technical-documentation)
article. Writing it is far easier when the analysis already exists per
block, versioned alongside the code. Each Annex I requirement
then points to the blocks and the threat entries that address it.

## From day one

- **One threat file per block**, next to its `.proto`, listing entry
  points, callers, threats with their controls, and edges.
- **One STRIDE pass per entry point**, done when the procedure is
  designed, before it is implemented.
- **An explicit list of open threats** in the same file, treated as the
  block's security backlog.
- **The edge questions for every cross-block call and event**: whose
  authority, whose tenant, what on failure, and who else can write.
- **One attack tree for each of the two or three highest-value goals**.
- **Review triggers for the first three diff patterns** above: a new
  RPC, a new `Public` rule and a new `NO_SIDE_EFFECTS` marking.
- **The privacy lens for the blocks that carry data about people.**

## Can wait

- **Review triggers on new cross-block imports and new secrets.** Wait
  until more than one team works in the repository, so that an edge or
  a secret can appear without its owner noticing.
- **A threat-modelling tool.** Wait until the text files stop being
  readable, for example once a block has more than a dozen entry points
  or there are many edges. The signal is reviewers who can no longer
  tell from the file what changed.
- **Linking every threat to a test, enforced by CI.** Start with the
  `test` field filled in by hand for the threats that matter. Enforce
  completeness when an auditor or a customer starts asking for
  traceability.
- **A full LINDDUN pass over every block.** Wait until a block other
  than *accounts* and *telemetry* starts carrying personal data, or until a data
  protection impact assessment is due.
- **An external penetration test.** Wait until before the first large
  customer, or before the product is placed on the EU market. The threat
  files tell the testers where to look, so the test costs less.
- **Quantified attack trees** with costs and probabilities on each leaf.
  Wait until you have to choose between expensive mitigations and need
  more than a ranking to decide.

The model has now reached the edge of the *devices* block: the firmware
it ships to devices, the key that signs it, and the pipeline that builds
it. The next article,
[The paved road](/blog/engineering/paved-road), follows it from commit
to release.
