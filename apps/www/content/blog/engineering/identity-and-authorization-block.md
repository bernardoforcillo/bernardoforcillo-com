---
title: 'Identity and authorization as a block: what happens before the handler runs'
seoTitle: 'Identity and authorization as a building block'
description: 'Token validation step by step, one principal for people, services and devices, a deny-by-default policy keyed by procedure, tenancy and resource checks.'
date: 2026-12-06
tags:
  - identity
  - authorization
  - access control
  - jwt
  - mtls
  - multi-tenancy
  - connectrpc
  - secure by design
  - minimum scalable product
about:
  - name: OWASP Authorization Cheat Sheet
    url: https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html
    type: CreativeWork
mentions:
  - name: RFC 9068, JSON Web Token (JWT) Profile for OAuth 2.0 Access Tokens
    url: https://www.rfc-editor.org/rfc/rfc9068
    type: CreativeWork
    identifier: 'RFC 9068'
  - name: RFC 8725, JSON Web Token Best Current Practices
    url: https://www.rfc-editor.org/rfc/rfc8725
    type: CreativeWork
    identifier: 'RFC 8725'
  - name: RFC 8705, OAuth 2.0 Mutual-TLS Client Authentication and Certificate-Bound Access Tokens
    url: https://www.rfc-editor.org/rfc/rfc8705
    type: CreativeWork
    identifier: 'RFC 8705'
  - name: RFC 9700, Best Current Practice for OAuth 2.0 Security
    url: https://www.rfc-editor.org/rfc/rfc9700
    type: CreativeWork
    identifier: 'RFC 9700'
  - name: OWASP Top 10:2025, A01 Broken Access Control
    url: https://top10.owasp.org/2025/A01_2025-Broken_Access_Control/
    type: CreativeWork
  - name: Cyber Resilience Act, Regulation (EU) 2024/2847
    url: https://eur-lex.europa.eu/eli/reg/2024/2847/oj
    type: Legislation
    identifier: 'Regulation (EU) 2024/2847'
---

**Key takeaways**

- Access control is still the most common serious flaw in web
  applications. Broken Access Control is **A01** in the OWASP Top 10:2025,
  and OWASP found some form of it in every application tested. It is the
  first block to get right.
- **Buy authentication, own authorization.** Let an identity provider issue
  tokens. Keep the decision about what a caller may do in your own code,
  next to your contracts.
- Validate access tokens following RFC 9068 and RFC 8725, with key
  selection from RFC 7517:
  - check `typ`;
  - allow only expected algorithms;
  - select the key by `kid`;
  - match `iss` exactly;
  - require your own identifier in `aud`;
  - check expiry.
- Turn every authenticated caller, whether a person, a service or a device,
  into **one principal type**. Devices prove who they are with a client
  certificate, and their tokens can be bound to it (RFC 8705).
- Authorization has three layers, evaluated in order:
  1. a **policy keyed by procedure**, deny by default and enforced by an
     interceptor;
  2. a **tenant check**, where the tenant comes from the token, never the
     request;
  3. a **resource check** inside the block, enforced atomically by a
     conditional write.
- Make the policy testable. One test that fails when a procedure has no
  rule removes a whole class of "forgot to protect the new endpoint" bugs.

_Part of a series on building digital products as small platforms of
secure blocks. Start with
[the manifesto](/blog/engineering/minimum-scalable-product); the previous
article is
[The compounding value of a contract](/blog/engineering/compounding-value-of-contracts)._

## One request, from the outside in

The [previous article](/blog/engineering/compounding-value-of-contracts)
argued that security controls should be written once, as interceptors, and
inherited by every block. That is the mechanism. This article and the next
two fill it in, by following a single request through the platform.

The request comes from the connected-sensor product of
[Finding the blocks](/blog/engineering/finding-the-blocks). A site manager
at a customer opens the mobile app, scans the claim code printed on a new
sensor and assigns it to one of their sites. The app calls:

```text
POST /devices.v1.DeviceService/ClaimDevice
Authorization: Bearer eyJhbGciOiJFUzI1NiIsInR5cCI6ImF0K2p3dCIsImtpZCI6...
Content-Type: application/json

{"serial": "SN-104233", "claimCode": "7KQ2-M9XD", "siteId": "6f1c..."}
```

