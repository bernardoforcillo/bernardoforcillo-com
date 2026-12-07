---
title: 'Finding the blocks: domain boundaries for a minimum scalable product'
seoTitle: 'Finding the blocks: domain boundaries that survive growth'
description: 'How to tell a building block from a feature, where to draw boundaries before the product exists, and which blocks a new product needs on day one.'
date: 2026-12-05
tags:
  - minimum scalable product
  - domain boundaries
  - bounded context
  - platform engineering
  - software architecture
  - secure by design
mentions:
  - name: How Do Committees Invent? (Melvin E. Conway, 1968)
    url: https://www.melconway.com/Home/Committees_Paper.html
    type: CreativeWork
---

**Key takeaways**

- A **block** is a domain concept that owns its data and rules and exposes
  a small contract. A **feature** is something a user does, assembled from
  blocks. Most things in a product are features.
- Find blocks in the domain's nouns and the rules that protect them, not in
  the screens or the database tables.
- Something earns being a block when it passes at least one of three tests:
  two or more features being built now need it, it carries a security or
  compliance property, or getting its boundary wrong later would be
  expensive.
- Before product–market fit, the boundaries are guesses. A wrong one is
  expensive to move once clients depend on it, so keep the first
  contracts few and narrow.
- Security blocks are found the same way, and they almost always pass the
  second test on day one.
- A new product usually needs **three to six** blocks at the start. Fewer
  means the boundaries are hiding inside a tangle. More means you are
  planning a platform instead of building a product.

_Part of a series on building digital products as small platforms of
secure blocks. Start with
[the manifesto](/blog/engineering/minimum-scalable-product)._

## A block, a feature, or neither

The [first article](/blog/engineering/minimum-scalable-product) argued for
building a product as a few blocks that features are assembled from. That
raises the obvious practical question: before the product exists, how do
you know what the blocks are?

Start with the difference between the two words.

A **block** is a domain concept with a boundary. It owns some data, enforces
the rules that keep that data valid, and exposes a small set of operations
through a contract. Nobody outside the block reads its tables or reaches
into its internals. *Devices* is a block: it knows which devices exist, who
they belong to, what state they are in and which transitions between states
are allowed.

A **feature** is something a user can do: "register a new device", "see
last week's readings", "get an alert when the battery is low". A feature
usually touches several blocks and owns very little of its own. It is
mostly wiring and presentation.

Most things in a product are features, and that is how it should be.
Features change often, because they are where you learn what users want.
Blocks change rarely, because they encode what the business *is*. The value
of the distinction is that you can change features cheaply precisely
because the blocks underneath them stay put.

That assumes you know what the business is. Before product–market fit,
you don't: the business is the unknown the features are probing. The
first blocks are therefore guesses, and the rest of this article is about
making guesses that are cheap to be wrong about.

There is also a third category: things that are neither, yet. A reporting
module, a recommendation engine, a billing integration. They may become
blocks one day. On day one they are usually either a feature or something
that can wait.

## Start from the domain's nouns and verbs

The most reliable way to find candidate blocks is to describe the business
in plain sentences and look at the nouns that carry rules.

Take a sentence like: *"An account registers devices; each device sends
readings; when a reading crosses a threshold the account's users get an
alert."* The nouns are account, device, reading, threshold, user and alert.
Now ask of each noun: what rules protect it?

- An **account** has an owner, members with roles, and a rule that data
  never leaks between accounts.
- A **device** has an identity that must be provisioned securely, an owner
  account, and a lifecycle: unclaimed, claimed, active, retired.
- A **reading** has to be attributed to exactly one device and must not be
  altered after it arrives.
- A **threshold** is configuration on a device, owned by an account.
- An **alert** has a lifecycle (raised, acknowledged, resolved) and a
  delivery that must happen at least once.

Nouns with real rules and a lifecycle are candidate blocks: accounts,
devices, readings (call it *telemetry*), alerts. Nouns that are just
attributes of another noun fold into it: a threshold is part of the device's
configuration or of the alerting rules, not a block of its own.

The verbs tell you which features you will assemble: *register*, *send*,
*cross*, *notify*. Each verb usually spans more than one block, which is a
useful sanity check. If every verb lives inside one block, either the block
is too big or the domain really is that small.

Two traps are worth naming.

**Screens are not blocks.** A "dashboard" is a feature that reads from
several blocks. Building a dashboard service that owns its own copy of
devices and readings is how the same data ends up with three different
truths.

**Tables are not blocks.** A database schema designed first tends to
produce blocks that mirror tables: a block per table, with every feature
joining across them. The boundary that matters is the one around the
*rules*, and one rule often spans several tables.

## Boundaries that survive growth

A boundary is good when changes tend to stay inside it. A boundary is bad
when every feature has to change several blocks in lockstep, or when two
blocks call each other back and forth to complete one operation.

