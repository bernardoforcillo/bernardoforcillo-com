---
title: 'Secrets, configuration and keys: the material every request depends on'
seoTitle: 'Secrets, configuration and keys as a platform block'
description: 'Configuration, secrets and keys are three different things. Where each lives, how blocks receive it, rotation with overlapping versions, and envelope encryption.'
date: 2026-12-06
tags:
  - secrets management
  - configuration
  - key management
  - key rotation
  - envelope encryption
  - secure by design
  - minimum scalable product
about:
  - name: OWASP Secrets Management Cheat Sheet
    url: https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html
    type: CreativeWork
mentions:
  - name: The Twelve-Factor App, III. Config
    url: https://12factor.net/config
    type: CreativeWork
  - name: NIST SP 800-57 Part 1 Rev. 5, Recommendation for Key Management
    url: https://csrc.nist.gov/pubs/sp/800/57/pt1/r5/final
    type: CreativeWork
    identifier: 'NIST SP 800-57 Part 1 Rev. 5'
  - name: Google Cloud KMS, envelope encryption
    url: https://docs.cloud.google.com/kms/docs/envelope-encryption
    type: CreativeWork
  - name: RFC 7517, JSON Web Key (JWK)
    url: https://www.rfc-editor.org/rfc/rfc7517
    type: CreativeWork
    identifier: 'RFC 7517'
  - name: Cyber Resilience Act, Regulation (EU) 2024/2847
    url: https://eur-lex.europa.eu/eli/reg/2024/2847/oj
    type: Legislation
    identifier: 'Regulation (EU) 2024/2847'
---

**Key takeaways**

- "Config" covers three different things, and they need three different
  treatments:
  - **configuration** varies between deploys and is not secret;
  - **secrets** are credentials;
  - **keys** are cryptographic material with a lifecycle and a purpose.
- Configuration can live in the environment. Secrets should come from one
  central store, delivered as files or fetched at start-up. OWASP warns
  against passing secrets through environment variables "where
  feasible".
- Inventory the material each request depends on. The ClaimDevice request
  alone touches:
  - the identity provider's signing keys;
  - the device's private key and the CA that certified it;
  - the database credentials of the *devices* block;
  - the key that protects claim codes at rest.
- **Rotation is a feature, not an incident.** Every secret and key is
  rotated the same way: publish the new version, accept both, switch,
  retire the old one once nothing depends on it. Design for two valid
  versions at once from day one.
- Use **envelope encryption** for data at rest. A fresh data key encrypts
  each record. A key-encryption key that never leaves the key management
  service wraps it.
- Treat configuration as a typed, validated contract that the server
  checks at start-up, and that refers to secrets instead of containing
  them.

_Part of a series on building digital products as small platforms of
secure blocks. Start with
[the manifesto](/blog/engineering/minimum-scalable-product); the previous
article is
[Identity and authorization as a block](/blog/engineering/identity-and-authorization-block)._

## Three things people call "config"

The [previous article](/blog/engineering/identity-and-authorization-block)
followed a `ClaimDevice` request through authentication, a
deny-by-default policy, a tenant check and a resource check. Every one of
those steps silently relied on material that had to exist before the
request arrived. A key set verified the token. A certificate identified
the device. A password let the *devices* block reach its database. A
configured issuer and audience told the interceptor what to accept.

Most codebases put all of this under one word, "config", and handle it
one way. That is the root of most secret leaks. There are three kinds of
thing here.

**Configuration** is what changes between environments: the issuer URL,
the expected audience, the database host, feature flags, timeouts. The
Twelve-Factor App defines it as "everything that is likely to vary between
deploys". It is not secret. Leaking the audience string harms nobody.

**Secrets** are credentials: a database password, an API key for the SMS
provider, a webhook signing secret. Anyone who reads one can act as you.
Twelve-Factor's litmus test is useful here: could the codebase "be made
open source at any moment, without compromising any credentials"? If not,
secrets are in the wrong place.

**Keys** are cryptographic material with a lifecycle and a single purpose:
the private key that signs firmware updates, the certificate authority key
that issues device certificates, the key-encryption key that protects data
at rest. A key is a secret, but it is also more than one. It has a
purpose it must not be used outside of, a period after which it should be
replaced, and often a place it must never leave, such as a hardware
security module or a cloud key management service.

The platform needs one well-defined path for each of the three.

## The inventory of one request

Before choosing tools, list what a single request depends on. For
`ClaimDevice`:

| Material | Kind | Owner | Where it lives | If it leaks |
|----------|------|-------|----------------|-------------|
| IdP token-signing keys | key | identity provider | the IdP; public half in its JWK Set | anyone can mint tokens for your API |
| Issuer, audience, algorithm allowlist | configuration | platform | environment / config file | nothing |
| Device private key | key | each device | the device's secure element | that one device can be impersonated |
| Device CA signing key | key | *devices* block | KMS or HSM, never exported | every device can be impersonated |
| Database credentials of *devices* | secret | *devices* block | secret store | the block's data is readable |
| HMAC key for claim codes | key | *devices* block | KMS, used for MAC operations only | with the code table: unclaimed codes can be guessed offline, and must be reissued |
| Firmware root key | key | *devices* block | offline, used only to sign key-set statements | the fleet can be taken over, and no update can fix it |
| Firmware signing key (operational) | key | *devices* block, used by the release pipeline | HSM-backed, non-exportable KMS key | the fleet can be taken over until a root-signed key-set statement revokes it |

Two things stand out. First, the consequences vary by orders of
magnitude. A leaked device key compromises one sensor. A leaked device CA
key compromises all of them, and a leaked firmware root key compromises
them permanently, because its public half is fixed in every device at
manufacture. The tooling and rigour should follow the blast radius,
not be uniform. Second, every row has an **owner**, and in a block
platform the owner is usually a block. The *devices* block owns the device
CA because it owns device identity. That is the [third test for a
block](/blog/engineering/finding-the-blocks) (expensive to change later)
showing up again.

## One way in: where secrets live and how blocks receive them

The OWASP Secrets Management Cheat Sheet recommends
centralisation: "Centralizing secrets storage reduces secret sprawl and
enables uniform enforcement of lifecycle, access, and auditing policies."
For a minimum scalable product that means one secret store, usually the
one your cloud provider runs, with access granted per block.

How the secret reaches the process is where advice diverges.
Twelve-Factor says an app "stores config in environment variables", and
many teams read that as covering secrets too. OWASP is more careful:
"Avoid passing secrets through environment variables where feasible, as
environment variables risk exposure through process listing, child-process
inheritance, crash dumps..." Both are right about their own subject. A
workable rule for a platform:

- **Configuration** goes in environment variables or a config file. That
  is what Twelve-Factor was describing.
- **Secrets** are delivered as files, mounted from the secret store into
  a memory-backed volume and readable only by the process, or fetched
  from the store at start-up with the credentials the platform already
  gives the process, such as the cloud's instance or service-account
  identity. A file-delivered secret must also be **re-read** when it
  changes, by watching the file or re-reading it on a timer. A process
  that reads its secrets only at start-up will not see a rotation until
  it restarts, which quietly turns every rotation into a deployment.
- **Keys that can stay in a key management service stay there.** The
  process asks the service to sign, decrypt, unwrap or compute a MAC, and
  never holds the key itself.

The last point deserves emphasis because it removes a whole class of
leaks. The device CA key does not need to be "delivered" to the *devices*
block at all. The block builds the certificate itself, asks the service
to sign its digest, and gets a signature back. A leaked environment,
crash dump or backup then contains nothing that can mint a device
certificate. One caution comes with it. While the block is compromised,
it can still ask for signatures, so the block must validate what it asks
to have signed. The subject comes from the authenticated client
certificate on the connection, never from the request. The serial must
be a known device, and the validity period is bounded. The key management service's own logs of each
signing request are what show afterwards whether that happened. A managed
private certificate authority from your cloud provider packages this
pattern, and is a reasonable first choice.

OWASP also recommends going one step further where possible: "generate
ephemeral credentials dynamically on demand for each workload session",
with short leases. A database credential that lives for an hour and
belongs to one instance of one block is far less valuable to steal than a
password shared by every deployment for a year. That is worth aiming for,
but it is not required on day one. Static credentials in a central store
with automated rotation already close most of the gap.

## Rotation is a feature, not an incident

Rotation is usually discovered during an incident: a key leaks, someone
asks "how do we change it?", and the answer is a weekend. OWASP's advice
is to "implement automated rotation for static credentials and
cryptographic keys to reduce the window of opportunity for exposed
secrets". The way to make that routine is to build every consumer on one
pattern: **two valid versions at once**.

1. **Publish** the new version next to the old one.
2. **Accept both.** Every verifier and every client must work with either
   version.
3. **Switch** signers and writers to the new version.
4. **Retire** the old version once nothing uses it any more: its tokens
   have expired, its certificates have been renewed, its connections have
   closed, the stock it protects has been claimed.

The pattern recurs across the inventory:

- **Token-signing keys.** The identity provider adds the new key to its
  JWK Set before it signs with it. Because the
  [authentication interceptor](/blog/engineering/identity-and-authorization-block)
  selects keys by `kid` and refreshes the set on an unknown `kid`, the
  platform accepts the new tokens the moment they appear. This is the case
  RFC 7517 describes when it says `kid` is used "to choose among a set of
  keys within a JWK Set during key rollover". Retirement runs the other
  way: the interceptor also refreshes the set on a fixed maximum age of 5
  to 15 minutes, so a key the provider removes stops being accepted within
  that time. A compromised key cannot wait that long, and an operator
  command drops its `kid` at once.
- **Database credentials.** Keep two database users per block and
  alternate between them. Rotate the idle one, switch the block to it, and
  then rotate the other.
- **Device certificates.** This is where the request's second caller
  comes in: the sensor itself. A device renews its certificate before
  expiry, by calling a `RenewCertificate` procedure over a connection
  authenticated with its current certificate. It generates the new key
  pair inside its secure element, so the private key never leaves the
  device. The *devices* block takes the subject from the authenticated
  certificate, issues the new certificate only for a device in a good
  state, and records the old one as superseded. Only the device's current
  certificate may renew. A renewal presented with a superseded certificate
  is refused and raises an alert, because two holders of one device's
  identity are the likely sign of a clone. Three details matter on real
  hardware:
  - **Clocks.** Many devices boot without a trustworthy clock. Renew on a
    schedule the server drives, and accept a bounded clock skew when
    validating, rather than trusting the device to know when its
    certificate expires.
  - **Revocation.** Revocation is the registry lookup described in the
    [previous article](/blog/engineering/identity-and-authorization-block).
    It is made on every request, or the device's connections are closed
    when it is revoked, so a compromised or retired device's certificate
    stops working at once, whatever its expiry date.
  - **Intermediates.** The CA can carry an old and a new intermediate
    during a rollover.
- **The claim-code MAC key.** A sticker cannot be rotated, so this key
  rotates by stock. Each device row stores the version of the key that
  MACed its code, and new stock is made with the new version. An old
  version stays, for verification only, until every device made with it
  has been claimed. It cannot be retired earlier. While two versions are
  live, the block computes the submitted code's MAC under each, so every
  claim costs the same whatever the serial.
- **Key-encryption keys in a KMS.** Managed services handle the versions
  for you. AWS KMS, for instance, decrypts with "the key material that was
  used to encrypt it" and encrypts with "the current key material". When
  automatic rotation is on, its default period is 365 days.

On the verifying side, "accept both" is a key ring indexed by key ID, in
which each key is bound to the one algorithm it may be used with. With
the Go standard library, for ES256 tokens:

```go
type verifyKey struct {
	alg string // the only algorithm this key may be used with
	pub *ecdsa.PublicKey
}

type KeyRing struct {
	mu   sync.RWMutex
	keys map[string]verifyKey // every kid currently accepted
}

// VerifyES256 checks a JWS ES256 signature over digest (SHA-256 of the
// signing input). JWS encodes it as 64 bytes: R then S, not ASN.1 DER.
func (r *KeyRing) VerifyES256(kid string, digest, sig []byte) bool {
	r.mu.RLock()
	k, ok := r.keys[kid]
	r.mu.RUnlock()
	if !ok || k.alg != "ES256" || len(sig) != 64 {
		return false
	}
	rr, ss := new(big.Int).SetBytes(sig[:32]), new(big.Int).SetBytes(sig[32:])
	return ecdsa.Verify(k.pub, digest, rr, ss)
}

// Replace swaps the whole set atomically, e.g. after fetching a JWK Set.
func (r *KeyRing) Replace(keys map[string]verifyKey) {
	r.mu.Lock()
	r.keys = keys
	r.mu.Unlock()
}
```

The signature format is a classic trap. X.509 certificates and most
signing libraries encode ECDSA signatures as ASN.1 DER, so Go's
`ecdsa.VerifyASN1` is the obvious call. JWS, however, encodes them as the
fixed-length concatenation of R and S. Using the DER verifier on a JWT
rejects every valid token. Accepting a format leniently can be worse.

The code is small. What matters is the property it enforces: the
platform never has exactly one acceptable key. If every consumer of every
key is built this way, rotation is a scheduled job. If one consumer
assumes a single key, rotation is an outage.

How often to rotate depends on the key's purpose and exposure. NIST
SP 800-57 Part 1 is the reference for choosing a key's *cryptoperiod*,
the time it is authorised for use. The important engineering decision is
not the period itself but that rotation is automated, so the period can be
shortened without a project.

## Keys with a lifecycle: hierarchy and envelope encryption