Between the moment this request reaches the server and the moment the
*devices* block's `ClaimDevice` handler runs, five questions must be
answered, in this order:

1. Is the token genuine and meant for us?
2. Who is the caller?
3. May this kind of caller call this procedure at all?
4. Is the caller acting inside their own tenant?
5. May this caller claim *this* device onto *this* site?

Interceptors answer the first three, once, for every block. The fourth is
split. An interceptor pins the caller's tenant into the request context,
and the data layer enforces it on every query, because only the data knows
which tenant a site or a device belongs to. The fifth needs the block's
own data, so the block answers it. Getting this split right is most of the
design.

```tikz The ClaimDevice request through the identity and authorization layers.
% Alt: A vertical flow. The request with its bearer token enters an authentication interceptor, which validates the token (typ, alg allowlist, key by kid, iss, aud, exp) and produces a principal. The principal goes to an authorization interceptor, which looks up the procedure in a deny-by-default policy table. Next, the principal's tenant is pinned into the request context, and the data layer enforces it on every query. Only then does the request reach the devices block, where the handler checks the claim code, the site's owner and the device state with a conditional write. Side notes: failures at each stage map to unauthenticated, permission_denied, not_found (another tenant's data) and a single failed_precondition for any invalid claim.
\begin{tikzpicture}[node distance=0.42cm, st/.style={box, text width=3.6cm, font=\footnotesize}, side/.style={note, anchor=west, text width=3.7cm}]
  \node[st] (a) {Request + bearer token};
  \node[st, below=of a] (b) {Authenticate: validate token, build principal};
  \node[st, below=of b] (c) {Authorize: policy by procedure};
  \node[st, below=of c] (d) {Pin tenant; data layer enforces it};
  \node[hot, text width=3.6cm, font=\footnotesize, below=of d] (e) {\textbf{devices block}: resource check + write};
  \foreach \u/\v in {a/b, b/c, c/d, d/e}{\draw[flow] (\u) -- (\v);}
  \node[side] at ([xshift=0.3cm]b.east) {fails: unauthenticated};
  \node[side] at ([xshift=0.3cm]c.east) {no rule or no role: permission\_denied};
  \node[side] at ([xshift=0.3cm]d.east) {other tenant: not\_found};
  \node[side] at ([xshift=0.3cm]e.east) {any invalid claim: one failed\_precondition};
\end{tikzpicture}
```

## Buy authentication, own authorization

Authentication proves who someone is: passwords, passkeys, multi-factor,
single sign-on, account recovery, brute-force protection. It is a large,
specialised and well-standardised field, and it is not where your product
is different. A minimum scalable product should **not** build it. Use an
identity provider, hosted or self-run, that speaks OpenID Connect and
issues OAuth 2.0 access tokens. Your platform's job is then narrower and
very precise: verify the tokens it receives.

Authorization is the opposite. Who may claim a device, see a site's
readings or change an alert threshold is pure domain logic. It depends on
your blocks, your roles and your customers' structure. No identity provider
knows that a *site manager* may claim devices onto their own sites but not
retire them. That logic belongs next to your contracts, versioned and
reviewed with them.

The boundary between the two is the access token. Everything before it is
bought. Everything after it is yours.

## Step 1: validate the token, precisely

For an API, the access token is usually a signed JWT. RFC 9068 profiles
how OAuth access tokens are encoded as JWTs, and RFC 8725 collects the
practices that prevent the classic JWT vulnerabilities. Together they
define what the authentication interceptor must check. A token is
rejected, with `unauthenticated`, unless every one of these holds:

1. **The header says what it is.** RFC 9068 tokens carry `typ: at+jwt`,
   and a resource server must check it. This stops an ID token, or a token
   minted for another purpose by the same issuer, from being accepted as
   an access token. RFC 8725 calls this explicit typing.
