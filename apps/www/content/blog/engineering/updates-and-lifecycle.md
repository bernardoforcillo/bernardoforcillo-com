---
title: 'Updates and lifecycle: firmware, contracts and the years in between'
seoTitle: 'Updates and lifecycle: signed manifests, rollouts, deprecation'
description: 'Firmware and contracts both outlive the release that shipped them. A signed manifest as protobuf bytes, deterministic rollout cohorts with a canary and a control, and a deprecation policy that removes an RPC only when the last caller and the support period allow it.'
date: 2026-12-06
tags:
  - firmware updates
  - api versioning
  - deprecation
  - suit
  - support period
  - secure by design
  - minimum scalable product
about:
  - name: 'RFC 9019, A Firmware Update Architecture for Internet of Things'
    url: https://www.rfc-editor.org/rfc/rfc9019.html
    type: CreativeWork
    identifier: 'RFC 9019'
mentions:
  - name: 'RFC 9124, A Manifest Information Model for Firmware Updates in Internet of Things (IoT) Devices'
    url: https://www.rfc-editor.org/rfc/rfc9124.html
    type: CreativeWork
    identifier: 'RFC 9124'
  - name: The Update Framework
    url: https://theupdateframework.io/
    type: Thing
  - name: 'AIP-185, API Versioning'
    url: https://google.aip.dev/185
    type: CreativeWork
  - name: 'RFC 9745, The Deprecation HTTP Response Header Field'
    url: https://www.rfc-editor.org/rfc/rfc9745.html
    type: CreativeWork
    identifier: 'RFC 9745'
  - name: ETSI EN 303 645
    url: https://www.etsi.org/deliver/etsi_en/303600_303699/303645/03.01.03_60/en_303645v030103p.pdf
    type: CreativeWork
    identifier: 'ETSI EN 303 645 V3.1.3'
  - name: Cyber Resilience Act, Regulation (EU) 2024/2847
    url: https://eur-lex.europa.eu/eli/reg/2024/2847/oj
    type: Legislation
    identifier: 'Regulation (EU) 2024/2847'
---

**Key takeaways**

- Two things outlive the release that shipped them: the **firmware** on
  devices in the field, and the **contracts** those devices and old app
  versions call. Both need a lifecycle designed on day one.
- **Sign the manifest's bytes, not the message.** Protobuf serialization
  "is not (and cannot be) canonical", so the manifest travels as the
  exact bytes that were signed. The device verifies them before it parses
  them.
- Add a **format version** to the manifest, and reject anything newer or
  with fields the device does not know. Otherwise an old device silently
  ignores a security field it doesn't know.
- Rollout becomes a block when customers need to see or control it.
  Assign devices to cohorts **deterministically**. Compare the canary
  with a control, and stop on install failures.
- In protobuf, `deprecated` "has no actual effect" in most languages.
  The platform gives it one: a `Deprecation` header, a call count per
  procedure and client version, and a lint against new uses.
- Remove an RPC only when three conditions meet: the last caller is
  gone, no supported firmware uses it, and the
  [support period](/blog/compliance/cra-support-period) of the products
  that called it has ended. The update path itself is exempt: it stays
  for the support period plus the longest expected shelf life.

_Part of a series on building digital products as small platforms of
secure blocks. Start with
[the manifesto](/blog/engineering/minimum-scalable-product); the previous
article is
[Testing the blocks](/blog/engineering/testing-the-blocks)._

## Two things that age

The series so far has treated time lightly. A request arrives, is
checked, does its work and leaves a record. A change is tested, built,
signed and deployed. Each of these takes seconds or minutes.

A connected product lives for years. The sensor claimed in the
[identity article](/blog/engineering/identity-and-authorization-block)
will run firmware built today long after the team that built it has
moved on to version five. The mobile app that called `ClaimDevice` will
still be installed on phones that never update it. Both keep calling the
platform, and the platform has to keep answering them correctly, for
as long as the product is supported.

This article is about those two things that age: the firmware on
devices, and the contracts that old firmware and old apps depend on.
They are usually treated as separate problems, owned by separate teams.
In a block platform they are one problem. Which firmware versions are
still alive decides which contract versions must stay, and the support
period decides how long both last.

The update chain itself has a reference design. ENISA's advisory, which
I walk through in [CRA secure updates](/blog/security/cra-secure-updates),
splits it into seven steps. They run from build to status reporting,
with A/B slots, anti-rollback state and staged rollout. This article
does not repeat that design. It adds what a block platform changes about
it: the manifest as a contract, rollout as a block, and the contracts
behind the update.