Melvin Conway observed in 1968 that organisations "are constrained to
produce designs which are copies of the communication structures of these
organizations". It is usually read as a warning, but it is also a design
tool. On day one the whole product is built by one small team, and any
boundary works socially. A year later there may be three teams. If the
blocks were drawn around coherent domain concepts, each team can own a few
of them. If they were drawn around screens or tables, every team needs to
change every block, and the organisation will slowly redraw the boundaries
to match how people actually talk.

Some practical signals that a boundary is in the right place:

- **You can describe the block in one sentence** without the word "and"
  doing heavy lifting. "Devices knows which devices exist, who owns them
  and what state they are in" is fine. "Devices and billing and
  notifications" is three blocks or none.
- **Its data has one writer.** Other blocks may read through its contract,
  but only the block itself changes its data.
- **Its contract is smaller than its implementation.** A block whose API
  exposes every column it stores is a table with a network hop, not a
  block.
- **Most features touch it through two or three operations**, not a dozen.

And some signals that it isn't:

- Two blocks are always released together.
- A single user action needs a chain of calls back and forth between the
  same two blocks.
- A "shared" table is written by more than one block.
- The contract keeps growing operations named after screens
  (`GetDashboardData`, `GetSettingsPageInfo`).

None of this needs to be perfect on day one. Boundaries can move. They move
cheaply while the contracts have one or two consumers, and expensively once
a device fleet, a mobile app on old versions and a partner integration all
depend on them. That asymmetry is the whole reason to get the main lines
roughly right early.

It is worth pricing a wrong boundary. Moving an operation from one block's
service to another's has no compatible path: the procedure's name includes
its package and service, so to clients it is a new operation. The move
needs the operation in the new place, both versions served side by side,
and a migration of every client before the old one can go. The cheapest
defence is to keep the early contracts few and narrow, with only the
operations the current features call.

## The test for a block

Not every candidate deserves to be a block at the start. Making something
a block costs a contract, a boundary to maintain and some indirection. The
cost is small, but it is not zero, and paying it for everything is how a
minimum scalable product turns into the over-engineered platform it was
supposed to avoid.

A candidate earns being a block on day one when it passes **at least one**
of three tests:

1. **Reuse.** Two or more features you are building now need it. Features
   you expect to build later do not count: before product–market fit, the
   roadmap is a guess too. One feature is not enough: a concept used by
   one feature is that feature's implementation detail.
2. **A security or compliance property.** It enforces something that must
   hold everywhere: who may do what, data separation between customers,
   integrity of a record, retention of a log. These must not be
   re-implemented per feature, because each re-implementation is a chance
   to get it wrong.
3. **Expensive to change later.** Its boundary will be baked into things
   you don't control: devices in the field, published mobile apps, partner
   integrations, regulatory documentation. Once those exist, moving the
   boundary means a migration across every one of them.

If a candidate passes none of the three, it is a feature for now. Write it
as a feature, inside whichever block it fits best or as wiring between
blocks, and revisit when a second feature needs the same thing.

## Security blocks are found the same way

Security concerns go through exactly the same test, and they pass it
almost every time, on the second criterion if not the first.

- **Identity and authorization.** Every feature needs to know who is
  calling and whether they are allowed to. It is reused by everything and
  carries the most important security property in the product. It is a
  block from the first commit.
- **Tenancy**, meaning the guarantee that one customer never sees another's
  data. It is often part of the identity block or the accounts block, but
  it has to have *one* home. A tenancy check written into each query is a
  tenancy bug waiting for a new query.
- **Audit.** "Who changed what, and when" is needed by support, by security
  investigations and, for many products, by regulation. It is a property of
  every state-changing operation, so it belongs in shared infrastructure,
  not in features.
- **Device identity**, for connected products. How a device proves who it
  is, and how that identity is issued and revoked, will be burned into
  hardware and firmware that are hard to change. It passes the third test
  on day one.

What the security blocks have in common is that they sit *across* the
domain blocks rather than beside them. Every call into *devices*,
*telemetry* or *alerts* passes through identity, authorization and audit on
the way in. That is why the contract matters so much, and why the next two
articles are about it: a uniform contract is what makes it possible to put
the same security checks in front of every block without writing them into
every block.

## A worked example

Here is a hypothetical product, to make the test concrete: a company makes
connected sensors that customers install in buildings. The sensors send
readings to a cloud back end. Customers use a web app and a mobile app to
see readings and receive alerts, and the company pushes firmware updates.

The first release has three features:

- a customer claims a new sensor and assigns it to a site;
- a customer sees each sensor's readings for the last thirty days;
- a customer gets a notification when a reading crosses a threshold.

Applying the test gives five blocks on day one:

| Block | Why it is a block on day one |
|-------|-----------------------------|
| **Identity** (users, sessions, roles, authorization rules) | Every feature uses it; carries authorization and tenancy |
| **Accounts** (customers, sites, membership) | Used by all three features; owns the tenancy boundary |
| **Devices** (registry, claiming, lifecycle, device credentials) | Used by all three features; device identity is expensive to change once sensors ship |
| **Telemetry** (ingest, storage, queries over readings) | Used by readings and alerts; integrity of readings matters |
| **Alerts** (rules, raised alerts, delivery) | Used by one feature today, but its lifecycle and at-least-once delivery reach the published mobile app, which makes the boundary expensive to move |

And several candidates that are **not** blocks yet:

- **Firmware update rollout.** The security-critical part of updates,
  meaning the signing keys and the device's check of each update's
  signature, *is* day-one work and belongs with device identity in the
  *devices* block. What can wait is rollout as a product feature: in the
  first release, a small, well-secured pipeline can push updates outside
  the product's API. Rollout becomes a block when customers need to see or
  control it. (The series has a whole article on updates.)
- **Billing.** One plan, invoiced by hand, is a feature at most. It becomes
  a block when pricing depends on usage the other blocks measure.
- **Reports.** Exports from the readings screen are a feature over
  *telemetry*. They become a block if they get their own schedules,
  storage and access rules.
- **Analytics on product usage.** It is real, but it is a concern of its
  own with privacy rules attached, covered later in the series in "Data
  and privacy as a block".

```tikz The worked example: three features assembled from five blocks.
% Alt: Three features across the top: claim a sensor, see readings, get alerts. Below them four domain blocks: accounts, devices, telemetry, alerts. Claim a sensor uses accounts and devices; see readings uses accounts, devices and telemetry; get alerts uses devices, telemetry and alerts. Underneath all four domain blocks runs a highlighted identity block, labelled "identity, authorization, tenancy, audit: every call passes through".
\begin{tikzpicture}[ft/.style={box, text width=2.2cm, font=\footnotesize}, bl/.style={box, text width=1.7cm, font=\footnotesize}]
  \node[ft] (f1) at (0.6,2.6) {claim a sensor};
  \node[ft] (f2) at (4.0,2.6) {see readings};
  \node[ft] (f3) at (7.4,2.6) {get alerts};
  \node[bl] (acc) at (0,0.9) {accounts};
  \node[bl] (dev) at (2.6,0.9) {devices};
  \node[bl] (tel) at (5.2,0.9) {telemetry};
  \node[bl] (alr) at (7.8,0.9) {alerts};
  \foreach \f/\b in {f1/acc, f1/dev, f2/acc, f2/dev, f2/tel, f3/dev, f3/tel, f3/alr}{\draw[flow] (\f) -- (\b);}
  \node[hot, text width=9.2cm, font=\scriptsize] at (3.9,-0.3) {identity, authorization, tenancy, audit: every call passes through};
\end{tikzpicture}
```

Five blocks for three features looks like a lot. Look at it from the other
direction, though: if the next features turn out to be alert
escalations, a site-level summary and a partner integration that reads
telemetry, they are almost entirely assembly. If they turn out to be
something else, the blocks were still justified by the first three. The MVP version of this product
would have written each of those features from scratch, along with its own
tenancy check.

## From day one

- **A one-sentence description and an owner for each block.** Write it down
  in the repository, next to the contract.
- **Three to six blocks**, chosen by the three tests: reuse by features
  being built now, a security property, or a boundary that is expensive
  to move.
- **Narrow first contracts**: only the operations the current features
  call. Every extra operation is one more thing to migrate if the
  boundary turns out wrong.
- **Identity, authorization and tenancy in one place.** Treat them as a
  block, not as checks inside other blocks.
- **One writer per piece of data.** Other blocks read through the contract.
- **Device identity**, if the product has devices. It ships in hardware and
  is the hardest boundary to change later.

## Can wait

- **Splitting a block in two.** Wait until the two halves change for
  different reasons and at different rates. The signal is a block whose
  contract has two unrelated groups of operations used by different
  features.
- **Blocks for things only one feature needs.** Wait for the second
  feature. The signal is copying code from the first one.
- **Billing, reporting and similar back-office concerns.** Wait until they
  depend on data from several blocks or carry their own rules. The signal
  is manual work that grows with the number of customers.
- **A formal domain model or a modelling workshop.** Wait until the team
  disagrees about what a word means. Until then, a table like the one above
  is enough.
- **Separate databases per block.** Wait until a block's storage needs
  clearly differ, for example time-series readings vs relational accounts.
  One database with strict single-writer ownership gets you most of the
  benefit.

The next article turns each block's boundary into a concrete,
machine-checked contract:
[Protobuf and Connect](/blog/engineering/protobuf-connect-contracts).
