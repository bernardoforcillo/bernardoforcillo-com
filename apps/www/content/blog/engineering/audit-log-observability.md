---
title: 'Audit log and observability: what a request leaves behind'
seoTitle: 'Audit log and observability as shared platform blocks'
description: 'Audit and observability answer different questions. The audit record, what never goes in a log, hash-chained tamper evidence, and OpenTelemetry from the same interceptors.'
date: 2026-12-06
tags:
  - audit log
  - observability
  - opentelemetry
  - logging
  - tamper evidence
  - secure by design
  - minimum scalable product
about:
  - name: OWASP Logging Cheat Sheet
    url: https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html
    type: CreativeWork
mentions:
  - name: OpenTelemetry
    url: https://opentelemetry.io/
    type: Thing
  - name: W3C Trace Context
    url: https://www.w3.org/TR/trace-context/
    type: CreativeWork
  - name: RFC 6962, Certificate Transparency
    url: https://www.rfc-editor.org/rfc/rfc6962
    type: CreativeWork
    identifier: 'RFC 6962'
  - name: General Data Protection Regulation, Regulation (EU) 2016/679
    url: https://eur-lex.europa.eu/eli/reg/2016/679/oj
    type: Legislation
    identifier: 'Regulation (EU) 2016/679'
  - name: Cyber Resilience Act, Regulation (EU) 2024/2847
    url: https://eur-lex.europa.eu/eli/reg/2024/2847/oj
    type: Legislation
    identifier: 'Regulation (EU) 2024/2847'
---

**Key takeaways**

- **Audit** and **observability** are two different blocks, even though
  the same interceptors feed both.
  - Audit answers "who did what, to which resource, with what outcome".
    Every committed change has its record, kept for a long time and
    tamper-evident.
  - Observability answers "why is it slow or failing". It is sampled,
    short-lived and disposable.
- The audit record is a contract like any other: a protobuf message with
  the caller, the procedure, the resource, the outcome and the trace ID.
  It is written by an interceptor, never by features.
- Audit by **deny-by-default** too. Every procedure is audited unless
  its schema marks it as free of side effects. Denied and unauthenticated
  attempts are audited too, best-effort, with every drop counted.
- Never log directly what OWASP says to remove, mask, hash or encrypt,
  such as session identifiers, access tokens, passwords, keys and
  sensitive personal data. Record
  identifiers chosen from an allowlist, never the request message.
- Make the log tamper-evident with a **hash chain**. A separate job
  anchors its position and head in write-once storage. Move to Merkle trees, as in Certificate
  Transparency, when outsiders need proof.
- For observability, use **OpenTelemetry** (a CNCF graduated project) and
  **W3C Trace Context**. Name spans and attributes with the RPC semantic
  conventions, so the trace ID joins a slow trace to the audit record of
  the same call.

_Part of a series on building digital products as small platforms of
secure blocks. Start with
[the manifesto](/blog/engineering/minimum-scalable-product); the previous
article is
[Secrets, configuration and keys](/blog/engineering/secrets-configuration-keys)._

## Two questions, two blocks

The `ClaimDevice` request has now been
[authenticated and authorised](/blog/engineering/identity-and-authorization-block),
and served with [keys and secrets](/blog/engineering/secrets-configuration-keys)
that can be rotated without an outage. The sensor is claimed. Months
later, two very different people will come looking for traces of that
request.

The first is a customer's administrator, or your support team, or an
investigator after an incident: *who claimed this sensor onto that site,
and when?* The answer must exist for every claim, be trustworthy and
still be there next year.

The second is an engineer on call: *why did claims take four seconds this
afternoon?* The answer needs timing, the chain of calls between blocks and
error rates. It is valuable for days, not years, and losing a fraction of
it to sampling costs nothing.

These are the **audit log** and **observability**. They are routinely
merged into "the logs", and the merger hurts both:

- Audit records drown in debug noise.
- Retention is set for the cheapest case.
- Sampling silently drops the one record an investigation needed.
- Secrets that a debug line printed end up kept for a year.

In a block platform they are two shared blocks, fed by the same
interceptors and kept apart from there on.