## Day one: the device's check, not the rollout

[Finding the blocks](/blog/engineering/finding-the-blocks) drew the line
early. The security-critical part of updates is day-one work and
belongs with device identity in the *devices* block: the signing keys,
and the device's check of each update. Rollout as a product feature can
wait.

The standards draw the same line. ETSI EN 303 645, the baseline for
consumer IoT, says in provision 5.3-10: "Where updates are delivered
over a network interface, the consumer IoT device shall verify the
authenticity and integrity of each update via a trust relationship."
RFC 9019, the IETF's architecture for firmware updates on constrained
devices, says the same from the device's side: "To accept an update, a
device needs to verify the signature covering the manifest."

The [paved road's firmware lane](/blog/engineering/paved-road) already
has one approved workflow and one HSM-backed key for signing firmware,
and a root key on every device that authorises it. This
article makes one refinement. What the release job signs is not the
image itself but a **manifest**, which RFC 9019 describes as "metadata
about the firmware image": what it is, which hardware it is for, its
digest, and whether it is newer than what the device has. Because the
manifest binds the image's digest, signing the manifest signs the image.

## The manifest is a contract, signed as bytes

In a platform where every interface is a protobuf contract, the
manifest should be one too. It is versioned and checked by
`buf breaking` like any other, and generated for the device's language.
But one property of protobuf changes how it must be signed.

Protobuf's documentation is blunt: "Protobuf serialization is not (and
cannot be) canonical." The same message can serialize to different
bytes after a schema change, a library update or a different build
flag. The documentation adds that "hashes of serialized protos are
fragile and not stable across time or space". A signature computed over
a message, re-serialized by the device before verifying, can fail on a
perfectly valid update, or worse, be checked against bytes that differ
from what was signed.

The fix is to never re-serialize. The signed manifest carries the
manifest as opaque bytes, exactly as the release job signed them:

```protobuf
message SignedManifest {
  bytes manifest = 1;   // a serialized Manifest: the exact bytes signed
  bytes signature = 2;  // ES256 over "fw-manifest-v1\0" || manifest, raw R||S
  string key_id = 3;
}

message Manifest {
  uint32 format_version = 1;     // the device rejects formats it doesn't know
  uint64 sequence_number = 2;    // monotonic, never reused
  string hardware_class = 3;
  bytes image_sha256 = 4;
  uint64 image_size = 5;
  google.protobuf.Timestamp expires_at = 6;
  bool security_only = 7;
}
```

Two fields need explaining.

**`sequence_number`** is the anti-rollback mechanism, and RFC 9124 names
it as a requirement, REQ.SEC.SEQUENCE: "manifests MUST contain
monotonically increasing sequence numbers", and "Devices must reject
manifests with sequence numbers smaller than any onboard sequence
number." The threat it answers, THREAT.IMG.EXPIRED, is "an old, but
valid, manifest with an old, but valid, firmware image". The signature
cannot help here, because the old manifest *was* signed. Rolling back on
purpose stays possible. A new manifest for the old image, with a higher
sequence number, is a new release.

**`format_version`** answers a problem specific to protobuf. Old
firmware parsing a newer manifest ignores the fields it does not know.
That is the compatibility property the
[contracts article](/blog/engineering/protobuf-connect-contracts)
praised, and here it is a hazard. Say a later manifest adds a field
that restricts an image to devices with a certain bootloader. An old
device would install the image anyway, because to it the restriction
does not exist. The device must therefore refuse any manifest whose
format version is higher than the one it was built to understand.
Unknown fields are safe to ignore in a telemetry message. In a security
decision they are not. So the device also refuses any verified manifest
that decodes with unknown fields, and security does not depend on
someone remembering to bump the version. `GetUnknown` only looks at the
message it is called on, so the check has to cover every nested message
that carries a security field, not just the top level.

Refusing newer formats must not cut a device off from security fixes.
The device reports the highest manifest format it supports in
`CheckForUpdate`. The release job signs a manifest in every format still
reported by a supported device, down to the oldest, and the platform
serves each device the newest one it accepts. A release is signed in an
old format only if everything the device must check can be said in it.

The order of the checks matters as much as the checks. The device
parses only the three-field envelope, verifies the signature over the
manifest's raw bytes, and only then decodes the manifest itself. The
parser that handles the richer message never sees unauthenticated
input:

```go
// manifestContext separates manifest signatures from anything else the
// firmware keys could be made to sign.
const manifestContext = "fw-manifest-v1\x00"

func acceptManifest(sm *SignedManifest, ring *FirmwareKeyRing, st DeviceState, now time.Time) (*Manifest, error) {
	if st.OnTrial {
		return nil, errors.New("an update is still on trial")
	}
	h := sha256.New()
	h.Write([]byte(manifestContext))
	h.Write(sm.GetManifest())
	if !ring.Verify(PurposeManifest, sm.GetKeyId(), h.Sum(nil), sm.GetSignature()) {
		return nil, errors.New("signature")
	}
	m, err := decodeManifest(sm.GetManifest()) // generated code, after verification only
	if err != nil {
		return nil, err
	}
	switch {
	case m.GetFormatVersion() > supportedFormat:
		return nil, errors.New("manifest format newer than this firmware")
	case len(m.ProtoReflect().GetUnknown()) > 0:
		return nil, errors.New("manifest has fields this firmware does not know")
	case m.GetHardwareClass() != st.HardwareClass:
		return nil, errors.New("wrong hardware")
	case m.GetSequenceNumber() <= st.Sequence:
		return nil, errors.New("not newer than installed")
	case m.GetExpiresAt() == nil:
		return nil, errors.New("manifest without expiry")
	case st.ClockTrusted && now.After(m.GetExpiresAt().AsTime()):
		return nil, errors.New("expired")
	}
	return m, nil
}
```

The signature check is the
[secrets article](/blog/engineering/secrets-configuration-keys)'s key
ring, looked up by the manifest's `key_id`, with the same raw R‖S
verification. On the device the ring holds only firmware keys, each
tagged with its purpose, and `Verify` refuses a key whose purpose does
not match. The signature covers a fixed prefix followed by the manifest
bytes, so a signature the same key made for any other purpose can never
pass as a manifest. The release job signs the same prefix.

The sequence check also rejects an *equal* number, which is the
installed release offered again. Every manifest must carry an expiry,
but only a device with a trusted clock can check it: one whose time is
authenticated, signed by the platform or obtained from Roughtime, and
never moves backwards. Where there is none, the sequence number still
holds. Expiry limits how long a captured manifest can be replayed. It
does not tell a device that a newer update is being withheld from it.
That is the job of a TUF-style timestamp, covered below. The image
digest and size are checked later, against the downloaded image, before
anything is written to the inactive slot.

The onboard sequence number advances only after the new image has
booted and passed its health check, as
[CRA secure updates](/blog/security/cra-secure-updates) describes. If it
advanced at install time, a failed boot could not fall back to the
previous slot, because the device would then refuse the previous
image's manifest. Three rules keep that trial window from becoming a
way back to old firmware:

- **While an image is on trial, the device accepts no new manifest.**
  One update is in flight at a time.
- **Committing writes to rollback-protected storage.** The device stores
  the new sequence number in a monotonic counter or an RPMB partition,
  and marks the old slot invalid. From then on the bootloader refuses
  any slot whose stored manifest has a lower sequence number.
- **The health check does not depend on reaching the platform.** It
  checks that the image boots, runs and reads its sensors. If it needed a
  connection, anyone able to block the network could force every trial
  image to roll back.

## When rollout becomes a block

The day-one pipeline can push an update to every device that asks. That
is enough until customers need to **see or control** rollouts, which is
the signal Finding the blocks named. A customer with sensors in a
hospital wants updates inside a maintenance window. A distributor wants
to know which of its customers' devices are on which version. At that
point, rollout gets a contract:

```protobuf
service UpdateService {
  // Devices: mTLS, device principals only.
  rpc CheckForUpdate(CheckForUpdateRequest) returns (CheckForUpdateResponse);
  rpc ReportUpdateStatus(ReportUpdateStatusRequest) returns (ReportUpdateStatusResponse);
  // People: tenant-scoped, through the same policy table.
  rpc ListDeviceVersions(ListDeviceVersionsRequest) returns (ListDeviceVersionsResponse) {
    option idempotency_level = NO_SIDE_EFFECTS;
  }
  rpc SetMaintenanceWindow(SetMaintenanceWindowRequest) returns (SetMaintenanceWindowResponse);
}
```

