---
title: 'Testing the blocks: security properties as tests'
seoTitle: 'Testing the blocks: contracts, tenancy, races and fuzzing'
description: 'What the schema already proves, contract tests through the wire format, the security properties of earlier articles turned into tests (tenant isolation, RLS, indistinguishable errors, the claim race, the hash chain), and fuzzing, in proportion to the product.'
date: 2026-12-06
tags:
  - testing
  - fuzzing
  - contract testing
  - multi-tenancy
  - connectrpc
  - secure by design
  - minimum scalable product
about:
  - name: Go fuzzing
    url: https://go.dev/doc/security/fuzz
    type: CreativeWork
mentions:
  - name: OWASP Application Security Verification Standard
    url: https://asvs.owasp.org/
    type: CreativeWork
    identifier: 'ASVS 5.0.0'
  - name: Connect protocol specification
    url: https://connectrpc.com/docs/protocol/
    type: CreativeWork
  - name: PostgreSQL row security policies
    url: https://www.postgresql.org/docs/current/ddl-rowsecurity.html
    type: CreativeWork
  - name: Cyber Resilience Act, Regulation (EU) 2024/2847
    url: https://eur-lex.europa.eu/eli/reg/2024/2847/oj
    type: Legislation
    identifier: 'Regulation (EU) 2024/2847'
---

**Key takeaways**

- A block's tests answer the threat model's last question, "Did we do a
  good enough job?". Each threat entry names the test that proves its
  control works.
- **Don't test what the schema already proves.** Compatibility, message
  shapes and validation rules are checked by `buf` and by protovalidate,
  which has its own conformance suite. Test the behaviour behind the
  contract instead.
- Contract tests go **through the wire format**: a real HTTP server, the
  real interceptors and a plain HTTP client. The Connect protocol is
  simple enough to call with the standard library.
- The security properties of earlier articles become tests:
  - tenant isolation, with RLS checked as the **application role**;
  - errors that cannot be told apart;
  - a race in which exactly one claim wins;
  - a throttle that never locks the buyer out;
  - an audit write that fails closed;
  - a hash chain that detects tampering.
- **Fuzz the code that turns bytes into meaning**, such as canonicalising
  a claim code before it is MACed. Go has done this natively since 1.18.
- Scale rigour with the product. OWASP's ASVS level 1 is where an early
  product starts. Mutation testing, consumer-driven contracts and
  continuous fuzzing come later, each with its signal.

_Part of a series on building digital products as small platforms of
secure blocks. Start with
[the manifesto](/blog/engineering/minimum-scalable-product); the previous
article is
[The paved road](/blog/engineering/paved-road)._

## The fourth question