2. **The algorithm is one you expect.** RFC 8725 requires that libraries
   let the caller "specify a supported set of algorithms" and use no
   others, and RFC 9068 requires rejecting `alg: none`. Configure the
   allowlist (for example, only `ES256`) and never let the token's header
   choose the algorithm. Bind each key to the one algorithm it was
   published for, so a key can never be used under a different algorithm
   than intended.
3. **The key is chosen by `kid`, from a key set you trust.** The issuer
   publishes its public keys as a JWK Set. The `kid` header selects one.
   RFC 7517 gives key rollover as the example use: `kid` chooses "among
   a set of keys within a JWK Set during key rollover". During a
   rotation, two keys are valid at once. The key set's URL comes
   from your configuration, or from the issuer's metadata fetched over
   TLS. **Never** from the token: headers such as `jku`, `x5u` or an
   embedded `jwk` let the token name its own verification key, and must be
   ignored. Cache the key set, and refresh it when an unknown `kid`
   arrives, at most every few minutes, so that random `kid`s cannot be used
   to hammer the issuer. Refresh it also on a fixed maximum age, between 5
   and 15 minutes, so a key the issuer withdraws stops being accepted
   within that time. For a key known to be compromised, keep an operator
   command that drops its `kid` at once and keeps it out across refreshes.
   How keys rotate is the subject of the
   [next article](/blog/engineering/secrets-configuration-keys).
4. **The signature verifies** with that key.
5. **The issuer matches exactly.** RFC 9068 requires the `iss` value to
   "exactly match" the expected issuer. No prefix matching, no "any
   subdomain of".
6. **The audience is you.** RFC 9068 requires the resource server to
   check that `aud` contains the identifier it expects for itself, and
   RFC 8725 requires an `aud` claim whenever one issuer serves more than
   one relying party. RFC 9700, the OAuth security best
   current practice, says access tokens "SHOULD be audience-restricted to
   a specific resource server". This check prevents a token issued for
   another API from being replayed against yours.
7. **The token is current.** Check `exp`, `nbf` when present, and use
   `iat` to reject tokens from the future, with a leeway of seconds, not
   minutes.

RFC 9068 also makes `sub`, `client_id` and `jti` required. `sub` is the
user, `client_id` is the application acting for them (here, the mobile
app), and `jti` identifies this particular token if you ever need to deny
it.

None of these checks is exotic. The reason to list them is that every one
of them has been skipped in a real product, often by a hand-written
handler that "just decodes the token". With an interceptor, they are
written once, tested once, and applied to every procedure, including the
ones added next year.

## Step 2: one principal for people, services and devices

The output of authentication is not a token. It is a **principal**: a
small, typed value that the rest of the platform uses to make decisions,
and which travels in the request context.

```go
type Kind int

const (
	KindUser Kind = iota + 1
	KindService
	KindDevice
)

type Principal struct {
	Kind     Kind
	Subject  string   // user ID, service name or device ID
	TenantID string   // the account the caller acts within; empty for platform services
	Roles    []string // resolved by the platform, not trusted from the client
	ClientID string   // the application acting on a user's behalf
}
```

Three kinds of callers end up in the same shape.

**People** arrive with an access token from the identity provider. The
interceptor maps the pair (`iss`, `sub`) to a user, never `sub` alone,
because a `sub` is unique only within its issuer. Once a second issuer is
trusted, keying by `sub` would let one customer's identity provider mint
a user of another customer. It then resolves the user's tenant and roles
from the *accounts* block, which
[owns membership](/blog/engineering/finding-the-blocks). Keeping roles in
your own blocks, rather than as
claims the identity provider stuffs into the token, means a role change
takes effect on the next request, not when the token expires.

**Devices** do not log in. Each sensor carries a private key, ideally in
a secure element, and a client certificate issued when it was
manufactured or provisioned. It authenticates with mutual TLS, and the
interceptor maps the certificate to a device ID through the *devices*
block. When devices use tokens as well, for example through a gateway,
RFC 8705 lets the token be bound to the certificate. The `cnf` claim
carries the certificate's SHA-256 thumbprint (`x5t#S256`), and the server
rejects the token when the thumbprint does not match the certificate on
the connection. A stolen token is then useless without the device's
private key. RFC 9700 recommends exactly this kind of sender-constraining
for access tokens.