Everything from the earlier articles applies without new work. Device
and person principals come from the same authentication interceptor.
The policy table says which may call what. Tenancy scopes
`ListDeviceVersions` to the caller's devices. Every status report is
audited. The
[threat-model article](/blog/engineering/threat-model-the-blocks)'s
delta review asks the new questions:

- What does `CheckForUpdate` reveal, and to whom?
- Can a device report another device's status?
- Can a customer's maintenance window be used to keep a vulnerable
  version running indefinitely? It can, so the window must defer
  updates, never refuse them past a limit.

### Cohorts: deterministic, per rollout

A staged rollout gives the update to a growing share of devices. The
assignment must be deterministic: a device asking twice must get the
same answer, or a device can drift in and out of a stage. It must also
be independent between rollouts, so the same unlucky devices are not
always first. Hashing the rollout ID together with the device ID does
both:

```go
// bucket places a device in one of 10,000 buckets for one rollout.
// The same device always gets the same bucket for that rollout, and an
// unrelated bucket for the next.
func bucket(rolloutID, deviceID string) uint32 {
	h := sha256.Sum256([]byte(rolloutID + "\x00" + deviceID))
	return binary.BigEndian.Uint32(h[:4]) % 10000
}

// eligible reports whether a device gets the update at the current
// stage, expressed in basis points: 100 is 1%, 10000 is everyone.
func eligible(rolloutID, deviceID string, stage uint32) bool {
	return bucket(rolloutID, deviceID) < stage
}
```

The stage advances on evidence, not on a timer. Google's SRE workbook
defines canarying as "a partial and time-limited deployment of a change
in a service and its evaluation". It also names the two populations
that make the evaluation honest: "the canary" and "the control". For a
device fleet, the control is the devices still on the old version. The
comparison runs over:

- install failures;
- fallbacks to the previous slot;
- unexpected reboots;
- devices that stop reporting.

Each is measured per cohort, against the same window on the control.
The data already exists. Install outcomes arrive as
`ReportUpdateStatus` calls, which the block turns into metrics in the
telemetry backend that the
[audit and observability article](/blog/engineering/audit-log-observability)
set up, alongside reboots and silence. The audit record of each call
remains the evidence. The metrics are what the comparison runs on.

Security-only releases change the speed, not the shape. They move
through the stages faster, because the risk of waiting is higher, but
they still start with a canary. ENISA's advisory gives a faulty update
that caused widespread crashes, the 2024 CrowdStrike outage, as its
example for the install step. A canary is how a fleet finds such a fault
on a few devices instead of all of them.

## Contracts age too

The device that refused an update, or never got one, keeps working. It
keeps calling the procedures its firmware was built against, with the
messages of that time. The same is true of every mobile app version
still installed. Over the years a product accumulates a population of
**old clients**, and each one pins a piece of the contract in place.