```tikz One call, two outputs: the audit record and telemetry.
% Alt: A request passes through the interceptor chain: authentication, authorization and validation, then the handler. From the interceptors, two outputs branch off. To the left, a highlighted audit store, labelled "every change, never sampled; denials best-effort; allowlisted fields, hash-chained, kept long". To the right, a telemetry pipeline labelled "OpenTelemetry: traces, metrics, logs; sampled; short retention". A dashed line labelled "trace ID" connects the two, showing that the audit record carries the trace ID of the same call.
\begin{tikzpicture}[st/.style={box, text width=3.2cm, font=\footnotesize}, tl/.style={box, text width=3.3cm, font=\scriptsize}]
  \node[st] (req) at (0,3.2) {ClaimDevice request};
  \node[st] (ic) at (0,1.9) {interceptors: authn, authz, validation};
  \node[st] (h) at (0,0.6) {devices handler};
  \draw[flow] (req) -- (ic);
  \draw[flow] (ic) -- (h);
  \node[hot, text width=3.3cm, font=\scriptsize] (aud) at (-3.7,-0.9) {\textbf{audit store}: every change, never sampled; denials best-effort; allowlisted fields, hash-chained, kept long};
  \node[tl] (tel) at (3.7,-0.9) {\textbf{telemetry}: OpenTelemetry traces, metrics, logs; sampled; short retention};
  \draw[flow] (ic.west) -| (aud.north);
  \draw[flow] (ic.east) -| (tel.north);
  \draw[densely dashed] (aud.east) -- node[note, above] {trace ID} (tel.west);
\end{tikzpicture}
```

## The audit record is a contract

OWASP's Logging Cheat Sheet says application logs "must record 'when,
where, who and what' for each event". In a platform where every operation
is a named procedure and every caller is a
[principal](/blog/engineering/identity-and-authorization-block), each of
those has a precise value, and the record can be a protobuf message like
any other contract:

```protobuf
message AuditEvent {
  string event_id = 1;                      // unique, for deduplication
  google.protobuf.Timestamp time = 2;       // when
  string procedure = 3;                     // what: /devices.v1.DeviceService/ClaimDevice
  Principal actor = 4;                      // who: kind, subject ID, tenant, client ID
  repeated ResourceRef resources = 5;       // on what: device 9f3e..., site 6f1c...
  string outcome = 6;                       // Connect code name: ok, permission_denied...
  string trace_id = 7;                      // join key to observability
  bytes source_ip = 8;                      // security events only, sealed under a per-day key
}
```

Because it is a contract, it gets everything contracts get:

- reviewed changes;
- generated readers in every language, for the support tool and the export
  a customer asks for;
- [`buf breaking`](/blog/engineering/compounding-value-of-contracts) to
  stop a change from silently breaking last year's records.

Because an **interceptor** builds it, it exists for every audited call
without any feature author remembering to write it.

### Written in the same transaction as the change

"Every call" hides a hard problem. If the interceptor writes the record to
a separate store after the handler returns, the two writes can disagree.
The process can crash after the claim commits and before the audit write,
leaving a claimed device with no record of who claimed it. Or the handler's
transaction can roll back after the interceptor has written "ok". Either
way, the log is no longer complete, and an incomplete audit log is worth
much less than one that is.

The fix is the same **outbox** the
[identity article](/blog/engineering/identity-and-authorization-block)
used for the call to *alerts*. The interceptor builds the `AuditEvent`
and hands it to the block through the request context. The block's data
layer inserts it into an outbox table **in the same database transaction**
as the change it describes. A relay then ships outbox rows to the audit
store, in order, and deletes them once they are acknowledged. A committed
claim always has its record, and a rolled-back one never does.

Only successful changes go through the outbox. Every other outcome,
whether denied, unauthenticated, or rejected by the handler (a wrong
claim code, a foreign site), leaves no committed transaction to carry
its record. Those records are best-effort. The interceptor writes them
through a bounded, persistent buffer, so a slow audit store does not
block requests and a restart does not lose what was queued. The bound
matters, because unauthenticated calls cost an attacker nothing.
Repeated unauthenticated events are aggregated per source and time
window, into one record with a count. When the buffer is still full,
events are dropped, and the drops are counted and alerted on, so a gap
is visible rather than silent. Best-effort records are kept in their
own stream, outside the hash chain of changes described below, so a
dropped one never breaks it.

For mutating procedures, choose a policy for when even the outbox cannot
be written: **fail closed**. A change that cannot be audited is not
made.

### What gets audited

Which calls are audited is a policy decision, and it should default to
yes, as authorization does. Protobuf method options include an
`idempotency_level`, which a method can set to `NO_SIDE_EFFECTS`. That
gives the audit interceptor a rule that needs no list to maintain:

- **Every procedure is audited** unless its schema declares it free of
  side effects.
- **Denied and unauthenticated attempts are audited too**, including
  for read-only procedures, on the best-effort path above. A burst of
  `permission_denied` from one principal is exactly what an
  investigation looks for, and an aggregated count still shows it.
- **Reads of sensitive data** can opt in to auditing with a custom
  method option, even though they have no side effects.

A new mutating procedure added next month is audited automatically,
because nobody marked it otherwise.

Two cautions come with using the option this way. First, it is now a
self-declared opt-out from auditing, so setting it deserves the same
review as an authorization rule. A lint that flags every new
`NO_SIDE_EFFECTS` in a pull request is enough. Second, in Connect the
same option also allows a procedure to be called with HTTP `GET`, with
the request message encoded in the URL's query string. URLs end up in
load balancer, CDN and proxy access logs that the audit interceptor never
sees. A side-effect-free procedure whose request contains anything
sensitive should not be exposed over `GET`.

## What never goes in a log

The fastest way to turn a log into a liability is to write the request
message into it. OWASP lists what should not be recorded directly. It
should instead be "removed, masked, sanitized, hashed, or encrypted":

- session identification values;
- access tokens;
- authentication passwords;
- encryption keys and other primary secrets;
- sensitive personal data and some forms of personally identifiable
  information.

For `ClaimDevice`, the request contains a claim code, which is
effectively a password for an unclaimed device. Its `Authorization` header
contains a bearer token. If either reaches the audit store, the store
becomes a way to hijack devices or replay tokens, and it is kept for
years.

The rule that prevents this is the same as for the authorization policy:
**allowlist, don't blocklist**. The audit interceptor never serialises the
request. It records the procedure, the principal and the resource
identifiers the handler reports (`device 9f3e…`, `site 6f1c…`), and
nothing else. A field added to `ClaimDeviceRequest` next month is
therefore not logged by default. Telemetry gets the same treatment: span
attributes are set explicitly, never by dumping the message.

Personal data needs one more step. The GDPR requires personal data to be
"adequate, relevant and limited to what is necessary in relation to the
purposes for which they are processed". An audit record needs to say
*which* user acted, not their name or email address. Record stable
internal identifiers, and resolve them to people only when an
investigation requires it. Pseudonymous identifiers are still personal
data, so they reduce exposure without taking the log out of the GDPR's
scope.

The source IP address is the hard case. It is personal data too, but it is
also part of OWASP's "who", as the source address, and it is how you notice someone guessing claim
codes from one address or reaching accounts from an unusual network.
Those are the possible unauthorised access that point 2(d) of the CRA's
Annex I asks you to report on. A proportionate
design keeps the source IP only on security-relevant events (denied and
unauthenticated attempts, claims, credential changes), with a shorter
retention than the rest of the record. The decision on how long to keep
each field, and on what basis, belongs with whoever is accountable for
data protection in your company. The platform's job is to make
field-level, enforced retention possible.

Here that cannot mean deleting the field. The record is hash-chained, as
the next section shows, so changing its bytes breaks the chain. And
dropping a partition removes whole rows, not one column. So `source_ip`
is sealed under a per-day key before the record is written, and the
chain hashes the ciphertext. When the field's retention ends, the day
key is destroyed. The address can no longer be read, and the chain
still verifies.

## Tamper evidence: a hash chain, then a Merkle tree

An audit log is most needed exactly when someone has a reason to alter
it. OWASP's advice is to "build in tamper detection so you know if a
record has been modified or deleted", and to copy log data to read-only
media as soon as possible.

The simplest tamper-evident structure is a **hash chain**. Each entry
stores the hash of the entry before it, so modifying or deleting any entry
breaks every link after it. With the Go standard library:

```go
type Entry struct {
	Seq      uint64 // position in the chain
	Record   []byte // the AuditEvent exactly as written, never re-serialised
	PrevHash []byte // hash of the previous entry, stored alongside
}

// Anchor commits to a position in the chain: the head hash after Seq.
type Anchor struct {
	Seq  uint64
	Head []byte
}

func link(prev, record []byte) []byte {
	h := sha256.New()
	h.Write(prev)
	h.Write(record)
	return h.Sum(nil)
}

// Verify walks entries from a trusted checkpoint and checks the chain
// against every anchor in range, at its sequence number. Anchors are
// sorted by Seq, lie after the checkpoint, and come from storage the
// audit writer cannot modify.
func Verify(checkpoint Anchor, entries []Entry, anchors []Anchor) bool {
	prev, seq, next := checkpoint.Head, checkpoint.Seq, 0
	for _, e := range entries {
		seq++
		if e.Seq != seq || !bytes.Equal(e.PrevHash, prev) {
			return false // a link was altered, inserted or removed
		}
		prev = link(prev, e.Record)
		if next < len(anchors) && anchors[next].Seq == seq {
			if !bytes.Equal(prev, anchors[next].Head) {
				return false // the chain no longer matches what was anchored
			}
			next++
		}
	}
	return next == len(anchors) // false if an anchored position is missing
}
```