Two details decide whether device mTLS is real or decorative. First, TLS
is often terminated at a load balancer, which forwards the client
certificate to the server in a header. That header must be stripped from
every request arriving from outside, and accepted only from the load
balancer. Otherwise anyone can send a forged header and claim to be any
device. Second, a device certificate is only as trustworthy as the ability
to withdraw it. The *devices* block must be able to mark a device
compromised or retired, so that its certificate is refused from that
moment, whatever its expiry date. In practice that is a lookup in
the block's own registry, not a public revocation list, made on every
request, or else the device's open connections are closed when it is
revoked. A check made only when a connection opens leaves a long-lived
connection working after revocation. How device
certificates are issued, renewed and revoked is part of the
[next article](/blog/engineering/secrets-configuration-keys).

**Services**, meaning other blocks or background jobs, have workload
identities of their own. SPIFFE is an open standard for them: short-lived
identity documents (SVIDs) for workloads, as X.509 certificates or JWTs,
named by URIs such as `spiffe://example.com/telemetry`. In a single binary
you may not need any of this, because in-process calls carry the original
principal. Once blocks are deployed separately, each one needs to prove to
the others who it is.

One principal type means one authorization code path. A policy can say
"devices may push telemetry, users may not" with the same machinery that
says "viewers may read, site managers may claim".

## Step 3: a policy keyed by procedure, denied by default

The OWASP Authorization Cheat Sheet states the rule plainly: "an
application should be configured to deny access by default", permission
"should be validated correctly on every request", and "developers must
never rely on client-side access control checks". The OWASP Top 10:2025
says the same thing in its A01 entry: "except for public resources, deny
by default."

Contracts make "deny by default" concrete, because every operation the
platform offers has a fully qualified name (`/devices.v1.DeviceService/ClaimDevice`),
and the authorization interceptor sees that name on every call. The first
layer of authorization is therefore a table: procedure → who may call it.

```go
type Rule struct {
	Kinds  []Kind   // which kinds of principal may call
	Roles  []string // for users: any of these roles
	Public bool     // no authentication at all (rare)
}

var policy = map[string]Rule{
	"/devices.v1.DeviceService/ClaimDevice": {Kinds: []Kind{KindUser}, Roles: []string{"site_manager", "account_admin"}},
	"/devices.v1.DeviceService/GetDevice":   {Kinds: []Kind{KindUser}, Roles: []string{"viewer", "site_manager", "account_admin"}},
	"/telemetry.v1.IngestService/Push":      {Kinds: []Kind{KindDevice}},
}

func authorize(p Principal, procedure string) error {
	rule, ok := policy[procedure]
	if !ok {
		return errPermissionDenied // no rule: deny
	}
	// check rule.Kinds, then rule.Roles; anything unmatched is denied
	return check(rule, p)
}
```

The structure matters more than the syntax:

- **Absence means deny.** A procedure added to a `.proto` file next month
  has no rule, so nobody can call it until someone writes one, in a change
  a reviewer sees.
- **The kind is checked before the role.** A device can never call a
  user operation, whatever roles a misconfiguration attaches to it.
- **Roles are an allowlist, not a hierarchy.** "Admin can do everything"
  is a rule you write explicitly, not a wildcard that silently covers new
  procedures.
- **Public is a rule too.** The few procedures callable without
  authentication, such as a health check, are marked `Public` in the same
  table. The authentication interceptor consults it before rejecting a
  request without credentials, so "public" is a reviewed decision, not a
  route that skips the interceptors.

The table is also testable, and this is where the generated contracts pay
off again. The schema already lists every procedure: the protobuf
descriptors compiled into the binary name each service and each method.
One test can walk those descriptors, for your own packages (not
infrastructure services such as health checks or reflection), and fail
if any procedure is missing from `policy`. A second test can fail
if `policy` names a procedure that no longer exists. With these two tests,
"we forgot to protect the new endpoint" becomes a red build instead of a
vulnerability.

## Step 4: tenancy in one place

For a multi-tenant product, the most damaging access-control bug is
reading or changing another customer's data. The tenant check is
conceptually simple, but it fails in two predictable ways.

