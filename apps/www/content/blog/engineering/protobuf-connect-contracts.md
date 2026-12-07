---
title: 'Protobuf and Connect: the contract that makes a block a block'
seoTitle: 'Protobuf and ConnectRPC as contracts for building blocks'
description: 'Why each building block needs an explicit, generated contract, and how Protocol Buffers and ConnectRPC provide one over plain HTTP for web, mobile and devices.'
date: 2026-12-05
tags:
  - protobuf
  - connectrpc
  - api design
  - contract-first
  - schema evolution
  - minimum scalable product
  - platform engineering
about:
  - name: Protocol Buffers
    url: https://protobuf.dev/
    type: Thing
  - name: ConnectRPC
    url: https://connectrpc.com/
    type: Thing
mentions:
  - name: Buf
    url: https://buf.build/docs/
    type: Thing
---

**Key takeaways**

- A block is only as good as its contract. An implicit contract (whatever
  the handler accepts) works with one client and fails quietly with the
  second.
- Write the contract first, in a schema language, and **generate** both
  sides from it. The schema becomes the single source of truth for every
  client: web, mobile, device firmware and other blocks.
- **Protocol Buffers** give you a compact schema with explicit rules for
  evolving it: field numbers are never reused, deleted ones are reserved,
  new fields are skipped by old binary readers. JSON codecs and
  full-object updates need care of their own.
- **ConnectRPC** serves that contract over plain HTTP. One handler accepts
  the Connect protocol, gRPC and gRPC-Web, and browsers can call it without
  a translating proxy.
- Errors are part of the contract too: Connect has a fixed set of error
  codes shared with gRPC, plus typed error details defined in protobuf.
- Not everything is an RPC. Static pages, file downloads and webhooks
  still belong to a plain HTTP framework, and the two can share a server.

_Part of a series on building digital products as small platforms of
secure blocks. Start with
[the manifesto](/blog/engineering/minimum-scalable-product); the previous
article is [Finding the blocks](/blog/engineering/finding-the-blocks)._

## Why the contract comes first

The [previous article](/blog/engineering/finding-the-blocks) ended with a
list of blocks: identity, accounts, devices, telemetry, alerts. A boundary
drawn on a whiteboard does nothing on its own, though. What makes it real
is the contract: the exact list of operations a block offers, what each
one accepts, what it returns and how it fails.

Every product has contracts. In most of them the contract is implicit:
it is whatever the handler code happens to accept today. The front end
reads the handler, or a wiki page that described it six months ago, and
builds requests to match. While one team writes both sides and ships them
together, this works.

It stops working at the moment a second, independent client appears, and
digital products get one early:

- a mobile app, whose old versions stay installed for months;
- a device, whose firmware may never be updated at all;
- another block, owned by another team, released on its own schedule;
- a partner integration, written by people you will never meet.

Each of them needs a promise: if I send this, you will answer with that,
and you will not change it under me. An implicit contract cannot make that
promise, because nobody knows exactly what it is. A field gets renamed in
a refactor, a JSON number turns into a string, an optional field becomes
required. The web app is fixed the same day. The device in the field is
not.

Contract-first flips the order. You write the contract in a schema
language, review it like code, and **generate** the server stubs and
client libraries from it. The implementation is then written to satisfy a
contract that already exists, instead of the contract being reverse
engineered from an implementation. Three things follow:

1. There is **one source of truth**. The schema file is the contract. Every
   client is generated from the same file, so clients built from the same
   version of it cannot disagree. Clients already deployed, such as an old
   app version or a device's firmware, still run the version they were
   built from. The evolution rules below exist for them.
2. **Changes are visible.** A change to the contract is a diff to a schema
   file, which is reviewed, and which a machine can check for
   compatibility. The [next article](/blog/engineering/compounding-value-of-contracts)
   is about that check.
3. **The boundary is enforced by types.** A feature that wants something a
   block does not offer has to change the contract, in the open, rather
   than reaching into the block's tables.

There is a security consequence too. When every block exposes the same
kind of contract over the same kind of transport, authentication,
authorization, validation and audit can be put in front of all of them in
one place, instead of being written into each handler. That is what the
[next article](/blog/engineering/compounding-value-of-contracts) builds on.

## Protobuf as the stud

Protocol Buffers are a schema language and a binary encoding. A `.proto`
file describes messages and services, and code generators turn it into
types for each language. For the *devices* block from the previous article,
the first version of the contract could look like this:

```protobuf
syntax = "proto3";

package devices.v1;

// Devices knows which devices exist, who owns them and their lifecycle.
service DeviceService {
  rpc ClaimDevice(ClaimDeviceRequest) returns (ClaimDeviceResponse);
  rpc GetDevice(GetDeviceRequest) returns (GetDeviceResponse);
  rpc ListDevices(ListDevicesRequest) returns (ListDevicesResponse);
}

message Device {
  string id = 1;
  string site_id = 2;
  DeviceState state = 3;
}

enum DeviceState {
  DEVICE_STATE_UNSPECIFIED = 0;
  DEVICE_STATE_UNCLAIMED = 1;
  DEVICE_STATE_CLAIMED = 2;
  DEVICE_STATE_ACTIVE = 3;
  DEVICE_STATE_RETIRED = 4;
}
```

The request and response messages are left out to keep it short. A few
choices in it are worth calling out, because they are the habits that
keep a contract healthy:

- **The package is versioned** (`devices.v1`). If the block ever needs an
  incompatible redesign, `devices.v2` can live next to it while clients
  move over.
- **Each operation has its own request and response message**, even when
  they are small. That leaves room to add fields to one operation without
  touching the others.
- **The service is named after the block**, and its operations after
  domain actions (`ClaimDevice`), not after screens.
- **The enum has an explicit unspecified zero value**, so "not set" is
  never confused with a real state.

Notice also what is *not* there: the device's credentials, its database
row, the internal bookkeeping of the claiming process. The contract is
smaller than the implementation, which is the sign of a real block rather
than a table with a network hop.

## Typed errors and versioning live in the schema

Two parts of a contract are routinely left implicit, even by teams that
document their payloads carefully: how operations fail, and how the
contract is allowed to change.

**Errors.** Connect has a fixed set of error codes: `not_found`,
`permission_denied`, `invalid_argument`, `unauthenticated`,
`failed_precondition` and the rest. In the documentation's words, they
"were chosen to match gRPC", and "there are no user-defined codes". That
restriction is a feature. Every client, in every language, can handle
`permission_denied` the same way without knowing anything about the block
that raised it. When a client needs more than a code (which field was
invalid, which precondition failed), the error can carry **error details**.
These are protobuf messages defined in the schema, so they are typed and
generated like everything else.

**Versioning.** Protobuf has explicit rules for evolving a message without
breaking the code that reads it:

- Adding a field is safe on the binary wire: old readers skip fields they
  don't know. Two things make it safe in practice too. JSON decoders must
  discard unknown fields rather than reject them, and in several protobuf
  libraries that is a setting to check. And an old client must not be
  able to read a whole object and write it back through a full-object
  update, silently clearing the field it never knew about. Prefer
  specific operations (`ClaimDevice`) or updates with a field mask.
  Where "not set" must differ from the zero value, declare the field
  `optional`, so proto3 tracks its presence.
- Field numbers "should never be reused". When a field is deleted, its
  number must be reserved, so nobody adds a different field with the same
  number later.
- Changing a field's type is at best conditionally compatible on the
  wire, and only between specific types, such as `int32` and `int64`.
  Most type changes break the wire format. Changing a field's number is
  not safe at all.

Suppose a later version added `string firmware_channel = 4;` and a version
after that removed it again. In the schema, the deleted field leaves this
behind:

```protobuf
message Device {
  reserved 4;
  reserved "firmware_channel";

  string id = 1;
  string site_id = 2;
  DeviceState state = 3;
}
```

These rules are what make it possible to evolve a block while devices
running last year's firmware keep working. They are also mechanical enough
for a machine to check, which is the subject of the
[next article](/blog/engineering/compounding-value-of-contracts).

## Connect: the same contract over plain HTTP

A schema needs a transport. The usual default for protobuf services is
gRPC. It is efficient, but it has a reputation for needing special
infrastructure: browsers cannot speak it directly, so a translating proxy
sits in front of the services.

ConnectRPC is a family of libraries that serve the same protobuf contract
over plain HTTP. A Connect server supports three protocols at once:
gRPC, gRPC-Web and Connect's own. By default, it accepts all three. The
Connect protocol works over HTTP/1.1, HTTP/2 and HTTP/3. Only bidirectional
streaming needs HTTP/2. Connect servers also handle gRPC-Web requests from
browsers "without a translating proxy".

For a minimum scalable product, this matters more than raw performance.
It means the contract-first approach needs **no new runtime
infrastructure**, no proxy and no gateway. The new cost is a code
generation toolchain in the build.