The code is short. The decisions around it are what make it hold:

- **Hash the stored bytes.** Protobuf's binary encoding is not canonical:
  the same message can serialise differently across library versions and
  languages. The chain covers the exact bytes written, and verification
  reads those bytes back. It never decodes and re-encodes them. Sealed
  fields, such as `source_ip`, are hashed as ciphertext, which is what
  lets their day key be destroyed later.
- **One writer per chain.** A chain is a sequence, so something must
  serialise appends. The outbox relay is the natural sequencer, giving one
  chain per block. That is also a sensible unit for verification.
- **Anchor positions, not just hashes.** On its own, a chain only proves
  internal consistency. Someone who can rewrite the whole log can
  recompute every hash, and the stored `PrevHash` values with them. An
  anchor is a commitment to a position, not just a hash: the pair
  (sequence number, head hash). A separate anchoring job, running under
  its own identity, writes anchors periodically to a store the audit
  writer cannot modify: an object store with write-once retention, or a
  separate account. The relay does not write anchors, so compromising
  the writer does not give control of them.
- **Check before anchoring.** Before writing a new anchor, the job checks
  that the chain still extends the previous one, and alerts if it does
  not. Verification checks every anchor in range at its sequence number,
  not only the newest. A rewrite of anything already anchored is then
  detected, at the next anchoring run or the next verification. It is
  not prevented.
- **Know the window.** Without sequence numbers, a log truncated back to
  any earlier anchor would still match that anchor's hash. With
  retention, the blind spot was therefore the whole retention period,
  not one anchor interval. With positions checked, what remains is the
  entries written since the last anchor. They can be truncated without
  detection, so the anchoring interval is the window of undetectable
  loss, and should be chosen as such.
- **Checkpoint for retention.** Retention deletes the oldest entries, which
  would make verification from the first entry impossible. Each anchor
  doubles as a checkpoint. Verification starts from the newest anchor
  older than the retained data, not from the beginning of time.

When outsiders need proof, Merkle trees are the next step: a customer
verifying their own records, or an auditor checking that nothing was
removed. RFC 6962, which defines Certificate Transparency, describes logs
whose "append-only property ... is technically achieved using Merkle
Trees". Inclusion proofs show that a record is in the log, and "Merkle
consistency proofs prove the append-only property of the tree". That is
heavier machinery than most products need on day one. The hash chain
gets you most of the way, and moving to a Merkle tree later changes the
storage, not the `AuditEvent` contract.

## Observability through the same interceptors

The other output of the interceptor chain is telemetry. Here, too, the
platform should choose the standard rather than invent:

- **OpenTelemetry** is "an observability framework and toolkit" for
  generating, exporting and collecting telemetry. Its signals are traces,
  metrics and logs, and it is explicitly "not an observability backend
  itself". You can send its data to whatever backend you choose and change
  your mind later. It became a CNCF graduated project in May 2026.
- **W3C Trace Context**, a W3C Recommendation, defines the `traceparent`
  header that carries the trace across calls:
  `00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01` is the version,
  the trace ID, the parent span ID and the flags. Every block propagates
  it, so `ClaimDevice` and the outbox delivery to the *alerts* block
  appear as one trace. One exception matters: the edge. A `traceparent`
  arriving from the public mobile app is attacker-controlled. Accepting it
  as-is lets a client choose the trace ID that ends up in your audit
  records, and force sampling by setting the sampled flag. At the public
  edge, start a new trace for untrusted callers. Keep the incoming one as
  a link if it helps debugging, and ignore its sampling decision.
- **The RPC semantic conventions** name things consistently, so dashboards
  and alerts work the same for every block:
  - For Connect, `rpc.system.name` is `connectrpc`. That convention is
    still marked as in development.
  - `rpc.method` carries the fully qualified method name.
  - `rpc.status_code` carries the Connect error code.