**Taking the tenant from the request.** If `ClaimDeviceRequest` contained
an `account_id`, a caller could put someone else's in it. The tenant must
come from the principal, which came from a verified token or certificate,
and never from the message body. The request names *what* to act on (a
site, a device). The principal says *on whose behalf*.

**Checking the tenant in some queries but not others.** This is the
failure [Finding the blocks](/blog/engineering/finding-the-blocks) warned
about. Concretely, put the check where it cannot be forgotten:

- The authentication interceptor pins the principal's tenant into the
  request context. Every block's data-access layer reads it from there
  and adds it to every query, instead of accepting it as a parameter.
- Enforce the same rule underneath with the database, if it supports
  row-level security. It turns a query that forgot the tenant filter into
  an empty result. It does not stop a session that can run arbitrary SQL,
  because any role can `SET` the tenant setting the policies read. In
  PostgreSQL, for example, enforcing it means policies on
  every tenant table with `FORCE ROW LEVEL SECURITY`, an application role
  that is not a superuser, does not own the tables and lacks `BYPASSRLS`
  (superusers and bypass roles always skip the policies, and owners skip
  them unless `FORCE` is set), and the tenant set per transaction with
  `SET LOCAL`, so a pooled connection never carries the previous
  request's tenant.
- Every record carries its tenant, including the ones that "obviously"
  belong to one through a parent.

When a caller asks for a resource in another tenant, answer `not_found`,
not `permission_denied`. To the caller, the resource does not exist. Saying
"you may not see this" confirms that it does, and lets anyone enumerate
other customers' device and site IDs.

## Step 5: resource checks belong in the block

Now the request reaches the *devices* block's handler. The interceptors
have established that a site manager of account A is calling
`ClaimDevice`. What they cannot know is whether *this* claim is valid,
because that depends on data only the block holds:

- **The claim code must match.** The sticker carries the device's serial
  number and its claim code. The block looks the device up by serial, never
  by code, and compares the code against a keyed hash stored at
  manufacture. The keyed hash is computed on every path, whether or not
  the serial exists. That removes the largest timing difference between
  real and invented serials, not every one, and it is enough: serials are
  printed on boxes and are not treated as secret. The code is single-use,
  and attempts are rate-limited per caller and per serial, before the
  keyed hash is computed. A short code
  like `7KQ2-M9XD` has too little entropy to survive offline guessing if a
  plain hash leaked, which is why the hash is keyed. The key lives in the
  key management service, as the
  [next article](/blog/engineering/secrets-configuration-keys) explains.
- **The site must belong to account A.** This is resource-level
  authorization: the caller may claim devices, but only onto their own
  sites. Sites belong to the *accounts* block, which is their
  [only writer](/blog/engineering/finding-the-blocks), so *devices* checks
  this by calling `accounts.v1.SiteService/GetSite` under the caller's
  tenant, a cross-block read. Because that read and the write below are in
  different blocks, they cannot share a transaction. The consistency rule
  has to live in the contract instead: *accounts* refuses to delete a
  site that still has devices, and asks *devices* before it does.
- **The device's state must allow claiming.** A device that is already
  claimed, or retired, cannot be claimed again.

Within the *devices* block, the check of the device's state and the write
must be **atomic**. "One transaction" is not enough on its own. Under the
default isolation level of most databases, two concurrent transactions
can both read "unclaimed" and both write "claimed". Make the write
conditional, so the database enforces the precondition:

```sql
UPDATE devices
SET    state = 'claimed', tenant_id = $1, site_id = $2, claimed_at = now()
WHERE  serial = $3 AND state = 'unclaimed' AND claim_code_mac = ANY ($4);
-- $4: the code's MAC under each claim-code key version still in use.
-- exactly one row updated: claimed. zero rows: reject.
```

This statement has to be reconciled with the row-level security of
Step 4. An unclaimed device has no tenant yet, so a policy that shows each
tenant only its own rows hides it from every claimant, and the `UPDATE`
matches nothing. Loosening the policy so that every tenant can see
unclaimed devices would let any account list them. The narrower answer
is to treat the two writes that move a device across the tenant boundary
as exceptions:

- claiming it out of the unowned pool;
- releasing it back into the pool.

Each one becomes a small database function declared `SECURITY DEFINER`.
Its owner is a role with `BYPASSRLS` that owns nothing but the two
functions and holds exactly `SELECT` and `UPDATE` on `devices`. Each
function sets its `search_path` explicitly, ending with `pg_temp`, so
no object a caller creates can stand in for `devices`. It takes the
tenant from the transaction's setting, not from a parameter, and refuses
to run without one. It contains exactly one conditional `UPDATE`:

```sql
BEGIN; -- so PUBLIC never holds EXECUTE, even briefly
CREATE FUNCTION claim_device(p_serial text, p_site_id uuid, p_code_macs bytea[])
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  t text := nullif(current_setting('app.tenant_id', true), '');
BEGIN
  IF t IS NULL THEN
    RAISE EXCEPTION 'claim_device: no tenant set';
  END IF;
  UPDATE devices
  SET    state = 'claimed', tenant_id = t, site_id = p_site_id, claimed_at = now()
  WHERE  serial = p_serial AND state = 'unclaimed'
    AND  claim_code_mac = ANY (p_code_macs);
  RETURN FOUND;
END;
$$;

REVOKE EXECUTE ON FUNCTION claim_device(text, uuid, bytea[]) FROM PUBLIC;
GRANT  EXECUTE ON FUNCTION claim_device(text, uuid, bytea[]) TO app; -- the application role
COMMIT;
```

PostgreSQL grants `EXECUTE` on every new function to `PUBLIC`, so
without the `REVOKE` any role could call it. The release function has
the same shape, and its `UPDATE` also requires `tenant_id` to equal the
current tenant, so a caller can release only its own devices. The
application role may execute the two functions, and that is its only way
to touch a row outside its tenant. Like the policies, the functions stop
a query that forgot its tenant, not a session that can run arbitrary SQL
and set any tenant it likes.

Releasing is also what a stolen session would use to take a device from
its owner. `ReleaseDevice` therefore requires a step-up: the token's
`auth_time` must be recent and its `acr` must show the expected
authentication strength, and the account's admins are notified of every
release.

If no row was updated, the claim fails. The client gets one answer,
`failed_precondition` ("this device cannot be claimed"), whether the code
was wrong, the device was already claimed or the serial does not exist.
Separate answers would turn the endpoint into an oracle that tells an
attacker which serials exist and which are still unclaimed. A site outside
the caller's tenant answers `not_found`, as above. A malformed serial or
code never gets this far, and so is never MACed: it is
`invalid_argument`, caught by the
[validation rules](/blog/engineering/compounding-value-of-contracts) in
the contract.

This split, coarse checks in interceptors and fine checks in the block, is
also what Annex I of the Cyber Resilience Act asks for in its own terms.
Where the risk assessment makes it applicable, point 2(d) requires
protection from unauthorised access "by appropriate
control mechanisms, including but not limited to authentication,
identity or access management systems", and reporting on possible
unauthorised access. I cover the requirement in the
[Annex I reference](/blog/security/cra-annex-i-requirements). In a block
platform, the evidence for it is the policy table, its tests and the
access-denied events that the
[audit article](/blog/engineering/audit-log-observability) records.

## Calls between blocks

The request is not finished when `ClaimDevice` writes its row. A newly
claimed device should also get default alert rules from the *alerts*
block. That raises two questions every block platform has to answer.

**How does the second block find out?** Calling *alerts* directly after
the commit is a dual write. If the call fails, or the process dies between
the two, the device is claimed and has no rules, and nothing notices.
The robust pattern is an **outbox**: in the same transaction as the
conditional update, *devices* inserts a `DeviceClaimed` event into an
outbox table. A relay delivers outbox rows to *alerts*, retrying until
they are acknowledged, and *alerts* processes each event idempotently,
keyed by the event's ID. Either both the claim and the event exist, or
neither does.

**Whose identity does the delivery carry?** There are two sound answers,
and one unsound one.

