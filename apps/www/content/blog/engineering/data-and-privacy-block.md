---
title: 'Data and privacy as a block: one annotation, five obligations'
seoTitle: 'Data and privacy as a block: classify once in the schema'
description: 'Classify personal data once, as a field option in the schema, and generate redaction, the data catalogue, export, retention and erasure from it. Cryptographic erasure with per-subject keys, ownership transfer, and analytics that stay pseudonymous.'
date: 2026-12-06
tags:
  - privacy by design
  - gdpr
  - data act
  - data minimisation
  - crypto-shredding
  - protobuf
  - secure by design
  - minimum scalable product
about:
  - name: General Data Protection Regulation, Regulation (EU) 2016/679
    url: https://eur-lex.europa.eu/eli/reg/2016/679/oj
    type: Legislation
    identifier: 'Regulation (EU) 2016/679'
mentions:
  - name: Data Act, Regulation (EU) 2023/2854
    url: https://eur-lex.europa.eu/eli/reg/2023/2854/oj
    type: Legislation
    identifier: 'Regulation (EU) 2023/2854'
  - name: 'EDPB Guidelines 4/2019 on Article 25, Data Protection by Design and by Default'
    url: https://www.edpb.europa.eu/sites/default/files/files/file1/edpb_guidelines_201904_dataprotection_by_design_and_by_default_v2.0_en.pdf
    type: CreativeWork
  - name: NIST SP 800-88 Rev. 2, Guidelines for Media Sanitization
    url: https://csrc.nist.gov/pubs/sp/800/88/r2/final
    type: CreativeWork
    identifier: 'NIST SP 800-88r2'
  - name: Protocol Buffers custom options
    url: https://protobuf.dev/programming-guides/proto2/#customoptions
    type: CreativeWork
---

**Key takeaways**

- Personal data is a property of **fields**, so classify it where fields
  are defined: as a custom option in the `.proto`. A test fails the build
  when a field has no class.
- One annotation then drives five obligations, each generated or
  enforced in one place:
  - redaction in logs;
  - the data catalogue;
  - export;
  - retention;
  - erasure.
- **Erase by destroying keys.** Seal personal fields under a key per
  person and telemetry under a key per tenant and period. Erasure then
  becomes deleting a key, and it also reaches the backups. It covers
  only what was sealed: every plaintext copy needs its own deletion
  path.
- **Ownership transfer is a data question too.** Every claim starts a new
  ownership epoch, and the device stamps its readings with it. Ingest
  drops readings from any other epoch, so a released device's history
  stays with its previous owner, and new readings go only to the new
  one.
- **Analytics read events, not people.** Analytics consume the outbox,
  with per-purpose pseudonyms and coarse times so that datasets are hard
  to join. Pseudonymised data is still personal data, and it is treated
  as such.

_Part of a series on building digital products as small platforms of
secure blocks. Start with
[the manifesto](/blog/engineering/minimum-scalable-product); the previous
article is
[Updates and lifecycle](/blog/engineering/updates-and-lifecycle)._

## Data that outlives the request

The [previous article](/blog/engineering/updates-and-lifecycle) followed
firmware and contracts across the years of a product's support period.
Data travels the same distance. The sensor claimed in the
[identity article](/blog/engineering/identity-and-authorization-block)
sends a reading every few minutes for as long as it runs. The site
manager who claimed it has an account with a name, an email address and
a phone number for alerts. All of it accumulates, and several laws say
something about each piece.

The obligations are familiar. The GDPR asks for data protection by
design (Article 25(1)), erasure (Article 17), portability (Article 20)
and storage limitation (Article 5(1)(e)). The Data Act has let users
request their product data since 12 September 2025. For connected
products placed on the market after 12 September 2026, it also requires
access by design: data available "by default, easily, securely, free of
charge", and directly accessible "where relevant and technically
feasible". I cover the Data Act side, and how it meets the CRA, in
[access by design](/blog/compliance/data-act-access-by-design). That
article's section on building it once lists what to build: a data
catalogue, one export interface, authorisation tied to ownership,
scoped grants, and tests.

This article is about *how* to build those in a block platform, so that
each one is generated rather than maintained by hand.

The starting point is the same as for the
[threat model](/blog/engineering/threat-model-the-blocks): the schema
already describes every piece of data the platform holds. What it does
not say yet is which of those pieces are about people.

## Classify in the schema