The first defence is in place since the
[compounding-value article](/blog/engineering/compounding-value-of-contracts):
`buf breaking` at `WIRE_JSON`, plus the rules that forbid deleting
services and RPCs, keeps every change compatible. Google's API
guidelines state the principle in
[AIP-180](https://google.aip.dev/180): "Old clients must be able to work
against newer servers (with the same major version number)." Components
"must not be removed from existing APIs in the same major version."

That keeps old clients working. It does not tell you when you may stop
serving them, and without an answer the contract only ever grows. The
answer needs three things: a way to mark what is going away, a way to
see who still uses it, and a rule for when it may go.

### Deprecation needs the platform to mean something

Protobuf has a `deprecated` option for fields, enum values, messages,
services and methods. For fields the language guide says it "indicates
that the field is deprecated and should not be used by new code", and
then: "In most languages this has no actual effect." In Java it becomes
a `@Deprecated` annotation.

So the platform has to give the option an effect, and because the
option is in the schema, it can do so for every block at once:

- **A lint rule** fails any new use of a deprecated procedure or field
  in the monorepo. Deprecation is a promise not to add callers, and
  this enforces it inside the repository.
- **An interceptor** reads the option from the descriptors and, for
  calls to a deprecated procedure, adds the `Deprecation` response
  header. RFC 9745 standardised it in March 2025, to signal "that the
  resource will be or has been deprecated". Once a date is set, the
  `Sunset` header of RFC 8594 announces when the URI "is likely to
  become unresponsive". Connect calls are plain HTTP, so these headers
  reach every client that looks for them.
- **A metric** counts calls to each deprecated procedure, by client
  version.

The metric is the one that makes removal possible. The observability
interceptor already records `rpc.method` for every call. Adding the
client's version answers "who still calls `ClaimDevice` v1?" with data
rather than a guess. A device's version comes from a request header and
its signed status reports, not from its certificate, which was issued at
provisioning and does not change with each update. An app's version
comes from its user agent.

### Side by side: `v1` and `v2`

Some changes cannot be made compatibly, such as a different identifier
scheme or a different meaning for an existing field. Those need a new
major version. [AIP-185](https://google.aip.dev/185) puts it in the
package name, "encoded at the end of the protobuf package":
`devices.v1` becomes `devices.v2`.

In a block platform, the two versions are two services in the same
block, not two blocks. The `v2` handler holds the logic. The `v1`
handler becomes a thin adapter that translates `v1` messages into `v2`
calls and back. Everything else is shared, because it never depended on
the version:

- the interceptors;
- the policy table;
- the tenancy;
- the audit.

The descriptor walk from the identity article fails until every `v2`
procedure has a policy rule. The surface file from the paved road shows
the new service in one diff, and that diff triggers the security
review.

### Removal: three conditions

The update path is exempt from removal. `CheckForUpdate`,
`ReportUpdateStatus` and the image download stay for the support period
plus the longest expected shelf life of a device, whatever the call
counts show. A device that spent two years in a warehouse must still
find its way to fixed firmware.

Any other deprecated `v1` procedure can be removed when three
independent conditions hold:

1. **The last caller is gone.** The call count has been zero for a window
   longer than the longest interval at which devices check in. A device
   that phones home monthly needs a window of months, not days.
2. **No supported firmware calls it.** Some devices are offline for
   seasons. The fleet inventory from `ListDeviceVersions` says which
   firmware versions are still supported. If any of them calls the
   procedure, it stays, whatever the metric says this month. Every
   firmware still able to call it must also have an update path to a
   version that does not.
3. **The support period and Article 13(9) allow it.** Under the Cyber
   Resilience Act, for products placed on the market from 11 December
   2027, security updates have to be provided for the whole
   [support period](/blog/compliance/cra-support-period) declared for
   each product. Article 13(9) also keeps each security update made
   available during that period available for at least ten years after
   it is issued, or for the rest
   of the support period if that is longer. A device that can only
   fetch updates through `v1` must be able to reach `v1` until both
   have run out.

When all three hold, the removal is a deliberate exception. The
`RPC_NO_DELETE` rule fails the pull request, as designed, and so does
`SERVICE_NO_DELETE` when a whole `v1` service goes. The change
records the exception and the evidence for the three conditions, and
the surface file routes it to review. Removing a procedure is rare. It
should be visible.

```tikz The lifecycle of a contract version.
% Alt: A horizontal timeline with five marks. First, v1 is released and in active use. Second, v2 is released, and v1 is marked deprecated: the schema option, the Deprecation header and a lint against new callers. Third, v1 calls decline, counted by procedure and client version. Fourth, the Sunset date is announced, once no supported firmware depends on v1. Fifth, v1 is removed, only when the last caller is gone, no supported firmware uses it and the support period allows it, as a reviewed exception to RPC_NO_DELETE.
\begin{tikzpicture}[m/.style={note, text width=2.25cm, align=center, font=\scriptsize}]
  \draw[flow] (0,0) -- (12.4,0);
  \foreach \x in {0.4,3.2,6.0,8.8,11.6}{\fill (\x,0) circle (2.2pt);}
  \node[m, above=0.15cm] at (0.4,0) {\textbf{v1 released}};
  \node[m, above=0.15cm] at (3.2,0) {\textbf{v2 released}, v1 deprecated};
  \node[m, above=0.15cm] at (6.0,0) {\textbf{v1 calls decline}};
  \node[m, above=0.15cm] at (8.8,0) {\textbf{Sunset} announced};
  \node[hot, text width=2.25cm, align=center, font=\scriptsize, above=0.15cm] at (11.6,0) {\textbf{v1 removed}};
  \node[m, below=0.2cm] at (3.2,0) {option, header, lint};
  \node[m, below=0.2cm] at (6.0,0) {counted by procedure and client version};
  \node[m, below=0.2cm] at (8.8,0) {no supported firmware uses v1};
  \node[m, below=0.2cm] at (11.6,0) {support period over; reviewed exception};
\end{tikzpicture}
```

### Write the policy down

Customers and partners who build on the platform need to know how long
they can rely on a contract. The policy can be short, but it should be
published. Kubernetes' API deprecation policy is a well-known example of
the form. Its rules differ by stability level. A deprecated beta API is
"no longer served 9 months or 3 minor releases after deprecation
(whichever is longer)", and generally available versions "must not be
removed within a major version". A connected product's policy will tie
the same kind of rule to its support periods instead of to releases.

## Keys age with everything else

A support period of many years is longer than a signing key should
live. [CRA secure updates](/blog/security/cra-secure-updates) gives the
minimal shape: an offline root key as the device's trust anchor, and an
operational signing key that the root authorises. The paved road ships
both on the first device: the root's public key fixed at manufacture,
and the firmware key as the operational key. The manifest's `key_id`
names the operational key.

Rotation goes through a **key-set statement**. The root signs the list
of firmware keys the device should accept, each with its purpose, and
gives the statement its own monotonic version. The device verifies it
against the root, refuses a version not higher than the one it holds,
stores it in rollback-protected storage and *replaces* its ring with it.
A key left out of the statement is revoked. Adding the new key in one
statement and dropping the old one in the next is the
two-versions-at-once pattern of the
[secrets article](/blog/engineering/secrets-configuration-keys),
anchored in the root instead of the KMS.

The root will need replacing too, so its rotation is planned as a chain,
as TUF does it. Each new root is signed by the old one, and a device
that missed several rotations walks the chain in order from the root it
holds. The root fixed at manufacture stays the start of the chain, and
the current root is kept in rollback-protected storage.

The step beyond that is a framework designed for it.
[The Update Framework](https://theupdateframework.io/) (TUF), "a CNCF
graduated project", separates trust into roles. The root metadata,
signed by the root role, "Specifies the other top-level roles". Targets, snapshot and timestamp
roles cover the files, the set of metadata and its freshness. It
defends against named attacks, including "Indefinite freeze attacks",
where devices are kept on files "that the client has already seen", and
"Mix-and-match attacks", where they are shown a repository with
"files that did not exist there together". For vehicles,
[Uptane](https://uptane.org/) is "A Secure Software Update Framework for
Automobiles". Both are under "can wait". The manifest above is the
smallest design that holds, and TUF is where it goes when the threat
model asks for more.

## From day one

- **A device that verifies a signed manifest before parsing it**, with a
  domain-separation prefix and a purpose-tagged firmware key, then
  checks the format version, unknown fields, the hardware class, a
  monotonic sequence number and, where a trusted clock exists, the
  expiry.
- **The manifest as a protobuf contract carried as signed bytes**, never
  re-serialized before verification.
- **A manifest format reported in `CheckForUpdate`**, and each release
  signed in every format a supported device still accepts.
- **A trial boot that commits to rollback-protected storage**: no new
  manifest while on trial, the old slot invalidated on commit, and a
  health check that does not need the network.
- **Root and operational firmware keys on the first device**, with the
  root's public key fixed at manufacture, key-set statements that
  replace the device's ring, and a root rotation chain designed in.
- **A firmware version in every device's status reports and requests**,
  so the fleet's version distribution is always known.
- **`buf breaking` at `WIRE_JSON`** with the no-delete rules, already in
  place from the compounding-value article.
- **Call counts by procedure and client version** from the existing
  observability interceptor.
- **A written deprecation policy**, tied to the support period, even if
  it is a single paragraph, with the update path exempt from removal.

## Can wait

- **Rollout as a block** with its own contract. Wait until customers need
  to see or control rollouts, such as maintenance windows or version
  reports.
- **Automated canary analysis.** Start with a person comparing canary
  and control dashboards and pressing "continue". Automate when releases
  are frequent enough that the person becomes the bottleneck.
- **The `Deprecation` and `Sunset` headers and the deprecation lint.**
  Wait until the first procedure is actually deprecated. Build them then,
  once, for every block.
- **A `v2` package.** Wait until a change cannot be made compatibly.
  Most never need one.
- **TUF, or Uptane for vehicles.** Wait until the threat model includes
  a compromised update server or repository, or devices kept from
  updates they are never told about, or until customers require a
  recognised framework. The signal is a question your manifest design
  cannot answer, such as "what happens if the timestamp key leaks?"
- **Delta updates.** Wait until image size or the cost of cellular data
  makes full images a measured problem.

Firmware and contracts carry data across all those years too: the
readings each device sends, and the people behind each account. The
next article treats that data as a block of its own, with the
[data and privacy block](/blog/engineering/data-and-privacy-block).