Some stored values need protection beyond what the database or disk
already provides, and there are two different cases.

**Values you only need to compare.** Claim codes are the example from
the [previous article](/blog/engineering/identity-and-authorization-block).
Until a device is claimed, its code is effectively a password for it. A
plain hash is not enough: a code like `7KQ2-M9XD` has so few possible
values that anyone holding a leaked table of hashes can try them all
offline. Store an **HMAC** of the code instead, keyed with a key that
lives in the KMS and is used only for MAC operations. A leaked table is
then useless without the key, and every verification can be logged at
the KMS. Two limits come with it. Each verification is a KMS call with
a quota, so the claim throttle must run before it, or guessing traffic
can exhaust the quota and stop real buyers from claiming. And a leak of
the key together with the table puts every unclaimed code back within
reach of offline guessing. The remedy is to reissue codes for the
unclaimed stock under a new key version.

**Values you need to read back.** A customer's integration credentials,
for example, must be recoverable, so they are encrypted.

The standard pattern is **envelope encryption**. In Google Cloud KMS's
words, a data encryption key (DEK) encrypts the data, and "the DEK is
encrypted (also known as wrapped) by a key encryption key (KEK)". The
practical consequences:

- **A new DEK for every write.** The KMS documentation recommends to
  "generate a new DEK every time you write the data", which means DEKs
  never need rotating.
- **The KEK never leaves the KMS.** The application sends wrapped DEKs to
  be unwrapped, and the service authorises each request. It can also log
  each one, but on some clouds the data-access logs that record
  individual decryptions are off by default. Turn them on for these keys.
- **One KEK, many DEKs.** Rotating the KEK only changes how new DEKs are
  wrapped. Old ciphertext stays readable because the service keeps the old
  versions. AWS states that rotation does not "re-encrypt any data
  protected by the KMS key".

A stored record then carries the ciphertext, the wrapped DEK and the KEK
version that wrapped it. Two further details separate a sound design
from a fragile one:

- **Bind each ciphertext to where it belongs.** Use an authenticated
  cipher such as AES-GCM, and pass the tenant ID and record ID as
  *additional authenticated data*. Without that, someone with write access
  to the database can copy one tenant's ciphertext into another tenant's
  row, and it will decrypt without complaint. With it, decryption fails.
- **Budget for the KMS call.** Unwrapping a DEK is a network call with
  latency, a rate limit and a price. Reads that decrypt many records need
  a short-lived, in-memory cache of unwrapped DEKs, bounded in size and
  time. That cache is the one place where key material lives in the
  process, so keep it small and never persist it.

The *devices* block can then decrypt only through the KMS, with its own
identity, and every unwrap is an event that can be audited.

The same hierarchy idea applies to the keys with the largest blast radius:

- **The device CA** should be a two-level hierarchy: a root used rarely,
  and an intermediate held in the KMS or an HSM that signs device
  certificates. Losing the intermediate is recoverable. Losing the root
  is not. A managed private CA gives you this hierarchy without running
  an offline ceremony on day one.
- **The firmware update signing key** belongs to the *devices* block,
  next to device identity, as
  [Finding the blocks](/blog/engineering/finding-the-blocks) argued. It is
  separate from every other key, used only by the release pipeline, and
  never on a developer's machine. It is the operational key. An offline
  root key, also owned by *devices*, authorises it and is the device's
  trust anchor, as the [paved road](/blog/engineering/paved-road)
  describes.
  I cover the update chain from the regulatory side in
  [CRA secure updates](/blog/security/cra-secure-updates). Its
  architecture appears in the series' later article on updates.

Products sold in the EU have one more reason to design this carefully.
Annex I of the Cyber Resilience Act asks, in points 2(e) and 2(f), for
the confidentiality and the integrity of stored, transmitted and
processed data. I go through both in the
[Annex I reference](/blog/security/cra-annex-i-requirements). From December 2027, security
updates also have to keep coming
for the whole [support period](/blog/compliance/cra-support-period),
often many years. Over that horizon, algorithms and key sizes will change.
A platform that already rotates keys routinely can also change algorithms.
One that hard-codes a single key cannot.

## Configuration as a typed contract

Configuration errors are a quiet security risk: an audience left empty
that disables a check, an issuer pointing at plain HTTP, an algorithm
allowlist accidentally including `none`. The block platform already has a
tool for turning loosely typed input into a checked contract, and it
applies here too.

Define each block's configuration as a protobuf message, with the same
[protovalidate rules](/blog/engineering/compounding-value-of-contracts)
used for requests:

```protobuf
message AuthConfig {
  string issuer = 1 [
    (buf.validate.field).string.uri = true,
    (buf.validate.field).cel = {
      id: "issuer.https", message: "issuer must use https",
      expression: "this.startsWith('https://')"
    }
  ];
  string audience = 2 [(buf.validate.field).string.min_len = 1];
  repeated string allowed_algs = 3 [
    (buf.validate.field).repeated.min_items = 1,
    (buf.validate.field).repeated.items.string = {in: ["ES256", "EdDSA"]}
  ];
  string jwks_url = 4 [
    (buf.validate.field).string.uri = true,
    (buf.validate.field).cel = {
      id: "jwks_url.https"
      message: "the key set must be fetched over https"
      expression: "this.startsWith('https://')"
    }
  ];
}

message DevicesConfig {
  // References to secrets and keys, never their values.
  string database_secret_ref = 1;
  string device_ca_key_ref = 2;
  string claim_code_mac_key_ref = 3;
}
```

Validation catches the structural mistakes: no `none`, no plain HTTP,
nothing empty. It cannot know which issuer is the right one. The exact,
character-for-character comparison of `iss`, including any trailing
slash, stays in the
[authentication interceptor](/blog/engineering/identity-and-authorization-block).

The server loads configuration from the environment or a file into these
messages, validates them, and **refuses to start** if validation fails. A
misconfigured deployment then fails loudly in the first second, instead of
running without a security check for a month. The second message shows
the other half of the rule: configuration contains *references* to
secrets and keys, never the values themselves. That keeps the
configuration safe to print, diff and review.

## Secrets in the monorepo

The [previous articles](/blog/engineering/compounding-value-of-contracts)
argued for keeping the whole platform in one repository. One repository
also means one place where a secret can be committed by accident, so it
deserves explicit guards:

- **Detection before the commit.** A secret scanner runs as a pre-commit
  hook, so most mistakes never leave the developer's machine.
- **Detection in CI** on every pull request, as the backstop for anyone
  who skipped the hook.
- **No real secrets in test fixtures.** Use generated keys and fake
  credentials, so a scanner hit is always worth acting on.
- **When a secret is committed, rotate it.** Removing it from Git history
  is not enough: anyone who cloned or forked the repository, and any CI
  log that printed it, still has it. With rotation automated, as above,
  this takes minutes.

## From day one

- **Three paths**: configuration in the environment or a file; secrets
  from one central store, delivered as files (re-read on change) or
  fetched with the platform's own credentials; keys kept inside a KMS or
  HSM wherever the operation allows.
- **An inventory** of the material each block depends on, with owner,
  location and blast radius. A table in the repository is enough.
- **Two valid versions at once** for every key and credential: key rings
  by ID on the verifying side, refreshed on a maximum age and with an
  operator command to drop a `kid`, two database users per block,
  certificate renewal before expiry.
- **Keyed hashes (HMAC) for values you only compare**, such as claim
  codes, with the key version stored per row and the throttle in front of
  the KMS call, and **envelope encryption** for values you read back, with
  a fresh data key per write and the tenant and record IDs as
  authenticated data.
- **A two-level device CA**, managed if possible, a firmware
  root key kept offline and an HSM-backed firmware-signing key it
  authorises, none ever on a developer machine, and device
  certificate renewal driven by the server: subject from the
  authenticated certificate, renewal only from the current certificate,
  and revocation effective on every request.
- **Typed, validated configuration** that refuses to start when invalid,
  and refers to secrets instead of containing them.
- **Secret scanning** before commit and in CI.

## Can wait

- **Dynamic, short-lived database credentials.** Wait until the number of
  services or environments makes static credentials hard to track. The
  signal is not being able to say which deployments hold a given password.
- **A self-run secrets manager** in place of the cloud provider's. Wait
  until you run on several clouds or on-premises, or need features the
  managed one lacks.
- **A dedicated workload identity system** such as SPIFFE for fetching
  secrets. Wait until blocks run as separate deployments across
  environments or clouds. Until then, the cloud's own instance or
  service-account identity is enough.
- **Customer-managed keys.** Wait until an enterprise customer requires
  them contractually. Envelope encryption already makes adding them a
  change of key-encryption key, not of data format.
- **Short rotation periods for everything.** Wait for a reason: an
  exposure, a compliance requirement, a customer audit. Automate rotation
  first. Shortening the period is then a configuration change.

The request has now been authenticated, authorised and served with
material that can be rotated without an outage. The next article is about
what it leaves behind: the audit record that says who claimed the device,
and the trace that says how long it took.
[Audit log and observability](/blog/engineering/audit-log-observability).