Protobuf lets you extend its own option messages. The
[language guide](https://protobuf.dev/programming-guides/proto2/#customoptions)
says: "Protobuf also allows you to define and use your own options", and
defining one is "simply a matter of extending those messages". A data
class is one such option, defined once for the whole platform:

```protobuf
// privacy/v1/options.proto
syntax = "proto3";
package privacy.v1;
import "google/protobuf/descriptor.proto";

enum DataClass {
  DATA_CLASS_UNSPECIFIED = 0;  // fails the build
  DATA_CLASS_OPERATIONAL = 1;  // about devices and sites, not people
  DATA_CLASS_PSEUDONYMOUS = 2; // an identifier: personal data, kept apart from names
  DATA_CLASS_PERSONAL = 3;     // identifies or describes a person
  DATA_CLASS_SECRET = 4;       // credentials and codes: never stored readable
}

extend google.protobuf.FieldOptions {
  DataClass data_class = 50100;
  uint32 field_retention_days = 50101;    // shorter than the message's
}
extend google.protobuf.MessageOptions {
  DataClass message_class = 50100;        // when the whole is more personal than its parts
  uint32 retention_days = 50101;
}
```

A message in the *accounts* block then states what each field is:

```protobuf
message Contact {
  string account_id = 1 [(privacy.v1.data_class) = DATA_CLASS_PSEUDONYMOUS];
  string email = 2 [(privacy.v1.data_class) = DATA_CLASS_PERSONAL, debug_redact = true];
  string phone = 3 [(privacy.v1.data_class) = DATA_CLASS_PERSONAL, debug_redact = true];
}
```

`debug_redact` is a standard protobuf option. In `descriptor.proto` it
reads: "Indicate that the field value should not be printed out when
using debug formats, e.g. when the field contains sensitive
credentials." The C++ runtime honours it in its debug output. The Go runtime, at the
time of writing, does not: a stray `%v` in a log line still prints the
email address. On Go, the logging interceptor has to do the redaction
itself, walking the message with `protoreflect` and blanking every field
marked `debug_redact` or classed as personal or secret. The walk
recurses: a field is redacted at the highest class of the field and of
everything nested in it, so a personal field inside an operational
wrapper is still blanked. Error details, which Connect carries as
messages, are redacted the same way. The custom option says *why* a
field is sensitive. `debug_redact` marks it for any tool that prints
it.

The classification is only as good as its coverage, and coverage is
something a build can check. The same descriptor walk that tests the
policy table in the
[identity article](/blog/engineering/identity-and-authorization-block)
can walk every field of every message in the product's packages, and
fail when one has `DATA_CLASS_UNSPECIFIED`. A new field then cannot be
merged until someone has decided what kind of data it holds. That
decision is cheap at design time, and hard to make years later for a
field nobody remembers adding.

A descriptor can only classify what it describes. So the test also
rejects `google.protobuf.Any`, `google.protobuf.Struct` and free-form
maps outside an allowlist of messages, because their contents have no
class. Free-text strings, such as a site's notes, default to personal,
because people type names into them. Logs that never pass through the
interceptor, such as load balancer access logs, database logs and crash
dumps, need their own rule: no request bodies, and a short, fixed
retention.

Two cautions keep the classes honest:

- **Pseudonymous is not anonymous.** Recital 26 of the GDPR is explicit:
  "Personal data which have undergone pseudonymisation, which could be
  attributed to a natural person by the use of additional information
  should be considered to be information on an identifiable natural
  person". `DATA_CLASS_PSEUDONYMOUS`
  exists so that rules can treat identifiers differently from names, not
  so that they can ignore them.
- **Telemetry can be personal even when no field is.** A temperature
  reading is operational data. A building's readings over time can show
  when people are present. The
  [threat-model article](/blog/engineering/threat-model-the-blocks)
  pointed to LINDDUN's "Linking" and "Detecting" for exactly this. The
  class of a message can be higher than the class of any of its fields,
  which is what `message_class` is for.

```tikz One field annotation driving five obligations.
% Alt: On the left, a field in the schema annotated with its data class, for example email marked personal with debug_redact. Arrows lead from it to five boxes on the right: redaction in logs and audit records; the data catalogue for the Data Act and the GDPR records of processing; export for Data Act access and GDPR portability; retention by message type, enforced by dropping time partitions; and erasure by destroying the subject's or tenant's key.
\begin{tikzpicture}[o/.style={box, text width=5.0cm, font=\footnotesize, anchor=west}]
  \node[hot, text width=3.2cm, font=\footnotesize, align=center] (f) at (0,0) {\texttt{email}\\\texttt{data\_class = PERSONAL}\\\texttt{debug\_redact = true}};
  \node[o] (a) at (3.3,2.7) {\textbf{Redaction}: logs, traces, audit allowlist};
  \node[o] (b) at (3.3,1.35) {\textbf{Catalogue}: Data Act information, GDPR records};
  \node[o] (c) at (3.3,0) {\textbf{Export}: Data Act access, GDPR portability};
  \node[o] (d) at (3.3,-1.35) {\textbf{Retention}: per message type, partitions dropped};
  \node[o] (e) at (3.3,-2.7) {\textbf{Erasure}: destroy the subject's or tenant's key};
  \foreach \x in {a,b,c,d,e}{\draw[flow] (f.east) -- (\x.west);}
\end{tikzpicture}
```

## Five obligations from one annotation

### Redaction

The [audit article](/blog/engineering/audit-log-observability) kept
personal data out of audit records with an allowlist of identifiers. The
data class makes that allowlist checkable. An `AuditEvent` may carry
`DATA_CLASS_OPERATIONAL` and `DATA_CLASS_PSEUDONYMOUS` fields within the
store's justified retention. A `DATA_CLASS_PERSONAL` field is allowed
only if it carries its own, shorter `field_retention_days` and is sealed
under a key that is destroyed when that period ends. That is exactly
the audit article's `source_ip`: personal data, kept for security events
only, sealed under a per-day key. The hash chain covers the ciphertext,
so destroying the day key ends the field's retention and the chain
still verifies. A test over the audit message's descriptor
enforces the rule, and the observability interceptor applies the same
rule to span attributes. The OWASP list of things that never go in a
log, which the audit article quoted, becomes a property the build
defends rather than a paragraph people are expected to remember.

### The catalogue

The Data Act article asks for a data catalogue per product: every
signal, with its format, frequency, retention and metadata. In a block
platform most of it already exists as descriptors. A generator walks
them and writes a table with each message, its fields and their
classes, the block that owns it, and the retention period from the
section below. Frequency and purpose need a human, so the generator
leaves those columns for the owning team, and fails when they are
empty. The same table feeds the GDPR records of processing, so the two
can no longer drift apart.

### Export

Export answers two rights with one mechanism. The GDPR's portability
right asks for data "in a structured, commonly used and machine-readable
format", for the personal data the user provided where processing rests
on consent or a contract. The export covers more than that minimum. The Data Act's Article 4(1) applies "Where data cannot be
directly accessed by the user from the connected product or related
service", and the data must then be made available "without undue
delay". Both are served by an
export procedure in each block that holds such data, built on what
already exists:

- **Scope** comes from tenancy. An export runs under the caller's
  tenant, through the same row-level security as every other query, so
  it cannot include another customer's rows.
- **Content** comes from the classes. The export includes the product
  data and the requester's own personal data. Other people's personal
  fields, such as a colleague's contact on a shared site, are excluded
  unless the requester's role covers them: Article 20(4) says the right
  "shall not adversely affect the rights and freedoms of others". It
  also excludes `DATA_CLASS_SECRET` fields, which hold credentials, not
  the user's data.
- **Format** comes from the contract. Protobuf's JSON mapping produces
  structured, machine-readable output, and the `.proto` files are its
  published schema.
- **Access** is treated as sensitive, because an export is a copy of
  everything. It requires re-authentication, notifies the account's
  verified contacts, and is rate-limited and audited. The file is
  delivered by a short-lived link, and expires.

Sharing with a third party, which Article 5 of the Data Act lets the
user request, is not an export sent onwards. It is a scoped, revocable
grant to an authenticated recipient.

Direct access from the device itself, when it is relevant and
technically feasible, is a separate design question. The Data Act
article covers it in
[direct or indirect access](/blog/compliance/data-act-access-by-design#direct-or-indirect-access).
It also covers the point the threat model would raise anyway: a new
access path is new
[attack surface](/blog/compliance/data-act-access-by-design#the-security-side-an-access-path-is-attack-surface).

### Retention

Storage limitation, in Article 5(1)(e) of the GDPR, allows keeping data
in identifiable form "for no longer than is necessary for the purposes
for which the personal data are processed". That is easiest to honour
when retention is a property of the data rather than a job someone
schedules. The `retention_days` message option puts the period next to
the definition, where the catalogue can read it.

Enforcement works best when it deletes in bulk. Telemetry, the largest
store, is written into partitions keyed by **retention class and event
day**: the day the reading was taken, not the day it arrived. Expiry
then drops a whole partition instead of deleting rows one by one. That
is cheap and easy to verify, and it leaves no half-deleted state. A
site whose customer has chosen a longer retention for a reason writes
into the partitions of the longer class, so a shared daily partition
never holds rows with different deadlines. A row older than its class
horizon, from a device that was offline for months, is rejected at
ingest rather than written into a partition already due to go.

Two cases need more than a dropped partition. Data under a legal hold
is copied to a separate held store, with its own access and its own end
date, so the hold never stops the drop. And a dropped partition still
sits in the backups. So telemetry is also sealed under a key per tenant
and period, destroyed when the period expires, which carries retention
into the backups too. Records whose lifetime does not follow time, such
as accounts, need erasure instead.

### Erasure

Where one of its grounds applies, Article 17 of the GDPR asks for
erasure "without undue delay". It is
the hardest of the five obligations, because data is copied: to
replicas, caches, exports, logs and, above all, backups. Deleting rows
from the primary database leaves the backups untouched, and restoring a
backup brings the erased data back. Rewriting every backup is rarely
practical.

The [secrets article](/blog/engineering/secrets-configuration-keys)
already introduced the tool that solves this, envelope encryption: a
new DEK for every write, wrapped by a KEK in the KMS, with the tenant
and record as associated data. That design alone does not make erasure
possible. The wrapped DEKs sit in the same rows as the ciphertext, so
every database backup holds both. As long as the KEK exists, a restore
can unwrap them again.

Erasure needs one more level of keys, owned by the thing to be erased.
NIST's media sanitisation guideline, SP 800-88 Revision 2, defines
**cryptographic erase** as "A purge sanitization technique in which key
sanitization is applied to one or more keys providing confidentiality
protections for the encrypted target data, making recovery of the
decrypted target data infeasible." That guideline is about storage
media, not data protection law. Under the GDPR, cryptographic erasure
is a strong technical measure for putting copies beyond use, not a
recognised legal equivalent of deletion. So record it in the erasure
procedure, and tell people what happens to their data in backups.

In a block platform the keys have these owners:

- **A key per person** for `DATA_CLASS_PERSONAL` fields. Each field is
  sealed under the key of the one person it is about. A record about
  several people, such as a site with two contacts, stores one sealed
  field per person.
- **A separate key for fields under a retention duty**, such as the
  name on an invoice that tax law requires keeping, which Article 17(3)
  exempts from erasure. Its schedule follows the duty, not the request.
- **A key per tenant and period** for telemetry, destroyed when the
  period expires, or with the tenant.

Telemetry that is personal only by inference, such as a building's
occupancy pattern, has no person's key to destroy. It is erased with the
tenant, or by the customer as controller, and the catalogue says which
applies.

Each of these keys wraps the per-write DEKs of its subject, and is
itself wrapped by the KEK in the KMS. The keys live in a small, separate
key store, not in the rows they protect. Destroying a person's key
leaves their email address and phone number in every database backup as
ciphertext whose DEK can no longer be unwrapped. Destroying a tenant's
period key does the same for a whole period of readings at once.

The associated data grows by two parts as well. It is the tenant, the
subject, the record and the field, so that an email ciphertext cannot be
copied into the phone field, or into another person's record, and still
decrypt:

```go
// sealField encrypts one field under a fresh DEK and wraps the DEK with
// the subject's key. Destroying subjectKey erases every field sealed
// under it, including the copies in database backups.
func sealField(subjectKey []byte, tenant, subject, record, field string,
	plaintext []byte) (ciphertext, wrappedDEK []byte, err error) {
	aad := []byte(tenant + "\x00" + subject + "\x00" + record + "\x00" + field)
	dek := make([]byte, 32)
	if _, err := rand.Read(dek); err != nil {
		return nil, nil, err
	}
	if ciphertext, err = gcmSeal(dek, plaintext, aad); err != nil {
		return nil, nil, err
	}
	wrappedDEK, err = gcmSeal(subjectKey, dek, aad)
	return ciphertext, wrappedDEK, err
}

func gcmSeal(key, plaintext, aad []byte) ([]byte, error) {
	block, err := aes.NewCipher(key)
	if err != nil {
		return nil, err
	}
	gcm, err := cipher.NewGCM(block)
	if err != nil {
		return nil, err
	}
	nonce := make([]byte, gcm.NonceSize())
	if _, err := rand.Read(nonce); err != nil {
		return nil, err
	}
	return gcm.Seal(nonce, nonce, plaintext, aad), nil
}
```

The associated data has limits. It does not stop an older value of the
same field, in the same record, being restored over the current one,
because both decrypt. And moving a record to another tenant means
sealing it again, under the new associated data.

Four details decide whether erasure by key holds:

- **Erasure covers only what was sealed.** A plaintext copy made after
  decryption needs its own deletion path: search indexes and the blind
  index used for login, caches, outbox and event payloads,
  notification-provider logs, delivered exports, spans and load balancer
  logs, analytics and aggregates. The catalogue lists each one with how
  it is erased. A personal field may be persisted only sealed, and the
  descriptor test enforces it for the block's own stores.
- **Every copy of the key must go.** That includes the cached plaintext
  keys that the secrets article allowed for performance. Erasure is
  complete when the cache's time-to-live has passed, so that TTL becomes
  part of the erasure guarantee, and should be short. Where a KMS
  schedules key deletion, its waiting period counts against the
  deadline too.
- **A restore must not bring keys back.** The key store's WAL archives
  and replicas count as backups. The store keeps an erasure journal,
  apart from its backups: the IDs of subjects whose keys were destroyed,
  never the keys. After any restore, the journal is replayed before the
  store serves a request. Key-store backups can then be kept as long as
  disaster recovery needs, and restores are tested, replay included.
- **Pseudonymous identifiers remain.** Audit records keep the account ID
  after the person is erased, because the record of who did what has a
  purpose of its own. Under Recital 26 that ID is still personal data,
  so the retention decided for the audit store still has to be
  justified for it.

## Ownership changes hands

Data protection has a time dimension that the tenancy model handles well
if it was designed for it. The
[threat-model article](/blog/engineering/threat-model-the-blocks)
introduced `ReleaseDevice`. When account A releases a sensor, it goes
back to the unowned pool, and account B can claim it. The question is
whose data the sensor's past readings are.

Records carry their tenant, as the identity article required, but that
is not enough. The tenant is decided at ingest, from the device's
current owner. A reading taken under A and delivered after B's claim,
by a device that was offline and buffering, would land in B's tenant.
Each reading has to carry the claim it was taken under:

- **Every claim starts a new ownership epoch.** The device receives it
  with the claim, and stamps every reading with it.
- **Ingest checks the epoch.** A reading whose epoch is not the current
  claim's is dropped, and so is any reading from an unclaimed device.
- **Release resets what is keyed by device.** Aggregates, baselines and
  caches keyed by the device ID are reset, so B's alerts are not built
  on A's history.
- **Release reaches the device and its credentials.** The device wipes
  its local history, and the previous owner's direct-access credentials
  are revoked.

Readings taken while A owned the device stay in A's tenant until A's
retention period or erasure removes them, and row-level security never
shows them to B.

Dropping stale epochs has a cost: readings still buffered on the device
when A releases it are lost to A. Filing them under A instead would be
worse. A device that has not yet heard of its release keeps stamping A's
epoch, possibly already in the new owner's building, and those readings
would leak to A. The cost is kept small by asking the device to flush
its buffer before release completes, when it is online.

The Data Act article names this case, resale and transfer, as the
moment a previous owner's access must end. In a block platform that is
part of the release procedure, not something someone has to remember.
The epoch ends A's access to new readings, and release revokes the
rest.

## Telemetry: minimal by default

The telemetry block carries the data most likely to become personal
through inference, so it is where "by default" matters most. The EDPB's
guidelines on Article 25, in paragraph 43, say: "The measures must by
default be appropriate to ensure that only personal data which are
necessary for each specific purpose of processing are being processed."

For telemetry, "by default" is a setting with a value, and the value is
a design decision:

- **Resolution.** Store readings at the resolution the product needs
  for its alerts. Finer resolution becomes a per-site setting that a
  customer turns on for a reason.
- **Retention.** The shortest period the product's features need, with
  longer periods as an explicit choice. The retention option from
  above makes the default visible in the schema.
- **Location.** A sensor's precise location is not needed if the site is
  known. Store the site, not coordinates.

Each of these is also a security measure. Data that was never collected
cannot leak, and Annex I, Part I, point 2(g) of the CRA also requires
data minimisation, where the risk assessment makes it applicable. I cover the point in the
[Annex I reference](/blog/security/cra-annex-i-requirements).

## Analytics by design

Product analytics are where good intentions most often meet a
third-party script. A block platform has a better source: the outbox. The
events the identity article introduced, such as `DeviceClaimed`, already
describe what happened, with an actor and a time. An analytics consumer
reads them like any other consumer, so the product learns how it is used
without an SDK on the phone.

Two rules keep this pseudonymous:

- **A separate identifier per purpose.** The consumer does not see the
  account ID. It sees an HMAC of it under a key that belongs to the
  analytics purpose, held in the KMS like the claim-code key in
  the [secrets article](/blog/engineering/secrets-configuration-keys).
  This is pseudonymisation as Article 4(5) of the GDPR defines it: data
  that "can no longer be attributed to a specific data subject without
  the use of additional information", "provided that such additional
  information is kept separately". The key is the additional
  information, and it lives elsewhere. Datasets made for different
  purposes use different keys, so the identifier cannot join them.
  Other fields still can: a device or site ID and an exact time match
  across datasets as well as an account ID does. So analytics events
  carry coarse times and a per-purpose pseudonym for the device too.
  When a person is erased, their analytics rows are deleted as well, or
  the purpose key is rotated on a schedule, so that once an old key is
  destroyed, its rows can no longer be linked to an account.
- **Only operational and pseudonymous fields.** The data classes decide
  what an analytics event may contain, enforced by the same descriptor
  test as for audit records.

Analytics that run in the app itself are a separate case. The ePrivacy
Directive, in Article 5(3), allows "the storing of information, or the
gaining of access to information already stored, in the terminal
equipment" only with consent, with narrow exemptions. For analytics the
relevant one is storage that is "strictly necessary" for a service the
user explicitly requested. An analytics identifier stored
on the phone usually falls on the consent side. Consent then becomes
data in the *accounts* block, and the analytics consumer drops events
from accounts without it. Server-side events still need a legal basis
under the GDPR. Pseudonymisation reduces the risk, but it does not
remove that requirement.

## From day one

- **A `data_class` option on every field**, with a test that fails on
  unclassified fields and on `Any`, `Struct` and free-form maps outside
  an allowlist, free text treated as personal, and `debug_redact` on
  personal and secret ones.
- **Recursive redaction** at the highest nested class, error details
  included, and a separate rule for infrastructure logs.
- **The audit and analytics allowlists checked against the classes**,
  with personal fields only sealed under their own shorter
  `field_retention_days`, and none in analytics.
- **Ownership epochs**: each claim starts one, devices stamp readings
  with it, and ingest drops other epochs and unclaimed devices. Release
  resets device-keyed state, wipes the device's local history and
  revokes the previous owner's direct access.
- **A key per person for personal fields, a separate key for fields
  under a retention duty, and a key per tenant and period for
  telemetry**, in a separate key store with an erasure journal replayed
  after any restore, wrapping the per-write DEKs, and with a short cache
  lifetime for plaintext keys.
- **Personal fields persisted only sealed**, and a deletion path in the
  catalogue for every plaintext copy.
- **A documented decision on direct access** for every product placed
  on the EU market after 12 September 2026: whether it is relevant and
  technically feasible, and why.
- **Retention as a schema option**, with telemetry partitioned by
  retention class and event day, late rows rejected at ingest, and
  legal holds in a separate held copy.
- **One export procedure per block** that holds user data, scoped by
  tenancy, filtered by class and by whose data it is, behind
  re-authentication, with notified contacts, rate limits, audit and
  expiring links.
- **Analytics events with coarse times** and per-purpose pseudonyms for
  accounts and devices.
- **Minimal telemetry defaults**: resolution, retention and location.

## Can wait

- **A generated catalogue with every column filled.** Start with the
  generated fields and classes. Complete purpose and frequency before
  the first enterprise customer or the first records-of-processing
  review.
- **Building a device-side direct access path**, where the documented
  assessment says it is not yet relevant or technically feasible. The
  signal is a product generation whose hardware changes that answer.
  The Data Act article covers how to decide.
- **Consent management beyond a single flag.** Wait until there is more
  than one optional purpose, or until the app embeds a third party that
  stores identifiers on the device.
- **Per-field key hierarchies** finer than per person, per retention
  duty and per tenant period. Wait until a specific field needs a
  different access rule from the rest of the person's data.
- **Differential privacy or k-anonymity in analytics.** Wait until
  analytics are shared outside the company, or until datasets are small
  enough that pseudonymous records could identify individuals.

The data, the contracts, the keys and the pipeline are now all blocks
with an owner and a contract. The
[last article](/blog/engineering/from-blocks-to-platform) asks what they
add up to, and how to get there from a system that was not built this
way.