The [Threat Modeling Manifesto](https://www.threatmodelingmanifesto.org/)
ends with a question most teams never get to: "Did we do a good enough
job?" The [threat-model article](/blog/engineering/threat-model-the-blocks)
gave it a concrete form. Every threat whose control is in place has a
`test` field that names the test proving the control works. Open
threats have none yet. The
[paved road](/blog/engineering/paved-road) runs those tests on every
change that could affect them.

This article fills in that field. It does not survey testing in
general. It takes the controls the previous five articles built around
`ClaimDevice` and asks, for each one, what test would fail if the control
were removed. A security control without such a test is a claim. With
one, it is a property the build defends.

The Cyber Resilience Act asks for the same thing in its own vocabulary.
Annex I, Part II point 3 requires "effective and regular tests and
reviews", and the Commission's guidance reads "regular" as checking
whether new threats call for new tests. I cover the point in the
[Annex I reference](/blog/security/cra-annex-i-requirements). A threat
file whose entries name their tests is that check, written down.

## In proportion to the product

Testing has no natural upper limit, so a minimum scalable product needs
an explicit lower one and a rule for raising it. Two published scales
help.

**How rigorous.** OWASP's
[Application Security Verification Standard](https://asvs.owasp.org/),
version 5.0.0, sorts its requirements into three levels. Level 1 "contains
the minimum requirements to consider when securing an application and
represents a critical starting point". Of Level 2 it says "Most
applications should be striving to achieve this level of security". It
is explicit that the level should match the organisation: "an
early-stage startup that is only collecting limited sensitive data may
decide to focus on Level 1". Level 1 is a checklist a small team can
read quickly, and it is the day-one floor this article assumes.

**How big.** Google's testing blog
[sorted tests by size](https://testing.googleblog.com/2010/12/test-sizes.html)
rather than by type. Small tests have no network, database or file
system access. Medium tests may use a database and the file system, with
network access limited to localhost. Large tests may use anything. In
*Software Engineering at Google*, the
[testing chapter](https://abseil.io/resources/swe-book/html/ch11.html)
adds the defining constraint of the smallest: "small tests must run in
a single process."

The paved road's contract asks each block for a `test` target that needs
no network beyond localhost, which is the small and medium sizes. Most of
the security tests below are medium. They need a real database, because
the property they check lives in the database. Large tests across
deployed blocks come later, if at all.

## What the schema already proves

The cheapest test is the one you don't have to write. Several properties
of a block are already checked by machinery the earlier articles set up,
and testing them again by hand adds cost without adding confidence:

- **Compatibility.** `buf breaking`, configured in the
  [compounding-value article](/blog/engineering/compounding-value-of-contracts),
  fails any change that would break a deployed client. A hand-written
  test that old clients still work duplicates it, and usually covers
  less.
- **The validation library.** protovalidate's own
  [conformance tests](https://github.com/bufbuild/protovalidate/tree/main/tools/protovalidate-conformance)
  "ensure the correct behavior of any `protovalidate` implementation".
  You do not need to test that a `string.pattern` rule rejects what the
  pattern rejects.
- **The protocol.** Connect's
  [conformance suite](https://github.com/connectrpc/conformance) tests
  interoperability "across the Connect, gRPC, and gRPC-Web protocols". It
  matters if you write your own Connect implementation. It does not
  matter for a product that uses the official ones.
- **Policy coverage.** The descriptor walk from the
  [identity article](/blog/engineering/identity-and-authorization-block)
  already fails the build when a procedure has no policy rule.

What the schema cannot prove is whether the rules you wrote are the
rules you meant. A claim-code pattern that accidentally accepts lowercase
letters passes every conformance test. The test worth writing is a short
table per message: a few values just inside and just outside each rule,
written by someone who knows what the field means.

## Contract tests through the wire

The next layer up tests a block the way its clients use it: over HTTP,
through every interceptor, with a real request body. The obvious way is
to use the generated client. The less obvious way is better for security
tests: send raw requests.

The Connect protocol makes this easy. A unary call is a POST with a JSON
body, and an error comes back as a JSON object whose `code` field holds
the error code, as in `{"code": "unavailable"}`. The
[protocol specification](https://connectrpc.com/docs/protocol/) says the
error body is "a JSON-serialized Error" with "a code, an optional message,
and an optional array of details". A security test can therefore use
`net/http/httptest` from the standard library, start the block's real
handler with its real interceptors, and talk to it like any client,
including a hostile one:

```go
// claim calls ClaimDevice the way any HTTP client can, and returns the
// Connect error code, or "" on success.
func claim(t *testing.T, srv *httptest.Server, token, body string) string {
	req, err := http.NewRequest(http.MethodPost,
		srv.URL+"/devices.v1.DeviceService/ClaimDevice", strings.NewReader(body))
	if err != nil {
		t.Error(err)
		return "transport"
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Authorization", "Bearer "+token)
	res, err := srv.Client().Do(req)
	if err != nil {
		t.Error(err)
		return "transport"
	}
	defer res.Body.Close()
	if res.StatusCode == http.StatusOK {
		return ""
	}
	var e struct{ Code string `json:"code"` }
	if json.NewDecoder(res.Body).Decode(&e) != nil || e.Code == "" {
		return fmt.Sprintf("http_%d", res.StatusCode) // not a Connect error
	}
	return e.Code
}
```

The raw form matters for four reasons:

- **The test can send what a generated client never would**: a missing
  token, a token for another audience, an extra field, a duplicated
  field, a body larger than the limit. Attackers don't use your
  generated clients.
- **It tests the bytes the client sees.** The
  [identity article](/blog/engineering/identity-and-authorization-block)
  argued that every invalid claim must produce the same answer. "The
  same" means the same bytes on the wire, not the same Go error value
  before serialisation.
- **The helper never mistakes a failure for a success.** A response
  from a proxy, or one with an empty body, comes back as `http_502` or
  similar, not as the empty string that means success.
- **The helper reports transport errors with `t.Error`**, which is
  allowed from any goroutine, so the same helper works in the race test
  below. `t.Fatal` is not allowed there.

This is also where consumer-driven contract testing usually comes up.
[Pact](https://docs.pact.io/), "a code-first consumer-driven contract
testing tool", solves a real problem: in a system whose contracts are
implicit, the consumers' tests are the only record of what they rely
on. In a schema-first monorepo the contract is explicit, every consumer
is generated from it in the same pull request, and `buf breaking`
guards compatibility. Pact-style tests earn their place when a consumer
lives outside the repository, and that goes under "can wait".

## The security properties, as tests

Each test below exists because an earlier article made a claim. The name
in bold is what it would be called in the threat file's `test` field.

### Tenant isolation: the second tenant sees nothing

The [identity article](/blog/engineering/identity-and-authorization-block)
pinned the tenant into the request context and enforced it in the data
layer. The test needs two tenants, A and B, each with a site and a
device. Then:

- **`TestTenantIsolation_Reads`**: for every read procedure, B asks for
  A's resources by ID, and every answer is `not_found`. Not
  `permission_denied`, which would confirm the resource exists.
- **`TestTenantIsolation_Writes`**: B tries to claim a device onto A's
  site, and the answer is `not_found` from the cross-block `GetSite`
  check.

The read test can be driven from the descriptors, like the policy walk.
Every procedure marked `NO_SIDE_EFFECTS` that takes a resource ID gets
called with A's IDs and B's token. A new read procedure is then covered
by the test as soon as it exists.

### Row-level security, as the role that runs in production

The second line of defence is the database. Here the most common test
mistake is also the most dangerous one, because it makes a broken
control look like a working one. PostgreSQL's
[documentation](https://www.postgresql.org/docs/current/ddl-rowsecurity.html)
states the rule: "Superusers and roles with the `BYPASSRLS` attribute
always bypass the row security system when accessing a table". A test
suite that connects as the user who ran the migrations is connecting as
a role the policies may not apply to, and its RLS tests pass for the
wrong reason. The identity article lists the role setup that prevents
this; the test proves it is in place. **`TestRLS_AsAppRole`** runs against a real
PostgreSQL started for the test, as a medium test.
[Testcontainers for Go](https://golang.testcontainers.org/) is one way
to "create and clean up container-based dependencies". The fixture
seeds devices for two tenants and some unclaimed ones. The policies read
the tenant with `nullif(current_setting('app.tenant_id', true), '')`.
With its second argument, `current_setting` returns NULL instead of
failing on a session where the setting was never made. On a pooled
connection after an earlier `SET LOCAL`, it returns an empty string
instead. `nullif` turns both into NULL, which matches no row. The test connects as the
application role and checks that each assertion holds:

```sql
-- connected as the application role, not the owner
BEGIN;
SELECT count(*) FROM devices;            -- 0: no tenant set, no rows
SET LOCAL app.tenant_id = 'tenant-a';
SELECT count(*) FROM devices;            -- > 0: tenant A's rows are visible
SELECT count(*) FROM devices
 WHERE tenant_id IS DISTINCT FROM 'tenant-a';  -- 0: no other tenant, no unclaimed
COMMIT;
SELECT current_setting('app.tenant_id', true);  -- empty: nothing leaks
```

The positive count matters. Without it, a policy that hides every row
passes every other check. `IS DISTINCT FROM` counts the unclaimed rows,
whose tenant is NULL, which a plain `<>` would silently skip. The last
line checks the pooled-connection hazard from the identity article:
after the transaction, the setting is gone, so the next request on the
same connection starts with no tenant.

Two more checks belong in the same test. The first queries the role's
attributes, and fails if the application role owns any table or has
`BYPASSRLS`. The second checks that the only way past the policies is
the identity article's pair of `SECURITY DEFINER` functions for claiming
and releasing. Their owner must hold exactly `SELECT` and `UPDATE` on
`devices` and no other privilege. No role other than the application
role and the functions' owner may have `EXECUTE` on them, `PUBLIC`
included, and each must set its
own `search_path`. Calling the claim function with no tenant set must
raise an error. That turns a deployment mistake into a red build.

These tests prove that a forgotten tenant filter returns nothing. They
do not prove more than that: a session that can run arbitrary SQL can
set any tenant, so RLS is a backstop for bugs, not a boundary against an
attacker inside the database.

### Every invalid claim looks the same

**`TestClaimDevice_IndistinguishableFailures`** is a table test over
the cases that must not be told apart:

- a wrong code;
- an unknown serial;
- a device that is already claimed;
- a retired device.

Each case uses the raw helper. The test does not stop at checking that
each code is `failed_precondition`. It compares the full response bodies
byte for byte, and fails if any two differ. A detail message that
mentions "already claimed" is exactly the leak the single error code was
meant to prevent, and only a byte comparison catches it.

Timing is the other channel. A test can't prove two paths take the same
time, but it can check the structural cause of the largest difference.
For every request that passes the throttle, the HMAC of the submitted
code must be computed before the lookup, for an unknown serial and a
valid one alike. A malformed serial never reaches the handler: it is
`invalid_argument` from the validation rules. A unit test with a
counting fake for the MAC function can check that it is called once per
live key version, whatever the outcome. This removes the largest timing
difference, not every one, which is acceptable because serials are
printed on boxes and are not treated as secret.

The throttle's answer belongs in the same table. Once a serial is
throttled, the response must be identical whether the serial exists or
not. Otherwise the throttle reopens the oracle that the single error
code closed.

### The claim race: exactly one wins

The identity article replaced "read, check, write" with a conditional
`UPDATE`, because two transactions can both read "unclaimed". The test
for it is the race itself:

```go
func TestClaimDevice_ExactlyOneWins(t *testing.T) {
	srv, dev := newServerWithUnclaimedDevice(t) // real DB, real interceptors
	const n = 20
	toks := make([]string, n)
	for i := range n {
		toks[i] = tokenForNewAccount(t, i) // n tenants, before any goroutine
	}
	var wins atomic.Int32
	var wg sync.WaitGroup
	for i := range n {
		wg.Add(1)
		go func() {
			defer wg.Done()
			if claim(t, srv, toks[i], dev.ClaimBody(i)) == "" {
				wins.Add(1)
			}
		}()
	}
	wg.Wait()
	if got := wins.Load(); got != 1 {
		t.Fatalf("%d claims succeeded, want exactly 1", got)
	}
}
```

The snippet needs Go 1.22 or later, for `range n` and for a fresh `i`
in each iteration. The race detector the paved road enables does not
replace this test.
Go's documentation says it "only finds races that happen at runtime",
and it finds races on memory, inside one process. This race is between
two database transactions, and only a test that creates it can show
that the database settles it. Twenty concurrent claims are not a proof,
but a version of the handler that reads before it writes fails this test
often enough to be caught.

### The throttle never locks the buyer out

The [threat-model article](/blog/engineering/threat-model-the-blocks)
found that a hard lockout per serial lets anyone lock a buyer out of
their own device. **`TestClaimDevice_ThrottleNeverLocks`** encodes the
decision it led to. With a fake clock, many attacker accounts, in
parallel, keep sending wrong codes for one serial, and never stop. A
single attacker would only test the per-account limit, which is the
easy half. Meanwhile, the buyer's account sends the right code. The test
asserts that the buyer's delay never exceeds the cap on the per-serial
delay, however long the attack goes on, and that the claim succeeds
within that cap. A second assertion checks that the campaign produced an
alert event. A third case takes the throttle's store down, and checks
that claims still succeed or fail on the code alone and that an alert
fires. Without a fake clock, this test would either sleep or not exist,
so the throttle takes its clock as a dependency from the start.

### Audit fails closed

The [audit article](/blog/engineering/audit-log-observability) wrote the
`AuditEvent` through the outbox, in the same transaction as the change,
and made mutating calls fail if it could not be written.
**`TestAudit_FailsClosed`** makes the outbox insert fail and checks two
things: the claim returns an error, and the device is still unclaimed. A
companion test checks the other half, the best-effort path: a denied
call, such as B's attempt on A's site, writes no outbox row and
produces exactly one audit event through the buffer, with outcome
`not_found` and no claim code. A third test fills the buffer and checks
that the drop is counted and alerted on.

### The hash chain detects tampering

In the audit article, an anchor is a pair of a sequence number and a
head hash, written by a separate anchoring job under its own identity,
not by the relay. `Verify` takes a run of entries and every anchor in
that range, and checks the chain against each anchor at the anchor's
sequence number, not only against the latest head. Its tests are the
attacks it exists to detect. Starting from a valid chain, each case
makes one change:

- edit one byte of one record;
- delete a record from the middle;
- swap two adjacent records;
- truncate the last record without moving the anchored head;
- rewrite a middle record and recompute the rest of the chain: the new
  head is self-consistent, so verification must fail against the
  earlier anchors.

Each modified chain must fail verification, and the original must pass.
Two more cases check the rest of the design. Destroying the day key
that sealed a record's `source_ip` leaves the chain verifiable, because
the chain hashes the ciphertext. And the anchoring job, given a chain
that does not extend its previous anchor, writes no new anchor and
raises an alert. One more case documents a limit rather than a defence:
records appended
after the last anchor and then removed, together with the head, before
the next anchor are not detected. The audit article describes this
window, and the test pins it, so that anyone shortening the anchoring
interval can see what it buys.
These are small tests, with no database and no network. They are also
the kind of test that rots silently if nobody writes them down, because
`Verify` is only called by an auditor, rarely, and when it matters.

### Rotation keeps working

The [secrets article](/blog/engineering/secrets-configuration-keys)
designed for two valid key versions at once. **`TestKeyRing_Overlap`**
signs a token with the old key, adds the new one, and checks that both
verify. It then retires the old key and checks that its tokens are
refused while new ones still pass, and that a `kid` dropped by the
operator command is refused on the next request. The same structure
applies to the device CA's intermediate. The claim-code HMAC key
differs, because a sticker cannot be re-keyed.
**`TestClaimCodeKey_Rotation`** makes stock under the old version,
rotates, and makes new stock under the new one. Both batches must claim.
Retiring the old version must be refused while any device made with it
is unclaimed, and allowed once the last one is claimed. Rotation that
is never exercised in a test tends to fail the first time it is needed,
during an incident.

## Fuzz the code that turns bytes into meaning

The tests above check properties someone thought of. Fuzzing looks for
inputs nobody thought of. Go has supported it "in its standard
toolchain beginning in Go 1.18", per the
[Go fuzzing documentation](https://go.dev/doc/security/fuzz): a fuzz test
is a function named `FuzzXxx` that "accepts only a `*testing.F`", with
seed inputs added through `f.Add` and a target passed to `f.Fuzz`.

Fuzzing pays where input is turned into meaning. The *devices* block
has a sharp example. The claim code is compared as an HMAC of its bytes,
so `7KQ2-M9XD`, `7kq2m9xd` and ` 7KQ2-M9XD ` produce three different
MACs unless they are canonicalised first. A canonicaliser that misses a
case locks out a buyer who typed their code correctly. One that maps two
different codes to the same output weakens the code. The fuzz test
below checks the two properties that are easy to state: the output is
always in canonical form, and canonicalising twice changes nothing. A
fuzzer checks them against inputs no table would include:

```go
func FuzzCanonicalClaimCode(f *testing.F) {
	for _, s := range []string{"7KQ2-M9XD", "7kq2m9xd", " 7KQ2-M9XD ", "", "7KQ2-M9X"} {
		f.Add(s)
	}
	f.Fuzz(func(t *testing.T, in string) {
		out, err := CanonicalClaimCode(in)
		if err != nil {
			return // rejecting input is fine; panicking is not
		}
		if !canonicalForm.MatchString(out) {
			t.Fatalf("CanonicalClaimCode(%q) = %q: not canonical", in, out)
		}
		again, err := CanonicalClaimCode(out)
		if err != nil || again != out {
			t.Fatalf("not idempotent: %q -> %q -> %q", in, out, again)
		}
	})
}
```

Running `go test -fuzz=FuzzCanonicalClaimCode` explores inputs. When it
finds a failure, Go writes the input under `testdata/fuzz/`, and from
then on it is "run by default with `go test`, serving as a regression
test once the bug has been fixed". Fuzzing in CI is optional. The
corpus it leaves behind is not.

The second target is the edge of every block: arbitrary bytes as a
request body. The property is that the block answers with
`invalid_argument` or a valid result, and never panics or returns
`internal`. A fuzz target that sends `[]byte` input through the decode
and validation path, without the network, checks this for every message
type. A bug there is reachable by anyone who can open a connection.

## What not to test

Leaving things out is part of the method, and three omissions are
deliberate:

- **No mocked database in security tests.** Row-level security, the
  conditional `UPDATE` and the outbox transaction are properties of the
  database. A mock would pass, because it implements what the test
  author believed, not what PostgreSQL does.
- **No snapshot tests of generated code.** The drift check on the paved
  road already fails when generated code differs from the schema.
- **No tests of third-party behaviour** beyond the edge where your code
  depends on it. Test that your token validator rejects an expired
  token. Don't test the JWT library's date parsing.

## From day one

- **A `test` field in each threat entry**, naming the test that proves
  the control.
- **One boundary-value table per request message**, checking that the
  validation rules mean what you intended.
- **Contract tests over raw HTTP** with `httptest`, the real handler and
  the real interceptors.
- **Tenant isolation tests for reads and writes**, driven from the
  descriptors for reads.
- **RLS tests as the application role**, against a real PostgreSQL, plus
  a check that the role owns nothing and cannot bypass RLS, and that no
  role but it and their owner can execute the two `SECURITY DEFINER`
  functions.
- **Byte-identical failure responses** for every invalid claim.
- **The concurrent claim test**: exactly one wins.
- **Throttle, audit and hash-chain tests**, as above, with an injected
  clock, many attacker accounts in parallel, and every anchor in range
  checked.
- **A key-rotation overlap test** for the token signing keys, and a
  rotation test for the claim-code HMAC key in which the old version
  stays verify-only until its stock is claimed.
- **Fuzz targets for canonicalisation and the request edge**, with their
  corpora committed.
- **ASVS Level 1** as the checklist for anything the tests don't cover.

## Can wait

- **ASVS Level 2.** Move up when the product handles more sensitive
  data or larger customers, or a security questionnaire asks for it.
- **Continuous fuzzing.** Run fuzzers on a schedule, beyond the
  committed corpus, when a block parses complex input such as firmware
  images or device telemetry formats. For open-source components,
  [OSS-Fuzz](https://google.github.io/oss-fuzz/) is "a free service that
  runs fuzzers for open source projects", and it supports Go.
- **Consumer-driven contract tests.** Wait until a consumer lives
  outside the monorepo, such as a partner integration, where the schema
  check no longer sees its code.
- **Connect conformance tests.** Only needed if you write your own
  protocol implementation.
- **Rotation tests for the device CA's intermediate.** Add them before
  the first planned rotation of the intermediate.
- **Mutation testing** of the security tests. Wait until the suite is
  large enough that you no longer know whether a test would fail if
  its control were removed.
- **Load tests against resource exhaustion.** OWASP lists
  "Unrestricted Resource Consumption" as
  [API4:2023](https://api-security.owasp.org/editions/2023/en/0x11-t10).
  Add load tests when traffic grows enough that limits set by guesswork
  start to matter.

These ten articles have followed one product from its first blocks to
the tests that defend them. The rest of the series turns to change over
time: [updating devices and contracts safely](/blog/engineering/updates-and-lifecycle),
[data and privacy as a block](/blog/engineering/data-and-privacy-block),
and [the point where the blocks become a platform](/blog/engineering/from-blocks-to-platform). The
[manifesto](/blog/engineering/minimum-scalable-product#the-series) lists
what comes next.