- The handlers are ordinary HTTP. In Go, they "slot right into your
  net/http server and work with your existing middleware, router, and
  observability".
- A unary call is usually an HTTP `POST`, and its body can be JSON, so it
  can be made with `curl` while debugging. Generated clients add a protocol version header,
  which strict servers may require.
- The same endpoint serves the web app (Connect protocol, JSON or binary),
  native gRPC clients and other blocks, without a gateway translating
  between them. Native gRPC clients need HTTP/2, which on a server without
  TLS means enabling HTTP/2 over cleartext (h2c).

You can start with one binary that serves five blocks' contracts on one
port, and nothing about the contract changes if a block later moves to its
own deployment.

## Generated code across every client

The compounding starts with code generation. Protobuf has generators for
most mainstream languages. Connect has stable implementations for Go,
TypeScript and JavaScript (web and Node.js), Swift and Dart, with Kotlin
and Python in beta and Rust before 1.0. From one schema you get:

- typed server interfaces for the block's implementation, so a handler
  that returns the wrong shape does not compile;
- typed clients for the web app, the mobile apps and other blocks, so a
  request with a misspelled field does not compile either;
- with a documentation plugin, reference documentation generated from the
  same file, which therefore cannot drift from it.

The Go generator, for instance, produces "the HTTP handler and client
interfaces and constructors" for each service. Writing a client for a new
block, in any supported language, becomes a build step rather than a task.

For connected products there is one caveat worth stating honestly.
Microcontroller firmware is often written in C and has very little memory.
Protobuf's binary encoding suits small devices, and there are compact C
implementations, but Connect's own client libraries do not target
microcontrollers. The usual pattern is to keep protobuf as the message
format all the way to the device, and to use a device-appropriate
transport for the last hop, such as MQTT or CoAP, terminated by a block
that speaks Connect to the rest of the platform. The contract still has
one source of truth. Only the transport differs.

## Where a hand-written framework still fits

Not everything a product serves is a remote procedure call. Static pages,
file downloads, OAuth redirects, incoming webhooks from third parties and
health checks are plain HTTP. Their shape is dictated by browsers or by
someone else's API, and forcing them into a protobuf service adds nothing.

For those, a small HTTP framework is still the right tool. My own
[Amaro](/projects/amaro) is an example: a minimal framework built on the Go
standard library router, with middleware composition, a static file
handler, typed HTTP errors and a response-modification hook. It is the base
of the server that serves this site. Its typed errors and composable
middleware serve the same purpose as Connect's error codes and
interceptors: uniform failure handling and cross-cutting concerns applied
in one place.

The two approaches are not rivals. Both are built on Go's `net/http`, so a
single server can mount Connect handlers for the blocks' contracts next to
plain routes for the static site and the webhooks. The rule of thumb:

- If **you** define the operation and **several clients** call it, it
  belongs in a contract.
- If the shape is **dictated from outside** (a browser navigation, a
  third-party webhook, a file), it belongs in plain HTTP.

## From day one

- **A `.proto` file per block**, in the repository, with a versioned
  package (`devices.v1`) and the block's one-sentence description as a
  comment on the service.
- **Generated servers and clients** for every language you actually use
  today. No hand-written clients for your own blocks.
- **One request and one response message per operation**, and an
  `UNSPECIFIED` zero value in every enum.
- **Errors as part of the contract**: the standard codes, with typed error
  details where a client needs to act on them.
- **Connect handlers on your existing HTTP server**, next to whatever plain
  routes you already have.
- **`reserved` for every deleted field**, from the first deletion.

## Can wait

- **A schema registry.** Wait until schemas are shared across repositories
  or with outside parties. The signal is copying `.proto` files between
  repositories by hand.
- **Binary encoding for the web app.** Wait until payload size or parsing
  cost shows up in measurements. JSON is easier to debug, and switching
  later is a client setting, not a contract change.
- **Streaming RPCs.** Wait until a feature genuinely needs server push or
  long-lived flows, such as live telemetry on a dashboard. Unary calls are
  simpler to secure, test and cache.
- **A `v2` package.** Wait until a change cannot be made compatibly. Most
  changes can be: add fields, add operations, deprecate the old ones.
- **A public API for third parties.** Wait until a partner needs it. When
  they do, the contract they need already exists, and the remaining work
  is authentication, rate limits and documentation.

The next article explains why this pays off more with every block you add:
[The compounding value of a contract](/blog/engineering/compounding-value-of-contracts).