- **On behalf of the user.** The call carries the original principal, and
  the *alerts* block applies its own policy and tenant checks as if the
  site manager had called it directly. This fits synchronous calls for
  something the user could do themselves.
- **As the service, with the user recorded.** The relay calls *alerts* as
  the `devices` service, and the policy table grants that service exactly
  one procedure, such as `/alerts.v1.RuleService/CreateDefaultRules`. The
  tenant comes from the event, which *devices* wrote inside its own
  tenant-scoped transaction, not from a request body anyone could fill
  in. The original user travels with it as the *actor*, with the service
  as *via*, so the audit trail still says who caused the change. A service
  identity that can assert *any* tenant for *any* procedure is a
  confused deputy. Grant it narrowly.
- **Trust anything internal.** This is the unsound one: skipping
  authorization for calls that come from "inside". The network boundary is
  not a security boundary, and the first compromised block becomes every
  block.

In a single binary, the same rule holds. Inter-block calls go through the
generated client and the same interceptors, even when the transport is
in-process. They are cheap, and they keep the boundary real.

## From day one

- **An identity provider** for authentication (OIDC/OAuth 2.0), hosted or
  self-run. Your code only validates tokens.
- **An authentication interceptor** that enforces `typ`, an algorithm
  allowlist bound per key, key selection by `kid` from a configured JWK
  Set (never from token headers), exact `iss`, your own `aud`, and
  `exp`/`nbf`/`iat` with seconds of leeway.
- **A key set refreshed on a maximum age** of 5 to 15 minutes as well as
  on an unknown `kid`, and an operator command that drops a `kid` at once.
- **One principal type** for users, services and devices, carried in the
  request context. Roles and tenant are resolved by your own blocks, and
  users are keyed by (`iss`, `sub`), never `sub` alone.
- **Device identity by client certificate**, issued at provisioning, with
  the private key in hardware where the device allows it, a forwarded
  certificate header accepted only from your load balancer, and a
  revocation check on every request, or connections closed on revocation.
- **A policy table keyed by procedure**, deny by default, with two tests:
  every registered procedure has a rule, and every rule names a real
  procedure.
- **Tenant from the principal, never the request**, applied in the data
  layer, with `not_found` for cross-tenant access.
- **Resource checks in the block**, enforced by conditional writes, with
  one error for every kind of invalid claim.
- **Two `SECURITY DEFINER` functions** as the only way across the tenant
  boundary: `EXECUTE` revoked from `PUBLIC` and granted to the application
  role alone, an explicit `search_path` ending in `pg_temp`, no run
  without a tenant, and release limited to the caller's own tenant.
- **A step-up for `ReleaseDevice`**: recent `auth_time`, the expected
  `acr`, and a notice to the account's admins.
- **An outbox** for every follow-up that another block must see, instead
  of a direct call after the commit.

## Can wait

- **Relationship-based authorization** in the style of Google's Zanzibar,
  "a global system for storing and evaluating access control lists". OWASP
  recommends attribute- and relationship-based models over plain roles,
  and the three layers above already combine roles with attributes (kind,
  tenant, site ownership). Wait until permissions are shared at the level
  of individual resources, for example a device shared with a contractor
  for a week. The signal is resource-level checks multiplying across
  blocks.
- **An external policy engine.** Wait until the policy no longer fits in a
  reviewed table plus block-level checks, or until non-engineers need to
  change it.
- **Certificate-bound tokens for users.** Wait until bearer-token theft is
  a realistic threat for your users, for example with high-value
  operations or a partner API. For devices, plan for it from the start.
- **Enterprise single sign-on per customer.** Wait until a customer asks
  for it. With users keyed by (`iss`, `sub`) from day one, or with every
  customer's identity provider federated through your one identity
  provider, it is configuration, not a redesign, and one customer's
  identity provider cannot mint another customer's user.
- **Workload identity infrastructure** such as SPIFFE. Wait until blocks
  run as separate deployments that call each other over the network.

The next article covers the material this request depended on without
showing it: the keys that signed the token, the certificate the device
presented and the database credentials the block used.
[Secrets, configuration and keys](/blog/engineering/secrets-configuration-keys).