One detail of those conventions is worth noticing. On the server, by
default, only some Connect codes count as errors: `unknown`, `deadline_exceeded`,
`unimplemented`, `internal`, `unavailable` and `data_loss`. A
`permission_denied` is not a server error, because the system did its job.
Observability therefore will not page anyone for a wave of denied
requests. The audit log is where that pattern shows up, and where security
alerting should look. The two blocks complement each other instead of
overlapping.

The join between them is the trace ID. Each `AuditEvent` carries it, so
an investigation can go from "who claimed this device" to "what exactly
happened during that call", and on-call can go from "this trace failed"
to "whose request was it".

The last difference is sampling. Traces can be sampled heavily, because
statistics survive sampling. Audit records of changes are never
sampled. An investigation that finds 10% of the claims has found
nothing. Denied attempts can be aggregated, but never dropped silently.

## Security logging and the CRA

For connected products sold in the EU, logging is also becoming a
regulatory requirement. The Cyber Resilience Act applies to products
placed on the market from 11 December 2027, and its Annex I includes security
logging in point 2(l): recording and monitoring relevant internal
activity, with an opt-out for the user. Point 2(d), on protection from
unauthorised access, also asks for reporting on possible unauthorised
access. Both apply where the manufacturer's risk assessment makes them
applicable. I go through the exact wording and the evidence it needs in
the [Annex I reference](/blog/security/cra-annex-i-requirements). The
operational side, from monitoring to reporting deadlines, is in
[CRA operations](/blog/compliance/cra-operations). The handling of
vulnerability reports from outside is in the
[disclosure policy post](/blog/security/cra-vulnerability-disclosure-policy).

What the block platform contributes is the evidence. The policy table
shows what access is allowed. The audit log shows denied attempts, and
counts any it had to drop. The tamper evidence shows nothing anchored
was altered or removed. The trace ID links each
security event to what the system was doing at the time. The same
records serve the support team, the on-call engineer and the auditor,
because they were designed as a contract instead of accumulating as text.

## From day one

- **Two separate destinations**: an audit store (complete for changes, long retention,
  restricted access) and a telemetry backend (sampled, short retention).
- **An `AuditEvent` contract** with time, procedure, principal, resources,
  outcome and trace ID, built by an interceptor and written through the
  block's outbox in the same transaction as the change. Mutating calls
  fail closed if it cannot be written.
- **Audit by default**: every procedure not marked `NO_SIDE_EFFECTS`, with
  a lint on new `NO_SIDE_EFFECTS` markings.
- **Denied and unauthenticated attempts, best-effort**: through a bounded,
  persistent buffer, aggregated per source and window, with drops
  counted and alerted on.
- **Source IP only on security-relevant events**, sealed under a per-day
  key that is destroyed when the field's retention ends.
- **Allowlisted fields only**: never the request message, never tokens,
  secrets, claim codes or personal data beyond stable identifiers.
- **A hash chain** with anchors of (sequence number, head hash) written
  by a separate job, under its own identity, to write-once storage. The
  job checks each new anchor extends the previous one, and verification
  checks every anchor in range.
- **OpenTelemetry instrumentation** in the interceptors, with
  `traceparent` propagated between blocks, a fresh trace started at the
  public edge, and the RPC semantic conventions for names.

## Can wait

- **Merkle-tree logs with inclusion and consistency proofs.** Wait until
  customers or auditors need to verify the log themselves. The signal is
  being asked to prove that nothing was removed.
- **A SIEM or a security operations tool.** Wait until the volume of
  security events outgrows a few saved queries and alerts on the audit
  store. The signal is denied-access patterns you only find by accident.
- **An OpenTelemetry Collector fleet.** Wait until you export to several
  backends, or need tail-based sampling. Until then, export directly from
  the SDK.
- **Customer-facing audit exports and APIs.** Wait until an enterprise
  customer asks for them. The `AuditEvent` contract means the export is
  generated, not designed.
- **Per-tenant retention policies.** Wait until a contract or a regulator
  requires a different period for some customers. Make the single global
  period explicit and enforced first.

The request has now been followed from end to end: who made it and what
they were allowed to do, which keys and secrets it depended on, and what
it left behind. The next part of the series moves from single requests to
the system as a whole, starting with
[threat-modelling the blocks rather than the app](/blog/engineering/threat-model-the-blocks). The [manifesto](/blog/engineering/minimum-scalable-product#the-series)
lists what comes next.
